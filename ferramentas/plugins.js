// Plugins do Vite: dados pessoais só no servidor local e lista de arquivos para o modo offline.
import fs from 'node:fs';
import path from 'node:path';

const ENTRADA = process.env.FROGU_ENTRADA || path.resolve('dados-privados');
const INICIAL = path.resolve('dados', 'inicial.json');
// FROGU_SEM_DADOS=1 esconde os dados pessoais (capturas de tela, demonstrações)
const SEM_DADOS = process.env.FROGU_SEM_DADOS === '1';

function pacotes() {
  if (!fs.existsSync(ENTRADA)) return [];
  return fs.readdirSync(ENTRADA).filter(n => n.endsWith('.json')).sort().flatMap(n => {
    try { return [JSON.parse(fs.readFileSync(path.join(ENTRADA, n), 'utf8'))]; }
    catch (e) { console.error(`${n}: ${e.message}`); return []; }
  });
}

function receberRecibo(req, res) {
  const origem = req.headers.origin ?? '';
  if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origem)) { res.statusCode = 403; return res.end(); }
  let corpo = '';
  req.on('data', d => { corpo += d; if (corpo.length > 65536) req.destroy(); });
  req.on('end', () => {
    fs.mkdirSync(ENTRADA, { recursive: true });
    fs.appendFileSync(path.join(ENTRADA, 'recibos.log'), `${new Date().toISOString()} ${corpo.replace(/\s+/g, ' ')}\n`);
    res.statusCode = 204;
    res.end();
  });
}

const json = (res, dados) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(dados));
};

/** Pacotes de dados, carga inicial e recibos: só existem no servidor local, nunca no build. */
export function privado() {
  const ligar = servidor => { servidor.middlewares.use((req, res, next) => {
    const url = req.url.split('?')[0];
    if (url === '/pacotes.json') return json(res, SEM_DADOS ? [] : pacotes());
    if (url === '/recibo' && req.method === 'POST') return receberRecibo(req, res);
    if (url === '/dados/inicial.json' && !SEM_DADOS && fs.existsSync(INICIAL)) return json(res, JSON.parse(fs.readFileSync(INICIAL, 'utf8')));
    next();
  }); };
  return { name: 'frogu-privado', configureServer: ligar, configurePreviewServer: ligar };
}

/** Gera arquivos.json (o que o service worker guarda) e, com FROGU_PUBLICO=1, tira os logos de terceiros. */
export function offline() {
  return {
    name: 'frogu-offline',
    apply: 'build',
    // sem scripts de fora, sem conexões de saída: o app só fala com o próprio endereço
    transformIndexHtml: html => html.replace('<meta charset="utf-8">', `<meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'">`),
    closeBundle() {
      const dist = path.resolve('dist');
      const publico = process.env.FROGU_PUBLICO === '1';
      if (publico) fs.rmSync(path.join(dist, 'icons', 'marcas'), { recursive: true, force: true });
      const arquivos = fs.readdirSync(dist, { recursive: true, withFileTypes: true })
        .filter(e => e.isFile())
        .map(e => path.relative(dist, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
        .filter(p => p !== 'sw.js' && !p.endsWith('.map') && !p.startsWith('icons/marcas/LEIA-ME'));
      fs.writeFileSync(path.join(dist, 'arquivos.json'), JSON.stringify(['./', ...arquivos]));
    },
  };
}

// Servidor estático mínimo, só em 127.0.0.1. Sem dependências.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const listar = require('./arquivos.js');

const PORTA = 4780;
const RAIZ = path.join(__dirname, 'app');
// pacotes de dados colocados aqui são aplicados ao abrir o app; a pasta fica fora do git e da hospedagem
const ENTRADA = process.env.FROGU_ENTRADA || path.join(__dirname, 'dados-privados');

function pacotes() {
  if (!fs.existsSync(ENTRADA)) return [];
  return fs.readdirSync(ENTRADA).filter(n => n.endsWith('.json')).sort().flatMap(n => {
    try { return [JSON.parse(fs.readFileSync(path.join(ENTRADA, n), 'utf8'))]; }
    catch (e) { console.error(`${n}: ${e.message}`); return []; }
  });
}

/** Guarda o resultado da importação, para conferência. */
function receberRecibo(req, res) {
  if (![`http://localhost:${PORTA}`, `http://127.0.0.1:${PORTA}`].includes(req.headers.origin)) { res.writeHead(403); return res.end(); }
  let corpo = '';
  req.on('data', d => { corpo += d; if (corpo.length > 65536) req.destroy(); });
  req.on('end', () => {
    fs.mkdirSync(ENTRADA, { recursive: true });
    fs.appendFileSync(path.join(ENTRADA, 'recibos.log'), `${new Date().toISOString()} ${corpo.replace(/\s+/g, ' ')}\n`);
    res.writeHead(204);
    res.end();
  });
}
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };

// lista para o cache offline, gerada a partir da pasta
const arquivos = () => listar(RAIZ).filter(p => p !== 'sw.js');

// --abrir: abre a janela do app e encerra o servidor quando ficar ocioso (o app segue offline)
const ABRIR = process.argv.includes('--abrir');
const OCIOSO_MS = 60_000;
let relogio;
const adiarSaida = () => {
  if (!ABRIR) return;
  clearTimeout(relogio);
  relogio = setTimeout(() => process.exit(0), OCIOSO_MS);
};

function abrirJanela() {
  if (!ABRIR) return;
  const edge = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles]
    .map(base => base && path.join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe'))
    .find(p => p && fs.existsSync(p));
  if (!edge) return console.error('Microsoft Edge não encontrado.');
  spawn(edge, [`--app=http://localhost:${PORTA}`, '--window-size=520,780'], { detached: true, stdio: 'ignore' }).unref();
}

http.createServer((req, res) => {
  adiarSaida();
  const fim = codigo => { res.writeHead(codigo); res.end(); };
  // Host fixo evita DNS rebinding
  if (![`localhost:${PORTA}`, `127.0.0.1:${PORTA}`].includes(req.headers.host)) return fim(403);
  let url;
  try { url = decodeURIComponent(req.url.split('?')[0]); } catch { return fim(400); }
  if (url === '/recibo' && req.method === 'POST') return receberRecibo(req, res);
  if (url === '/pacotes.json') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify(pacotes()));
  }
  if (url === '/arquivos.json') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' });
    return res.end(JSON.stringify(['./', ...arquivos()]));
  }
  const arq = path.join(RAIZ, url === '/' ? 'index.html' : url);
  if (!arq.startsWith(RAIZ + path.sep)) return fim(403);
  fs.readFile(arq, (erro, dados) => {
    if (erro) return fim(404);
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(dados);
  });
}).on('error', e => {
  if (e.code === 'EADDRINUSE') { abrirJanela(); return setTimeout(() => process.exit(0), 500); } // já está rodando
  throw e;
}).listen(PORTA, '127.0.0.1', () => {
  console.log(`http://localhost:${PORTA}`);
  abrirJanela();
  adiarSaida();
});

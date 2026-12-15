// Dados pessoais que ficam no computador, fora do repositório: pacotes, carga inicial e recibos.
// Usado pelo servidor do Vite e pelo aplicativo desktop.
import fs from 'node:fs';
import path from 'node:path';

const MAX_RECIBO = 65536;

export function dadosLocais(pasta, { semDados = false } = {}) {
  const entrada = process.env.FROGU_ENTRADA || path.join(pasta, 'dados-privados');
  const inicial = path.join(pasta, 'dados', 'inicial.json');

  return {
    pacotes() {
      if (semDados || !fs.existsSync(entrada)) return [];
      return fs.readdirSync(entrada).filter(n => n.endsWith('.json')).sort().flatMap(n => {
        try { return [JSON.parse(fs.readFileSync(path.join(entrada, n), 'utf8'))]; }
        catch (e) { console.error(`${n}: ${e.message}`); return []; }
      });
    },
    inicial() {
      return !semDados && fs.existsSync(inicial) ? JSON.parse(fs.readFileSync(inicial, 'utf8')) : null;
    },
    recibo(texto) {
      if (texto.length > MAX_RECIBO) return;
      fs.mkdirSync(entrada, { recursive: true });
      fs.appendFileSync(path.join(entrada, 'recibos.log'), `${new Date().toISOString()} ${texto.replace(/\s+/g, ' ')}\n`);
    },
  };
}

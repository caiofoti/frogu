// Abre o Frogu numa janela própria (Edge, Windows) servindo a versão já compilada.
// O servidor encerra sozinho depois de um minuto sem pedidos: o app continua funcionando offline.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { preview } from 'vite';

const PORTA = 4780;
const raiz = path.resolve(import.meta.dirname, '..');
process.chdir(raiz);

if (!fs.existsSync('dist/index.html')) {
  console.log('Compilando o app (só na primeira vez)...');
  const r = spawnSync('npx', ['vite', 'build'], { stdio: 'inherit', shell: true });
  if (r.status) process.exit(r.status);
}

let relogio;
const adiar = () => { clearTimeout(relogio); relogio = setTimeout(() => process.exit(0), 60_000); };

const servidor = await preview({
  configFile: path.join(raiz, 'vite.config.js'),
  plugins: [{ name: 'ocioso', configurePreviewServer: s => { s.middlewares.use((_, __, next) => { adiar(); next(); }); } }],
});
adiar();
servidor.printUrls();

const edge = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles]
  .map(base => base && path.join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe')).find(p => p && fs.existsSync(p));
if (edge && !process.env.FROGU_SEM_JANELA) spawn(edge, [`--app=http://localhost:${PORTA}`, '--window-size=1100,780'], { detached: true, stdio: 'ignore' }).unref();
else console.log(`Abra http://localhost:${PORTA} no navegador.`);

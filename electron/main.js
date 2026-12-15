// Aplicativo desktop: uma janela própria servindo o app compilado (dist/) por um protocolo local.
// Nada de servidor aberto na rede e nada de janela de terminal.
import { app, BrowserWindow, protocol, shell, session, Menu, Tray, ipcMain, nativeImage } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dadosLocais } from '../ferramentas/dados-locais.js';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '..');
const dist = path.join(raiz, 'dist');
// instalado: dados pessoais ficam na pasta do usuário; no projeto, ao lado do código
const pastaDados = app.isPackaged ? app.getPath('userData') : raiz;
const locais = dadosLocais(pastaDados, { semDados: process.env.FROGU_SEM_DADOS === '1' });

const ORIGEM = 'frogu://app';
const TIPOS = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain',
};

protocol.registerSchemesAsPrivileged([{ scheme: 'frogu', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

const resposta = (corpo, tipo, status = 200) => new Response(status === 204 ? null : corpo, { status, headers: { 'Content-Type': tipo, 'Cache-Control': 'no-store' } });
const json = dados => resposta(JSON.stringify(dados), 'application/json');

async function servir(req) {
  const url = new URL(req.url);
  if (url.pathname === '/pacotes.json') return json(locais.pacotes());
  if (url.pathname === '/dados/inicial.json') { const d = locais.inicial(); return d ? json(d) : resposta('', 'text/plain', 404); }
  if (url.pathname === '/recibo' && req.method === 'POST') { locais.recibo(await req.text()); return resposta('', 'text/plain', 204); }

  const relativo = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
  const arquivo = path.resolve(dist, relativo);
  if (!arquivo.startsWith(dist + path.sep) || !fs.existsSync(arquivo) || !fs.statSync(arquivo).isFile()) return resposta('', 'text/plain', 404);
  return resposta(fs.readFileSync(arquivo), TIPOS[path.extname(arquivo).toLowerCase()] ?? 'application/octet-stream');
}

const icone = path.join(raiz, 'build', 'icon.ico');
const preferencias = { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, preload: path.join(aqui, 'preload.cjs') };
let principal = null, mini = null, bandeja = null;

function protegerNavegacao(janela) {
  // só o próprio app abre aqui; e-mail vai para o programa de e-mail, o resto é ignorado
  janela.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('mailto:')) shell.openExternal(url);
    return { action: 'deny' };
  });
  janela.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith(ORIGEM)) { e.preventDefault(); if (url.startsWith('mailto:')) shell.openExternal(url); }
  });
}

/** Janelinha sempre à vista, sem moldura, para deixar num canto da tela. */
function alternarMini() {
  if (mini) { mini.close(); return; }
  mini = new BrowserWindow({
    width: 300, height: 190, minWidth: 240, minHeight: 150, frame: false, alwaysOnTop: true, skipTaskbar: true, show: false,
    backgroundColor: '#0a110f', icon: icone, title: 'Frogu mini', webPreferences: preferencias,
  });
  mini.once('ready-to-show', () => mini.show());
  mini.on('closed', () => { mini = null; });
  protegerNavegacao(mini);
  mini.loadURL(`${ORIGEM}/#mini`);
}

function abrirPrincipal() {
  if (!principal) { principal = criarJanela(); return; }
  if (principal.isMinimized()) principal.restore();
  principal.show();
  principal.focus();
}

function criarBandeja() {
  bandeja = new Tray(nativeImage.createFromPath(icone));
  bandeja.setToolTip('Frogu');
  bandeja.setContextMenu(Menu.buildFromTemplate([
    { label: 'Abrir o Frogu', click: abrirPrincipal },
    { label: 'Janelinha', click: alternarMini },
    { type: 'separator' },
    { label: 'Sair', click: () => app.quit() },
  ]));
  bandeja.on('click', abrirPrincipal);
}

function criarJanela() {
  const janela = new BrowserWindow({
    width: 1280, height: 820, minWidth: 380, minHeight: 560, show: false, title: 'Frogu',
    backgroundColor: '#0a110f', icon: icone, webPreferences: preferencias,
  });
  janela.once('ready-to-show', () => janela.show());
  janela.on('closed', () => { principal = null; });
  janela.loadURL(`${ORIGEM}/`);
  protegerNavegacao(janela);
  return janela;
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', abrirPrincipal);

  app.whenReady().then(() => {
    if (!fs.existsSync(path.join(dist, 'index.html'))) { console.error('Falta compilar: rode "npm run build".'); return app.quit(); }
    Menu.setApplicationMenu(null);
    session.defaultSession.setPermissionRequestHandler((_, __, devolver) => devolver(false));
    protocol.handle('frogu', servir);
    ipcMain.handle('mini:alternar', alternarMini);
    ipcMain.handle('principal:abrir', abrirPrincipal);
    criarBandeja();
    abrirPrincipal();
    if (process.argv.includes('--mini')) alternarMini();
  });

  // a janela principal fecha o app; a janelinha sozinha não mantém nada aberto
  app.on('window-all-closed', () => app.quit());
}

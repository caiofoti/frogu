// Estado compartilhado da interface. O banco continua fora do Svelte: `versao` avisa quando ele mudou.
import { abrir, banco, gravar as gravarNoBanco } from './lib/db/banco.js';
import { aplicarPendentes } from './lib/db/entrada.js';
import { mesDeHoje } from './lib/dominio/meses.js';
import * as cofre from './lib/cofre.js';
import { MINUTOS_PARA_TRANCAR } from './lib/config/app.js';

export const app = $state({
  pronto: false, bloqueado: false, erro: null, versao: 0, tela: 'hoje', mes: mesDeHoje(),
  privado: localStorage.privado === '1', aviso: null, festa: null,
});

/** Lê o banco dentro de um `$derived`: reexecuta quando algo é gravado. */
export const lerBanco = () => { app.versao; return banco(); };

export async function gravar(fn) {
  await gravarNoBanco(fn);
  app.versao++;
}

let relogioAviso;
/** Aviso com "Desfazer" de verdade. Fica 12 s e não some enquanto o mouse ou o dedo estão em cima. */
export function avisar(texto, desfazer, extra) {
  clearTimeout(relogioAviso);
  app.aviso = { texto, desfazer, extra };
  agendarAviso(12000);
}
export function agendarAviso(ms) {
  clearTimeout(relogioAviso);
  relogioAviso = setTimeout(() => { app.aviso = null; }, ms);
}
export const segurarAviso = () => clearTimeout(relogioAviso);

let relogioFesta;
export function festejar(cena) {
  clearTimeout(relogioFesta);
  app.festa = cena;
  relogioFesta = setTimeout(() => { app.festa = null; }, 1700);
}

export function alternarPrivado() {
  app.privado = !app.privado;
  localStorage.privado = app.privado ? '1' : '0';
}

/** Com senha ativa, a tela fica trancada ao voltar depois de alguns minutos longe. */
let saiuEm = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saiuEm = Date.now();
  else if (cofre.ativo() && saiuEm && Date.now() - saiuEm > MINUTOS_PARA_TRANCAR * 60_000) location.reload();
});

export async function destravar(senha) {
  await cofre.destravar(senha);
  app.bloqueado = false;
  await iniciar();
}

export async function iniciar() {
  if (cofre.bloqueado()) { app.bloqueado = true; return; }
  try {
    await Promise.all([abrir(), document.fonts.load('600 14px "Montserrat Variable"')]);
    app.pronto = true;
    const [resumo] = await aplicarPendentes();
    if (resumo) {
      app.versao++;
      avisar(`Dados atualizados: ${resumo.novos} novos, ${resumo.movimentos} movimentações`);
    }
  } catch (e) {
    app.erro = e.message;
  }
}

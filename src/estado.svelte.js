// Estado compartilhado da interface. O banco continua fora do Svelte: `versao` avisa quando ele mudou.
import { abrir, banco, gravar as gravarNoBanco } from './lib/db/banco.js';
import { aplicarPendentes } from './lib/db/entrada.js';
import { mesDeHoje } from './lib/dominio/meses.js';

export const app = $state({
  pronto: false, erro: null, versao: 0, tela: 'hoje', mes: mesDeHoje(),
  privado: localStorage.privado === '1', aviso: null, festa: null,
});

/** Lê o banco dentro de um `$derived`: reexecuta quando algo é gravado. */
export const lerBanco = () => { app.versao; return banco(); };

export async function gravar(fn) {
  await gravarNoBanco(fn);
  app.versao++;
}

let relogioAviso;
export function avisar(texto, desfazer) {
  clearTimeout(relogioAviso);
  app.aviso = { texto, desfazer };
  relogioAviso = setTimeout(() => { app.aviso = null; }, 6000);
}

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

export async function iniciar() {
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

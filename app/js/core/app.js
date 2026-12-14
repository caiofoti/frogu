// Desenha a tela atual e executa as ações. Não conhece nenhuma tela em particular.
import { banco } from '../db/banco.js';
import * as repo from '../db/repositorio.js';
import { estado } from './estado.js';
import { mesDeHoje } from '../dominio/meses.js';
import { transicao, contarNumeros } from '../ui/animacoes.js';
import { brl } from '../ui/formato.js';
import { atualizarCasca } from './casca.js';

let telas = [], acoes = {}, formularios = {}, anterior = null;

export function registrar(lista, comuns) {
  telas = lista;
  // cada módulo declara as próprias ações; uma ação que devolve false não redesenha
  acoes = Object.assign({}, comuns.acoes, ...lista.map(t => t.acoes));
  formularios = Object.assign({}, comuns.formularios, ...lista.map(t => t.formularios));
}
export const listarTelas = () => telas;

export function render() {
  const db = banco();
  estado.meses = repo.meses(db);
  if (!estado.meses.includes(estado.mes)) estado.mes = estado.meses[0];
  const tela = telas.find(t => t.id === estado.aba) ?? telas[0];
  const trocou = anterior !== tela.id;
  const desenhar = () => {
    const main = document.querySelector('#main');
    const rolagem = [...main.querySelectorAll('.coluna, .cresce')].map(e => e.scrollTop);
    atualizarCasca(tela, estado);
    const ctx = { ...estado, db };
    main.innerHTML = `<div class="grade ${trocou ? 'entrando' : ''}" data-tela="${tela.id}">${tela.render(ctx)}</div>`;
    tela.depois?.(main, ctx, despachar);
    // redesenhar a mesma tela não perde o ponto em que a pessoa estava
    if (trocou) { main.scrollTop = 0; contarNumeros(main, brl); }
    else main.querySelectorAll('.coluna, .cresce').forEach((e, i) => { e.scrollTop = rolagem[i] ?? 0; });
  };
  anterior = tela.id;
  if (trocou) transicao(desenhar); else desenhar();
}

export function irPara(aba, mes = mesDeHoje()) {
  estado.aba = aba;
  estado.tudo = false;
  estado.mes = mes; // cada tela abre no presente, salvo pedido
  render();
}

export async function despachar(acao, dados = {}, arquivo) {
  if (await acoes[acao](estado, dados, arquivo) !== false) render();
}

export const enviar = (nome, valores, form) => formularios[nome](estado, valores, form);

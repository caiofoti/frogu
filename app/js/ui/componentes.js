// Peças reutilizadas pelas telas. Só montam HTML; o comportamento é por data-acao.
import { esc, brl } from './formato.js';
import { icone } from './icones.js';
import { recado } from './mascote.js';
import { nomeMes } from '../dominio/meses.js';
import { CORES_SERIE } from '../config/app.js';

export const cor = n => `var(--s${n >= 1 && n <= CORES_SERIE ? n : 0})`;

const atributos = dados => Object.entries(dados).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');

/**
 * Bloco de uma tela. `ordem` é a posição no celular; `cresce` ocupa a altura que sobrar
 * na tela larga e rola por dentro.
 */
export const secao = ({ titulo = '', extra = '', corpo, classe = '', ordem = 0, cresce = false }) =>
  `<section class="cartao-tela ${classe} ${cresce ? 'cresce' : ''}" style="--ordem:${ordem}">
    ${titulo ? `<h2><span>${titulo}</span>${extra}</h2>` : ''}${corpo}</section>`;

export const coluna = (...partes) => `<div class="coluna">${partes.join('')}</div>`;

export const estatisticas = itens => `<div class="numeros">${itens.map(([rotulo, valor, alerta]) =>
  `<div><span>${rotulo}</span><b class="valor ${alerta ? 'alerta' : ''}">${valor}</b></div>`).join('')}</div>`;

export const barra = (proporcao, critico = false) =>
  `<div class="trilho ${critico ? 'critico' : ''}"><div style="width:${Math.min(100, Math.max(0, proporcao * 100))}%"></div></div>`;

/** Linha de lista. Com `acao`, a linha inteira é clicável. */
export const linha = ({ antes = '', titulo, detalhe = '', depois = '', acao, dados = {}, classe = '' }) =>
  `<div class="linha ${classe} ${acao ? 'clicavel' : ''}" ${acao ? `role="button" tabindex="0" data-acao="${acao}" ${atributos(dados)}` : ''}>
    ${antes}<div class="texto"><span class="nome">${titulo}</span>${detalhe ? `<small>${detalhe}</small>` : ''}</div>${depois}</div>`;

export const linhaAbrir = (acao, id, antes, titulo, depois = '') =>
  linha({ antes, titulo: esc(titulo), depois: depois + icone('ir'), acao, dados: { id } });

export const lista = (itens, vazio = 'Nada por aqui.') =>
  itens.length ? `<div class="lista">${itens.join('')}</div>` : recado('vazio', vazio);

export const botao = (acao, rotulo, { dados = {}, classe = '' } = {}) =>
  `<button type="button" class="${classe}" data-acao="${acao}" ${atributos(dados)}>${rotulo}</button>`;

export const total = v => `<b class="valor valor-forte">${brl(v)}</b>`;

/** Opções visíveis em vez de lista suspensa. `classe`: "chips" (rolagem) ou "segmentos" (largura igual). */
export const escolha = (nome, pares, atual, classe = 'segmentos', extra = '') =>
  `<div class="${classe}" role="radiogroup">${pares.map(([v, t, antes = '']) => `<label><input type="radio" name="${nome}" value="${esc(v)}" ${v == atual ? 'checked' : ''} ${extra}><span>${antes}${esc(t)}</span></label>`).join('')}</div>`;
export const escolhaMes = (nome, meses, atual) => escolha(nome, meses.map(m => [m, nomeMes(m)]), atual, 'chips');

export const opcoes = (pares, atual) => pares.map(([v, t]) =>
  `<option value="${esc(v)}" ${v == atual ? 'selected' : ''}>${esc(t)}</option>`).join('');
export const opcoesMes = (meses, atual) => opcoes(meses.map(m => [m, nomeMes(m)]), atual);

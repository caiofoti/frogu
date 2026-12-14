import { esc, brl, num } from './formato.js';
import { icone } from './icones.js';
import { avatar } from './marcas.js';
import { recado } from './mascote.js';
import { nomeMes } from '../dominio/meses.js';
import { CORES_SERIE } from '../config.js';

export const cor = n => `var(--s${n >= 1 && n <= CORES_SERIE ? n : 0})`;
export const marca = n => `<i style="background:${cor(n)}"></i>`;

export const opcoes = (pares, atual) => pares.map(([v, t]) =>
  `<option value="${esc(v)}" ${v == atual ? 'selected' : ''}>${esc(t)}</option>`).join('');
export const opcoesMes = (meses, atual) => opcoes(meses.map(m => [m, nomeMes(m)]), atual);

export const painel = (titulo, corpo, extra = '') =>
  `<section class="painel">${titulo ? `<h2><span>${titulo}</span>${extra}</h2>` : ''}${corpo}</section>`;

export const destaque = (rotulo, valor, alerta = false, extra = '') =>
  `<div class="destaque"><div><label>${esc(rotulo)}</label><strong class="${alerta ? 'alerta' : ''}">${brl(valor)}</strong></div>${extra}</div>`;

/** Opções visíveis em vez de lista suspensa. `classe`: "chips" (rolagem) ou "segmentos" (largura igual). */
export const escolha = (nome, pares, atual, classe = 'segmentos', extra = '') =>
  `<div class="${classe}" role="radiogroup">${pares.map(([v, t, antes = '']) => `<label><input type="radio" name="${nome}" value="${esc(v)}" ${v == atual ? 'checked' : ''} ${extra}><span>${antes}${esc(t)}</span></label>`).join('')}</div>`;
export const escolhaMes = (nome, meses, atual) => escolha(nome, meses.map(m => [m, nomeMes(m)]), atual, 'chips');

/** Linha que abre uma janela. */
export const linhaAbrir = (acao, id, antes, titulo, depois = '') =>
  `<div class="linha clicavel" role="button" tabindex="0" data-acao="${acao}" data-id="${id}">${antes}<div class="texto"><span class="nome">${esc(titulo)}</span></div>${depois}${icone('ir')}</div>`;

export const trilho = (proporcao, critico = false) =>
  `<div class="trilho ${critico ? 'critico' : ''}"><div style="width:${Math.min(1, proporcao) * 100}%"></div></div>`;

export const lista = (itens, vazio = 'Nada por aqui.') =>
  itens.length ? `<div class="lista">${itens.join('')}</div>` : recado('vazio', vazio);

export const botaoIcone = (acao, id, nome, titulo) =>
  `<button class="icone" data-acao="${acao}" data-id="${id}" title="${titulo}" aria-label="${titulo}">${icone(nome)}</button>`;

/** Linha clicável: abre o editor. */
export const linhaItem = i => `<div class="linha clicavel" role="button" tabindex="0" data-acao="editar" data-id="${i.id}" data-texto="${esc(`${i.descricao} ${i.categoria}`.toLowerCase())}">
  ${avatar(i.descricao, i.categoria)}
  <div class="texto"><span class="nome">${esc(i.descricao)}</span>
    <small>${esc(i.categoria)}${i.tipo === 'Avulso' ? '' : ` · ${i.parcela ? `${i.parcela}/${i.parc_total}` : i.qtd != null ? `${i.qtd} × ${num(i.unitario)}` : 'fixo'}`}</small></div>
  <b>${num(i.valor)}</b>
</div>`;

export const indicador = (rotulo, valor, detalhe = '', alerta = false) =>
  `<div class="indicador"><span>${rotulo}</span><strong class="valor ${alerta ? 'alerta' : ''}">${valor}</strong><small class="valor">${detalhe}</small></div>`;

// Categorias: o gasto real dos últimos dias e o limite mensal de cada uma.
import * as repo from '../../db/repositorio.js';
import { agrupar, semFolha } from '../../dominio/calculos.js';
import { mesDeHoje } from '../../dominio/meses.js';
import { brl, esc } from '../../ui/formato.js';
import { secao, barra } from '../../ui/componentes.js';
import { objetoDaCategoria } from '../../ui/avatar.js';
import { recado } from '../../ui/mascote.js';

export function categorias(db, real) {
  const planejado = agrupar(semFolha(repo.mensal(db, mesDeHoje())), 'categoria');
  const tetos = Object.fromEntries(repo.orcamentos(db).map(o => [o.categoria, o.limite]));
  // com extrato mostramos o que saiu de verdade; sem ele, o que está lançado no mês
  const gasto = real ? Object.fromEntries(real.categorias) : planejado;
  const linhas = Object.entries({ ...Object.fromEntries(Object.keys(tetos).map(k => [k, 0])), ...gasto }).sort((a, b) => b[1] - a[1]);
  const maior = Math.max(1, ...linhas.map(([, v]) => v));
  const corpo = linhas.length ? linhas.map(([nome, v]) => {
    const teto = tetos[nome];
    return `<div class="categoria clicavel" role="button" tabindex="0" data-acao="editarTeto" data-categoria="${esc(nome)}">
      ${objetoDaCategoria(nome)}<div><div class="par-linha"><span>${esc(nome)}</span><b class="valor">${brl(v)}</b></div>
      ${barra(teto ? v / teto : v / maior, teto && v > teto)}
      ${teto ? `<small class="valor">${v > teto ? `passou ${brl(v - teto)} do limite` : `resta ${brl(teto - v)} de ${brl(teto)}`}</small>` : ''}</div></div>`;
  }).join('') : recado('regando', 'Sem gastos para mostrar ainda.');
  return secao({ titulo: real ? 'Para onde foi' : 'Por categoria neste mês', corpo: corpo + '<p class="nota">Toque numa categoria para definir um limite mensal.</p>', ordem: 1, cresce: true });
}

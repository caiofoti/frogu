// Categorias do mês: quanto saiu, a diferença para o mês anterior e o limite de cada uma.
import * as repo from '../../db/repositorio.js';
import { brl, esc } from '../../ui/formato.js';
import { secao, barra } from '../../ui/componentes.js';
import { objetoDaCategoria } from '../../ui/avatar.js';

export function categorias(db, atual, anterior) {
  const tetos = Object.fromEntries(repo.orcamentos(db).map(o => [o.categoria, o.limite]));
  const antes = Object.fromEntries(anterior.categorias);
  const linhas = Object.entries({ ...Object.fromEntries(Object.keys(tetos).map(k => [k, 0])), ...Object.fromEntries(atual.categorias) })
    .sort((a, b) => b[1] - a[1]);
  const maior = Math.max(1, ...linhas.map(([, v]) => v));
  const nota = (nome, v) => {
    const teto = tetos[nome];
    if (teto) return v > teto ? `passou ${brl(v - teto)} do limite` : `restam ${brl(teto - v)} de ${brl(teto)}`;
    return antes[nome] ? `mês anterior: ${brl(antes[nome])}` : '';
  };
  const corpo = linhas.map(([nome, v]) => `<div class="categoria clicavel" role="button" tabindex="0" data-acao="editarTeto" data-categoria="${esc(nome)}">
    ${objetoDaCategoria(nome)}<div><div class="par-linha"><span>${esc(nome)}</span><b class="valor">${brl(v)}</b></div>
    ${barra(tetos[nome] ? v / tetos[nome] : v / maior, v > tetos[nome])}<small class="valor">${nota(nome, v)}</small></div></div>`).join('');
  return secao({ titulo: 'Por categoria', corpo: corpo + '<p class="nota">Toque em uma categoria para pôr um limite mensal.</p>', ordem: 1, cresce: true });
}

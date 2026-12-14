// Tabela dinâmica: categoria ou conta, mês a mês, em uma janela própria.
import * as repo from '../../db/repositorio.js';
import { banco } from '../../db/banco.js';
import { soma, semFolha } from '../../dominio/calculos.js';
import { nomeMes, mesDeHoje } from '../../dominio/meses.js';
import { num, esc } from '../../ui/formato.js';
import { botao } from '../../ui/componentes.js';
import { abrirCaixa } from '../../ui/janela.js';

const LINHAS = [['categoria', 'Categoria'], ['conta', 'Conta'], ['descricao', 'Descrição']];

function abrir(linha = 'categoria') {
  const db = banco(), meses = repo.meses(db).filter(m => m >= mesDeHoje()).slice(0, 6);
  const base = semFolha(repo.mensalTodos(db)).filter(i => meses.includes(i.mes));
  const total = itens => soma(itens);
  const celula = v => v ? num(v) : '·';
  const grupos = Object.entries(Object.groupBy(base, i => i[linha])).sort((a, b) => total(b[1]) - total(a[1]));
  abrirCaixa('Gastos mês a mês', `<div class="abas">${LINHAS.map(([v, t]) => botao('tabelaDinamica', t, { dados: { linha: v }, classe: v === linha ? 'ativa' : '' })).join('')}</div>
    <div class="rolar"><table class="pivo"><thead><tr><th></th>${meses.map(m => `<th class="n">${nomeMes(m)}</th>`).join('')}</tr></thead>
    <tbody>${grupos.map(([k, itens]) => `<tr><th>${esc(k)}</th>${meses.map(m => `<td class="n">${celula(total(itens.filter(i => i.mes === m)))}</td>`).join('')}</tr>`).join('')}</tbody>
    <tfoot><tr><th>Total</th>${meses.map(m => `<td class="n">${num(total(base.filter(i => i.mes === m)))}</td>`).join('')}</tr></tfoot></table></div>`);
  document.querySelector('#editor').classList.add('larga');
}

export const acoesTabela = {
  tabelaDinamica(_, { linha }) { abrir(linha); return false; },
};

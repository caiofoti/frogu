// Movimentações do extrato, agrupadas por dia.
import { soma } from '../../dominio/calculos.js';
import { diaMes, diaSemana } from '../../dominio/meses.js';
import { brl, num, esc } from '../../ui/formato.js';
import { avatar } from '../../ui/avatar.js';
import { secao, linha, lista, botao } from '../../ui/componentes.js';

const movimento = m => linha({ antes: avatar(m.descricao, m.categoria), titulo: esc(m.descricao),
  detalhe: `${esc(m.categoria)} · ${esc(m.origem)}`, depois: `<b>${num(-m.valor)}</b>`, acao: 'categorizar', dados: { id: m.id } });

const DIAS = 7;

export function movimentos(itens, tudo) {
  const dias = Object.entries(Object.groupBy(itens, m => m.data)).sort((a, b) => b[0].localeCompare(a[0]));
  const corpo = (tudo ? dias : dias.slice(0, DIAS)).map(([d, doDia]) =>
    `<h3 class="dia"><span>${diaSemana(d)}, ${diaMes(d)}</span><small class="valor">${brl(-soma(doDia))}</small></h3>${lista(doDia.map(movimento))}`).join('');
  const mais = dias.length > DIAS ? botao('verTudo', tudo ? 'Mostrar menos' : `Mostrar mais ${dias.length - DIAS} dias`, { classe: 'largo' }) : '';
  return secao({ titulo: 'Movimentações', ordem: 4, cresce: true, corpo: corpo + mais });
}

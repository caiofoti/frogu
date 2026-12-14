// Lista por data do que entra e sai, com o saldo depois de cada passo.
import { soma } from '../../dominio/calculos.js';
import { diasEntre } from '../../dominio/agenda.js';
import { nomeMes, diaMes, diaSemana, somarDias } from '../../dominio/meses.js';
import { brl, num, esc } from '../../ui/formato.js';
import { avatar, objeto } from '../../ui/avatar.js';
import { botao, linha, lista } from '../../ui/componentes.js';
import { recado } from '../../ui/mascote.js';
import { icone } from '../../ui/icones.js';
import { DIAS_VISIVEIS_AGENDA } from '../../config/app.js';

const ACOES = { entrada: 'receber', cartao: 'pagar', item: 'pagarItem' };

const check = (acao, id, mes, marcado, titulo) =>
  `<button class="check" data-acao="${acao}" data-id="${id}" data-mes="${mes}" aria-pressed="${marcado}" title="${titulo}" aria-label="${titulo}">${icone('ok')}</button>`;

/** Ajusta quantas vezes houve no mês, para o que se paga por vez. */
function contador(i, mes) {
  const passo = (d, sinal, rotulo) => `<button class="passo" data-acao="quantos" data-id="${i.id}" data-mes="${mes}" data-d="${d}" aria-label="${rotulo}" ${i.qtd + d < 0 ? 'disabled' : ''}>${sinal}</button>`;
  return `<span class="contador">${passo(-1, '−', 'Uma a menos')}<span>${i.qtd} × ${brl(i.unitario)}</span>${passo(1, '+', 'Uma a mais')}</span>`;
}

function quando(data, hoje) {
  const n = diasEntre(hoje, data);
  return n < 0 ? 'atrasado' : n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `em ${n} dias`;
}

function evento(e) {
  const entrada = e.tipo === 'entrada';
  const detalhe = e.tipo === 'cartao' ? botao('verFatura', `ver ${e.itens} ${e.itens === 1 ? 'compra' : 'compras'}`, { classe: 'ligacao', dados: { id: e.id, mes: e.mes } })
    : e.tipo === 'item' ? [e.conta, e.item.parcela && `${e.item.parcela}/${e.item.parc_total}`].filter(Boolean).map(esc).join(' · ')
      + (e.item.qtd == null ? '' : contador(e.item, e.mes))
    : e.liquido ? 'líquido, já sem os descontos em folha' : '';
  return linha({
    antes: check(ACOES[e.tipo], e.id, e.mes, false, entrada ? 'Marcar como recebido' : 'Marcar como paga')
      + (entrada ? objeto('cofrinho') : avatar(e.nome, e.item?.categoria)),
    titulo: esc(e.tipo === 'cartao' ? `Fatura ${e.nome}` : e.nome), detalhe,
    depois: `<div class="valores"><b class="${entrada ? 'entra' : ''}">${entrada ? '+' : ''}${num(e.valor)}</b>
      ${e.saldo == null ? '' : `<small class="valor ${e.saldo < 0 ? 'alerta' : ''}">fica ${num(e.saldo)}</small>`}</div>`,
  });
}

export function linhaDoTempo({ eventos, hoje }, tudo) {
  if (!eventos.length) return recado('dormindo', 'Nada pendente nos próximos meses.');
  const limite = somarDias(hoje, DIAS_VISIVEIS_AGENDA);
  const visiveis = tudo ? eventos : eventos.filter(e => e.data <= limite);
  const dias = Object.entries(Object.groupBy(visiveis, e => e.data)).map(([data, doDia]) =>
    `<h3 class="dia ${doDia[0].atrasado ? 'alerta' : ''}"><span>${diaSemana(data)}, ${diaMes(data)}</span><small>${quando(data, hoje)}</small></h3>
     <div class="lista">${doDia.map(evento).join('')}</div>`).join('');
  const resto = eventos.length - visiveis.length;
  return dias + (resto || tudo ? botao('verTudo', tudo ? 'Mostrar menos' : `Mostrar mais ${resto}`, { classe: 'largo' }) : '');
}

/** O que já foi marcado no mês corrente, para conferir ou desfazer. */
export function resolvidos({ meses, contas, hoje }) {
  const m = meses.find(x => x.mes === hoje.slice(0, 7));
  if (!m) return '';
  const feito = (acao, id, nome, valor, antes) => linha({ antes: check(acao, id, m.mes, true, 'Desmarcar') + antes,
    titulo: esc(nome), depois: `<b>${num(valor)}</b>`, classe: 'paga' });
  const linhas = [
    ...contas.filter(c => c.tipo === 'cartao' && m.pagas.has(c.id)).map(c => feito('pagar', c.id, c.nome, soma(m.itens.filter(i => i.conta_id === c.id)), avatar(c.nome))),
    ...m.itens.filter(i => m.itensPagos.has(i.id)).map(i => feito('pagarItem', i.id, i.descricao, i.valor, avatar(i.descricao, i.categoria))),
    ...m.receitas.filter(r => m.recebidos.has(r.id)).map(r => feito('receber', r.id, r.descricao, r.valor, objeto('cofrinho'))),
  ];
  return linhas.length ? `<details class="feitos"><summary>Já resolvido em ${nomeMes(m.mes)} (${linhas.length})</summary>${lista(linhas)}</details>` : '';
}

import { indiceMes } from './meses.js';

export const soma = l => l.reduce((t, x) => t + x.valor, 0);
export const agrupar = (l, chave) => l.reduce((o, x) => ((o[x[chave]] = (o[x[chave]] || 0) + x.valor), o), {});
export const semFolha = itens => itens.filter(i => i.conta_tipo !== 'folha');

export function balanco(itens, proventos) {
  const bruto = soma(proventos);
  const gastos = soma(semFolha(itens));
  const descontos = soma(itens) - gastos;
  return { bruto, descontos, liquido: bruto - descontos, gastos, sobra: bruto - descontos - gastos };
}

/**
 * Uso do limite a partir do retrato informado e das parcelas conhecidas.
 * itens: linhas mensais do cartão; mes: mês consultado.
 */
export function limiteCartao({ total, disponivel, mesFatura, informado, itens, mes }) {
  const usado = total - disponivel;
  // o valor informado pelo banco vale mais que a soma dos lançamentos
  const faturaAberta = informado ?? soma(itens.filter(i => i.mes === mesFatura));
  const parcelasFuturas = itens.filter(i => i.mes > mesFatura && i.tipo !== 'Fixo');
  const naoDetalhado = Math.max(0, usado - faturaAberta - soma(parcelasFuturas));
  const liberado = mes < mesFatura ? null
    : Math.min(total, disponivel + faturaAberta + soma(parcelasFuturas.filter(i => i.mes <= mes)));
  return { total, usado, disponivel, proporcao: total ? usado / total : 0, naoDetalhado, liberado };
}

/** Andamento de um parcelamento no mês consultado. */
export function parcelamento(l, mes) {
  const atual = l.parc_ini + indiceMes(mes) - indiceMes(l.inicio);
  const pagas = Math.min(l.parc_total, Math.max(l.parc_ini - 1, atual - 1));
  const ultima = l.fim ? Math.min(l.parc_total, l.parc_ini + indiceMes(l.fim) - indiceMes(l.inicio)) : l.parc_total;
  const restantes = Math.max(0, ultima - pagas);
  return { pagas, restantes, saldo: restantes * l.valor, fim: indiceMes(l.inicio) + ultima - l.parc_ini };
}

/** Efeito de uma compra nova sobre a sobra prevista. sobras: [{mes, sobra}] em ordem. */
export function simularCompra(sobras, total, parcelas, inicio) {
  const valor = Math.round(total / parcelas);
  const afetados = sobras.filter(s => s.mes >= inicio).slice(0, parcelas)
    .map(s => ({ mes: s.mes, sobra: s.sobra - valor }));
  const pior = afetados.reduce((p, s) => (!p || s.sobra < p.sobra ? s : p), null);
  return { valor, pior, negativos: afetados.filter(s => s.sobra < 0).length, foraDoPeriodo: parcelas - afetados.length };
}

/**
 * Caixa previsto para o fim do mês: saldo de hoje + o que falta entrar - o que falta sair.
 * Os descontos em folha saem junto com o salário (provento fixo) ainda não recebido.
 */
export function previsaoCaixa({ saldo, proventos, recebidos, itens, pagas, itensPagos }) {
  const faltam = proventos.filter(p => !recebidos.has(p.id));
  const descontos = faltam.some(p => p.recorrente) ? soma(itens.filter(i => i.conta_tipo === 'folha')) : 0;
  const aReceber = soma(faltam) - descontos;
  const aPagar = soma(emAberto(itens, pagas, itensPagos));
  return { aReceber, aPagar, previsto: saldo + aReceber - aPagar };
}

/** Quanto guardar por mês para chegar ao alvo até o prazo (inclusive o mês atual). */
export function planoObjetivo({ alvo, guardado, prazo }, mesAtual) {
  const falta = Math.max(0, alvo - guardado);
  const meses = Math.max(1, indiceMes(prazo) - indiceMes(mesAtual) + 1);
  return { falta, meses, porMes: Math.ceil(falta / meses), proporcao: Math.min(1, guardado / alvo), vencido: falta > 0 && prazo < mesAtual };
}

/** Gastos ainda não pagos: cartão pela fatura (conta), o resto item por item. */
export const emAberto = (itens, pagas, itensPagos = new Set()) =>
  semFolha(itens).filter(i => !pagas.has(i.conta_id) && !itensPagos.has(i.id));

/** Gasto real na janela que termina no movimento mais recente. Só conta o tipo "gasto". */
export function resumoGastos(movimentos, janela = 30) {
  const dia = d => Date.parse(`${d}T00:00:00Z`) / 864e5;
  const fim = Math.max(...movimentos.map(m => dia(m.data)));
  const itens = movimentos.filter(m => m.tipo === 'gasto' && fim - dia(m.data) < janela);
  const dias = itens.length ? fim - Math.min(...itens.map(m => dia(m.data))) + 1 : 0;
  const total = -soma(itens);
  const top = chave => Object.entries(agrupar(itens, chave)).map(([k, v]) => [k, -v]).sort((a, b) => b[1] - a[1]);
  return { itens, total, dias, porDia: dias ? Math.round(total / dias) : 0, categorias: top('categoria'), lugares: top('descricao') };
}

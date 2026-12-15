import { indiceMes, somarMeses } from './meses.js';

export const soma = l => l.reduce((t, x) => t + x.valor, 0);
export const agrupar = (l, chave) => l.reduce((o, x) => ((o[x[chave]] = (o[x[chave]] || 0) + x.valor), o), {});
export const semFolha = itens => itens.filter(i => i.conta_tipo !== 'folha');

export function balanco(itens, proventos) {
  const bruto = soma(proventos);
  const gastos = soma(semFolha(itens));
  const descontos = soma(itens) - gastos;
  return { bruto, descontos, liquido: bruto - descontos, gastos, sobra: bruto - descontos - gastos };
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



/** Parcelamentos abertos a partir de `mes`, do que termina antes para o que termina depois. */
export function parcelasAbertas(lancamentos, mes) {
  return lancamentos.filter(l => l.parc_total).map(l => ({ ...l, ...parcelamento(l, mes) }))
    .filter(l => l.restantes > 0).sort((a, b) => a.fim - b.fim || b.valor - a.valor);
}

const diasNoMes = mes => new Date(Number(mes.slice(0, 4)), Number(mes.slice(5)), 0).getDate();

/**
 * Compras de um mês. Fatura, estorno e transferência não são consumo.
 * A média considera os dias já passados (ou o mês inteiro, se ele acabou).
 */
export function gastosDoMes(movimentos, mes, hoje) {
  const itens = movimentos.filter(m => m.tipo === 'gasto' && m.data.startsWith(mes));
  const dias = mes === hoje.slice(0, 7) ? Number(hoje.slice(8)) : diasNoMes(mes);
  const somar = chave => Object.entries(agrupar(itens, chave)).map(([nome, v]) => [nome, -v]).sort((a, b) => b[1] - a[1]);
  const total = -soma(itens), porData = agrupar(itens, 'data');
  return {
    itens, total, dias, porDia: Math.round(total / dias), categorias: somar('categoria'), lugares: somar('descricao'),
    miudezas: -soma(itens.filter(m => -m.valor <= 2000)),
    serie: Array.from({ length: dias }, (_, i) => {
      const data = `${mes}-${String(i + 1).padStart(2, '0')}`;
      return { data, valor: -(porData[data] ?? 0) };
    }),
  };
}

/** Mês em que uma compra no cartão é paga, pelos dias de fechamento e vencimento. */
export function mesDoPagamento(data, { tipo, dia_fecha, dia_vence } = {}) {
  const mes = data.slice(0, 7);
  if (tipo !== 'cartao' || !dia_fecha || !dia_vence) return mes;
  const fecha = Number(data.slice(8)) > dia_fecha ? somarMeses(mes, 1) : mes;
  return dia_vence > dia_fecha ? fecha : somarMeses(fecha, 1);
}

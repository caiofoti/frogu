// O que entra e sai a partir de hoje, na ordem das datas, com o saldo depois de cada passo.
import { soma, semFolha } from './calculos.js';
import { indiceMes } from './meses.js';

export const DIA_PADRAO = 5; // usado enquanto nem o salário tem dia informado

const data = (mes, dia) => {
  const ultimo = new Date(Number(mes.slice(0, 4)), Number(mes.slice(5)), 0).getDate();
  return `${mes}-${String(Math.min(dia, ultimo)).padStart(2, '0')}`;
};
export const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

/**
 * meses: [{ mes, itens, receitas, pagas, itensPagos, recebidos }] em ordem.
 * Devolve só o que ainda está pendente. Conta sem vencimento é paga no dia do salário.
 */
export function agenda({ hoje, saldo, contas, meses }) {
  const eventos = [];
  for (const { mes, itens, receitas, pagas, itensPagos, recebidos } of meses) {
    const diaSalario = receitas.find(r => r.recorrente && r.dia)?.dia ?? DIA_PADRAO;
    const descontos = soma(itens.filter(i => i.conta_tipo === 'folha'));
    for (const r of receitas) {
      if (recebidos.has(r.id)) continue;
      eventos.push({ mes, tipo: 'entrada', id: r.id, nome: r.descricao, data: data(mes, r.dia ?? diaSalario),
        valor: r.valor - (r.recorrente ? descontos : 0) });
    }
    for (const c of contas.filter(c => c.tipo !== 'folha')) {
      const doMes = semFolha(itens).filter(i => i.conta_id === c.id);
      const quando = data(mes, c.dia_vence ?? diaSalario);
      if (c.tipo === 'cartao') {
        if (!pagas.has(c.id) && soma(doMes)) eventos.push({ mes, tipo: 'cartao', id: c.id, nome: c.nome, data: quando, valor: -soma(doMes), itens: doMes.length });
      } else {
        for (const i of doMes.filter(i => !itensPagos.has(i.id)))
          eventos.push({ mes, tipo: 'item', id: i.id, nome: i.descricao, data: quando, valor: -i.valor, item: i, conta: c.nome });
      }
    }
  }
  // no mesmo dia o dinheiro entra antes de sair
  eventos.sort((a, b) => a.data.localeCompare(b.data) || b.valor - a.valor);
  let atual = saldo ?? 0;
  for (const e of eventos) {
    e.atrasado = e.data < hoje;
    e.saldo = saldo == null ? null : (atual += e.valor);
  }
  return eventos;
}

/**
 * Quanto dá para gastar por dia, a partir de hoje, sem o saldo ficar negativo.
 * O saldo de cada dia precisa durar até o dia do próximo movimento.
 * `agora` vale até a próxima entrada; `depois` é a média possível contando as entradas seguintes.
 */
export function folga(eventos, hoje, saldo) {
  if (!eventos.length) return null;
  const fimDoDia = new Map([[hoje, saldo]]);
  for (const e of eventos) fimDoDia.set(e.atrasado ? hoje : e.data, e.saldo);
  const dias = [...fimDoDia];
  const pontos = dias.map(([, valor], i) => {
    const ate = dias[i + 1]?.[0] ?? dias[i][0];
    return { ate, saldo: valor, porDia: Math.max(0, Math.floor(valor / Math.max(1, diasEntre(hoje, ate)))) };
  });
  const entrada = eventos.find(e => e.valor > 0 && e.data > hoje)?.data;
  const menor = lista => lista.reduce((a, b) => (b.porDia < a.porDia ? b : a), lista[0]);
  const antes = entrada ? pontos.filter(p => p.ate <= entrada) : pontos;
  const depois = entrada ? pontos.filter(p => p.ate > entrada) : [];
  return { entrada, agora: menor(antes), depois: depois.length ? menor(depois) : null };
}

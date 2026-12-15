// Marcar o que foi pago ou recebido, com o efeito no saldo e a comemoração.
import { banco } from './lib/db/banco.js';
import * as repo from './lib/db/repositorio.js';
import { soma } from './lib/dominio/calculos.js';
import { festaDe, E_DECIMO } from './lib/config/categorias.js';
import { brl } from './lib/formato.js';
import { gravar, avisar, festejar } from './estado.svelte.js';

async function marcar(tipo, id, mes, valor, festa) {
  const [alternar, marcados] = tipo === 'item' ? [repo.alternarItemPago, repo.itensPagos] : [repo.alternarPago, repo.contasPagas];
  await gravar(db => alternar(db, id, mes, valor));
  if (!marcados(banco(), mes).has(id)) return;
  festejar(festa);
  const desfazer = () => gravar(db => alternar(db, id, mes, valor));
  const extra = repo.saldo(banco()) && { rotulo: 'Já estava no saldo', fn: () => gravar(db => repo.jaEstavaNoSaldo(db, tipo, id, mes)) };
  avisar(extra ? `Marcado como pago · saldo −${brl(valor)}` : 'Marcado como pago', desfazer, extra);
}

export const pagarCartao = (id, mes) =>
  marcar('conta', id, mes, soma(repo.mensal(banco(), mes).filter(i => i.conta_id === id)), 'pulando');

export function pagarItem(id, mes) {
  const item = repo.mensal(banco(), mes).find(i => i.id === id);
  const ultima = item.parcela && item.parcela === item.parc_total;
  return marcar('item', id, mes, item.valor, ultima ? 'corrente' : festaDe(item.categoria));
}

export async function receber(id, mes) {
  const r = repo.receitas(banco(), mes).find(x => x.id === id);
  await gravar(db => {
    // o salário (entrada fixa) chega líquido dos descontos em folha
    const descontos = r.recorrente ? soma(repo.mensal(db, mes).filter(i => i.conta_tipo === 'folha')) : 0;
    repo.alternarRecebido(db, r.id, mes, r.valor - descontos);
  });
  if (!repo.recebidos(banco(), mes).has(r.id)) return;
  festejar(E_DECIMO.test(r.descricao) ? 'presente' : 'moedas');
  avisar('Marcado como recebido', () => receber(r.id, mes));
}

export const ajustarQuantidade = (id, mes, delta) => {
  const item = repo.mensal(banco(), mes).find(i => i.id === id);
  return gravar(db => repo.definirQuantidade(db, id, mes, item.qtd + delta));
};

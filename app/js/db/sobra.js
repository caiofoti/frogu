// Uma só definição de "quanto sobra" para todas as telas.
import * as repo from './repositorio.js';
import { balanco, previsaoCaixa } from '../dominio/calculos.js';
import { mesDeHoje } from '../dominio/meses.js';

/** Mês atual com saldo informado: caixa previsto. Demais meses: entradas menos saídas. */
export function sobraDoMes(db, mes) {
  const itens = repo.mensal(db, mes), proventos = repo.receitas(db, mes), s = repo.saldo(db);
  if (mes !== mesDeHoje() || !s) return balanco(itens, proventos).sobra;
  return previsaoCaixa({ saldo: s.valor, proventos, recebidos: repo.recebidos(db, mes), itens, pagas: repo.contasPagas(db, mes), itensPagos: repo.itensPagos(db, mes) }).previsto;
}

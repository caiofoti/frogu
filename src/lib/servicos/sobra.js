// Uma só definição de "quanto sobra" para todas as telas.
import * as repo from '../db/repositorio.js';
import { balanco, previsaoCaixa } from '../dominio/calculos.js';
import { mesDeHoje } from '../dominio/meses.js';

/** O que ainda falta entrar e sair no mês, a partir de um saldo. */
export const caixaDoMes = (db, mes, saldo) => previsaoCaixa({ saldo, proventos: repo.receitas(db, mes), recebidos: repo.recebidos(db, mes),
  itens: repo.mensal(db, mes), pagas: repo.contasPagas(db, mes), itensPagos: repo.itensPagos(db, mes) });

/** Mês atual com saldo informado: caixa previsto. Demais meses: entradas menos saídas. */
export function sobraDoMes(db, mes) {
  const s = repo.saldo(db);
  if (mes !== mesDeHoje() || !s) return balanco(repo.mensal(db, mes), repo.receitas(db, mes)).sobra;
  return caixaDoMes(db, mes, s.valor).previsto;
}

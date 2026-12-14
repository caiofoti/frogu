// Consultas que juntam banco e regras, usadas por mais de uma tela.
import * as repo from '../db/repositorio.js';
import { agenda, folga } from '../dominio/agenda.js';
import { somarMeses } from '../dominio/meses.js';
import { MESES_DA_AGENDA } from '../config/app.js';
import { sobraDoMes } from './sobra.js';

export const hojeIso = () => new Date().toLocaleDateString('sv');

/** O que entra e sai a partir de hoje, desde o mês do último saldo informado. */
export function proximos(db, hoje = hojeIso()) {
  const atual = hoje.slice(0, 7), saldo = repo.saldo(db), contas = repo.contas(db);
  const inicio = [saldo?.data.slice(0, 7) ?? atual, atual].sort()[0];
  const fim = somarMeses(atual, MESES_DA_AGENDA);
  const meses = repo.meses(db).filter(m => m >= inicio && m <= fim).map(mes => ({
    mes, itens: repo.mensal(db, mes), receitas: repo.receitas(db, mes), pagas: repo.contasPagas(db, mes),
    itensPagos: repo.itensPagos(db, mes), recebidos: repo.recebidos(db, mes),
  }));
  const eventos = agenda({ hoje, saldo: saldo?.valor ?? null, contas, meses });
  return { hoje, saldo, contas, meses, eventos, folga: saldo ? folga(eventos, hoje, saldo.valor) : null };
}

export const sobras = (db, meses) => meses.map(mes => ({ mes, sobra: sobraDoMes(db, mes) }));

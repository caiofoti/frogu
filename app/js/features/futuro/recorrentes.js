// O que se repete todo mês e quanto isso pesa em um ano.
import * as repo from '../../db/repositorio.js';
import { semFolha, soma } from '../../dominio/calculos.js';
import { mesDeHoje } from '../../dominio/meses.js';
import { brl } from '../../ui/formato.js';
import { secao, lista, total } from '../../ui/componentes.js';
import { linhaItem } from '../mes/contas.js';

export function recorrentes(db) {
  const fixos = semFolha(repo.mensal(db, mesDeHoje())).filter(i => i.tipo === 'Fixo');
  if (!fixos.length) return '';
  return secao({ titulo: 'Recorrentes', extra: total(soma(fixos)), ordem: 6,
    corpo: lista(fixos.map(linhaItem)) + `<p class="nota valor">${brl(soma(fixos) * 12)} por ano.</p>` });
}

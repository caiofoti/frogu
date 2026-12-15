// Exportar, importar e lembretes: o que Ajustes faz com os dados.
import * as repo from './db/repositorio.js';
import { banco, exportar, importar, importarPacote, importarPlanilha, exportarPlanilha } from './db/banco.js';
import { soma, emAberto } from './dominio/calculos.js';
import { dataNoMes } from './dominio/meses.js';
import { gerarIcs } from './dominio/ics.js';
import { num, brl } from './formato.js';
import { baixar } from './baixar.js';
import { hojeIso } from './servicos/projecao.js';

/** Um lembrete por conta e mês que ainda tem o que pagar. */
export function vencimentos(db) {
  const contas = repo.contas(db).filter(c => c.tipo !== 'folha' && c.dia_vence);
  return repo.meses(db).flatMap(mes => {
    const itens = emAberto(repo.mensal(db, mes), repo.contasPagas(db, mes), repo.itensPagos(db, mes));
    return contas.flatMap(c => {
      const total = soma(itens.filter(i => i.conta_id === c.id)), data = dataNoMes(mes, c.dia_vence);
      return total && data >= hojeIso() ? [{ id: `${c.id}-${mes}`, data, titulo: `Vence ${c.nome}: ${brl(total)}` }] : [];
    });
  });
}

export const baixarLembretes = lista => baixar(gerarIcs(lista), 'vencimentos.ics', 'text/calendar');
export function baixarBackup() {
  localStorage.ultimoBackup = hojeIso();
  baixar(exportar(), `frogu-${hojeIso()}.sqlite`, 'application/octet-stream');
}
export const baixarPlanilha = () => baixar(exportarPlanilha(), `frogu-${hojeIso()}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

export function baixarCsv() {
  // apóstrofo impede a planilha de tratar texto como fórmula
  const celula = t => `"${String(t).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
  const linhas = repo.mensalTodos(banco()).map(i => [i.mes, i.conta, i.categoria, i.descricao, i.tipo,
    i.parcela ? `${i.parcela}/${i.parc_total}` : '', num(i.valor)].map(celula).join(';'));
  baixar('﻿' + ['Mês;Conta;Categoria;Descrição;Tipo;Parcela;Valor', ...linhas].join('\r\n'), 'frogu.csv', 'text/csv');
}

/** Backup .sqlite, planilha .xlsx ou pacote .json. Devolve o texto do resultado ou null se a pessoa desistiu. */
export async function importarArquivo(arquivo) {
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  const json = bytes[0] === 123 || arquivo.name.endsWith('.json'); // "{"
  const planilha = arquivo.name.toLowerCase().endsWith('.xlsx');
  if (!confirm(json ? 'Aplicar este pacote de dados? Uma cópia do banco atual é guardada antes.'
    : `Substituir todos os dados atuais ${planilha ? 'pelos da planilha' : 'pelo backup'}?`)) return null;
  try {
    if (planilha) { await importarPlanilha(bytes); return 'Planilha importada'; }
    if (!json) { await importar(bytes); return 'Backup restaurado'; }
    const r = await importarPacote(JSON.parse(new TextDecoder().decode(bytes)));
    return `${r.novos} novos, ${r.atualizados} ajustados, ${r.removidos} removidos, ${r.movimentos} movimentações`;
  } catch (e) { return json || planilha ? e.message : 'Arquivo não é um backup deste app.'; }
}

// Exportar, importar, PDF e lembretes.
import * as repo from '../../db/repositorio.js';
import { banco, exportar, importar, importarPacote, importarPlanilha, exportarPlanilha, apagarTudo } from '../../db/banco.js';
import { soma, emAberto } from '../../dominio/calculos.js';
import { dataNoMes } from '../../dominio/meses.js';
import { gerarIcs } from '../../dominio/ics.js';
import { num, brl } from '../../ui/formato.js';
import { avisar } from '../../ui/aviso.js';
import { baixar } from '../../ui/baixar.js';
import { hojeIso } from '../../servicos/projecao.js';

/** Um lembrete por conta e mês que ainda tem o que pagar. */
function vencimentos(db, meses) {
  const contas = repo.contas(db).filter(c => c.tipo !== 'folha' && c.dia_vence);
  return meses.flatMap(mes => {
    const itens = emAberto(repo.mensal(db, mes), repo.contasPagas(db, mes), repo.itensPagos(db, mes));
    return contas.flatMap(c => {
      const total = soma(itens.filter(i => i.conta_id === c.id));
      const data = dataNoMes(mes, c.dia_vence);
      return total && data >= hojeIso() ? [{ id: `${c.id}-${mes}`, data, titulo: `Vence ${c.nome}: ${brl(total)}` }] : [];
    });
  });
}

export const acoesDados = {
  async apagarTudo() {
    if (!confirm('Apagar todos os lançamentos, contas e compras deste aparelho? Uma cópia fica guardada, mas o app começa vazio.')) return false;
    await apagarTudo();
    location.reload();
    return false;
  },
  lembretes({ meses }) {
    const lista = vencimentos(banco(), meses);
    if (!lista.length) avisar('Nenhum vencimento em aberto');
    else baixar(gerarIcs(lista), 'vencimentos.ics', 'text/calendar');
    return false;
  },
  exportar() {
    localStorage.ultimoBackup = hojeIso();
    baixar(exportar(), `frogu-${hojeIso()}.sqlite`, 'application/octet-stream');
  },
  exportarXlsx() {
    baixar(exportarPlanilha(), `frogu-${hojeIso()}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    return false;
  },
  exportarCsv() {
    // apóstrofo impede a planilha de tratar texto como fórmula
    const celula = t => `"${String(t).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
    const linhas = repo.mensalTodos(banco()).map(i => [i.mes, i.conta, i.categoria, i.descricao, i.tipo,
      i.parcela ? `${i.parcela}/${i.parc_total}` : '', num(i.valor)].map(celula).join(';'));
    baixar('\uFEFF' + ['Mês;Conta;Categoria;Descrição;Tipo;Parcela;Valor', ...linhas].join('\r\n'), 'frogu.csv', 'text/csv');
    return false;
  },
  async importar(_, __, arquivo) {
    const bytes = new Uint8Array(await arquivo.arrayBuffer());
    const eJson = bytes[0] === 123 || arquivo.name.endsWith('.json'); // "{"
    const ePlanilha = arquivo.name.toLowerCase().endsWith('.xlsx');
    if (!confirm(eJson ? 'Aplicar este pacote de dados? Uma cópia do banco atual é guardada antes.'
      : `Substituir todos os dados atuais ${ePlanilha ? 'pelos da planilha' : 'pelo backup'}?`)) return false;
    try {
      if (ePlanilha) {
        await importarPlanilha(bytes);
        return avisar('Planilha importada');
      }
      if (!eJson) return await importar(bytes);
      const r = await importarPacote(JSON.parse(new TextDecoder().decode(bytes)));
      avisar(`${r.novos} novos, ${r.atualizados} ajustados, ${r.removidos} removidos, ${r.movimentos} movimentações`);
    } catch (e) { alert(eJson || ePlanilha ? e.message : 'Arquivo não é um backup deste app.'); }
  },
};

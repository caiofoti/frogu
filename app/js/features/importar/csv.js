// Importação de fatura/extrato CSV: escolhe o destino, revisa e confirma.
import * as repo from '../../db/repositorio.js';
import { banco, gravar } from '../../db/banco.js';
import { lerCsv } from '../../dominio/csv.js';
import { nomeMes } from '../../dominio/meses.js';
import { esc, num } from '../../ui/formato.js';
import { escolha, escolhaMes } from '../../ui/componentes.js';
import { recado } from '../../ui/mascote.js';
import { avatar } from '../../ui/avatar.js';
import { abrirCaixa, fecharCaixa } from '../../ui/janela.js';
import { avisar } from '../../ui/aviso.js';

let revisao = null; // linhas lidas, aguardando confirmação

export function abrirImportacao(db, { mes, meses }) {
  const contas = repo.contas(db).filter(c => c.tipo !== 'folha');
  abrirCaixa('Importar CSV', `${recado('puxando', 'Fatura do cartão ou extrato em CSV.')}<form id="destino">
    <fieldset><legend>De qual conta?</legend>${escolha('conta', contas.map(c => [c.id, c.nome, avatar(c.nome)]), contas[0]?.id, 'chips')}</fieldset>
    <fieldset><legend>Mês do pagamento</legend>${escolhaMes('mes', meses, mes)}</fieldset>
    <label class="botao c2">Escolher arquivo<input type="file" accept=".csv,text/csv,text/plain" data-arquivo="lerCsv" hidden></label>
  </form>`);
}

export async function revisar(arquivo, form) {
  const contaId = Number(form.elements.conta.value), mes = form.elements.mes.value, db = banco();
  const bytes = await arquivo.arrayBuffer();
  let texto = new TextDecoder().decode(bytes);
  if (texto.includes('\uFFFD')) texto = new TextDecoder('windows-1252').decode(bytes); // bancos que não usam UTF-8
  const linhas = lerCsv(texto);
  if (!linhas.length) return avisar('Não reconheci despesas nesse arquivo');

  // mesmo valor já lançado na conta e no mês conta como repetido (um para um)
  const existentes = repo.mensal(db, mes).filter(i => i.conta_id === contaId).map(i => i.valor);
  revisao = { contaId, mes, linhas: linhas.map(l => {
    const i = existentes.indexOf(l.valor);
    if (i >= 0) existentes.splice(i, 1);
    return { ...l, repetido: i >= 0, categoria: repo.categoriaSugerida(db, l.descricao) ?? 'Outros' };
  }) };

  const conta = repo.contas(db).find(c => c.id === contaId);
  abrirCaixa(`${esc(conta.nome)} · ${nomeMes(mes)}`, `<form data-form="importarCsv"><div class="lista c2">${revisao.linhas.map((l, i) =>
    `<label class="linha"><input type="checkbox" name="l${i}" ${l.repetido ? '' : 'checked'}>
      <span class="texto"><span class="nome">${esc(l.descricao)}</span>
      <small>${esc(l.categoria)}${l.parc_total ? ` · ${l.parc_ini}/${l.parc_total}` : ''}${l.repetido ? ' · já lançado' : ''}</small></span>
      <b>${num(l.valor)}</b></label>`).join('')}</div>
    <button class="prim c2">Importar marcados</button></form>`);
}

export async function confirmar(estado, v) {
  const escolhidas = revisao.linhas.filter((_, i) => v[`l${i}`]);
  if (!escolhidas.length) return 'Marque ao menos um item.';
  await gravar(db => {
    const conta = repo.registro(db, 'conta', revisao.contaId);
    for (const { repetido, categoria, data, ...l } of escolhidas) {
      const categoria_id = repo.idCategoria(db, categoria);
      const id = repo.inserir(db, 'lancamento', { ...l, conta_id: conta.id, categoria_id, inicio: revisao.mes });
      // com a data no arquivo, a compra também entra em Gastos
      if (data && !l.parc_total) repo.inserir(db, 'movimento', { data, origem: conta.nome, descricao: l.descricao, categoria_id, tipo: 'gasto', valor: -l.valor, lancamento_id: id });
    }
  });
  estado.mes = revisao.mes;
  revisao = null;
  fecharCaixa();
}

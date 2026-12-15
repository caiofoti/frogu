// "Pacote de dados": JSON com correções e movimentações, aplicado uma vez sobre o banco atual.
import * as repo from './repositorio.js';

export const FORMATO = 'financas-pacote';
export const jaAplicado = (db, id) => !!db.um('SELECT 1 AS x FROM config WHERE chave=?', [`pacote:${id}`]);

// nomes de coluna vão para o SQL: só entram os conhecidos, o resto do arquivo é ignorado
const COLUNAS = {
  conta: ['nome', 'tipo', 'cor', 'dia_fecha', 'dia_vence', 'limite_total'],
  lancamento: ['descricao', 'valor', 'inicio', 'fim', 'parc_ini', 'parc_total', 'recorrente', 'qtd', 'revisar', 'ir'],
  movimento: ['data', 'origem', 'descricao', 'tipo', 'valor', 'lancamento_id'],
  fatura: ['mes', 'valor_informado', 'limite_disponivel'],
};
const so = (obj, tabela) => Object.fromEntries(Object.entries(obj).filter(([k]) => COLUNAS[tabela].includes(k)));
const EDITAVEIS = ['ir', 'inicio', 'parc_ini', 'parc_total', 'valor', 'recorrente', 'revisar', 'descricao', 'qtd'];

export function aplicarPacote(db, p) {
  if (p?.formato !== FORMATO || p.versao !== 1 || !p.id) throw new Error('Arquivo não é um pacote de dados deste app.');
  if (jaAplicado(db, p.id)) throw new Error('Este pacote já foi importado.');

  const resumo = { novos: 0, atualizados: 0, removidos: 0, movimentos: 0 };
  db.transacao(() => {
    const idConta = nome => {
      const c = db.um('SELECT id FROM conta WHERE nome=?', [nome]);
      if (!c) throw new Error(`Conta desconhecida no pacote: ${nome}`);
      return c.id;
    };
    const achar = ({ conta, descricao, inicio, valor }) => db.query(
      `SELECT id FROM lancamento WHERE conta_id=? AND descricao=?
       AND (?3 IS NULL OR inicio=?3) AND (?4 IS NULL OR valor=?4)`,
      [idConta(conta), descricao, inicio ?? null, valor ?? null]).map(l => l.id);

    for (const c of p.contas ?? [])
      if (!db.um('SELECT 1 AS x FROM conta WHERE nome=?', [c.nome])) repo.inserir(db, 'conta', so(c, 'conta'));

    for (const alvo of p.remover ?? [])
      for (const id of achar(alvo)) { repo.excluir(db, 'lancamento', id); resumo.removidos++; }

    for (const { onde, mudar } of p.atualizar ?? []) {
      const campos = Object.fromEntries(Object.entries(mudar).filter(([k]) => EDITAVEIS.includes(k)));
      if (mudar.categoria) campos.categoria_id = repo.idCategoria(db, mudar.categoria);
      for (const id of achar(onde)) { repo.atualizar(db, 'lancamento', id, campos); resumo.atualizados++; }
    }

    for (const { onde, mudar } of p.atualizarReceitas ?? []) {
      const campos = Object.fromEntries(['descricao', 'valor', 'inicio', 'dia'].filter(k => k in mudar).map(k => [k, mudar[k]]));
      for (const { id } of db.query('SELECT id FROM receita WHERE descricao=?', [onde.descricao])) {
        repo.atualizar(db, 'receita', id, campos);
        resumo.atualizados++;
      }
    }

    for (const { conta, categoria, ...l } of p.lancamentos ?? []) {
      repo.inserir(db, 'lancamento', { ...so(l, 'lancamento'), conta_id: idConta(conta), categoria_id: repo.idCategoria(db, categoria) });
      resumo.novos++;
    }
    for (const { conta, ...f } of p.faturas ?? []) repo.salvarFatura(db, { conta_id: idConta(conta), ...so(f, 'fatura') });

    // marcações já refletidas no saldo informado: valor 0 para não descontar de novo
    const marcar = (tabela, coluna, id, mes) =>
      db.run(`INSERT OR REPLACE INTO ${tabela}(${coluna}, mes, valor) VALUES(?,?,0)`, [id, mes]);
    for (const { conta, mes } of p.pagas ?? []) marcar('pagamento', 'conta_id', idConta(conta), mes);
    for (const { mes, ...alvo } of p.itensPagos ?? [])
      for (const id of achar(alvo)) marcar('pagamento_item', 'lancamento_id', id, mes);
    for (const { descricao, mes } of p.recebidos ?? [])
      for (const { id } of db.query('SELECT id FROM receita WHERE descricao=?', [descricao])) marcar('recebimento', 'receita_id', id, mes);

    for (const { categoria, ...m } of p.movimentos ?? []) {
      repo.inserir(db, 'movimento', { ...so(m, 'movimento'), categoria_id: repo.idCategoria(db, categoria) });
      resumo.movimentos++;
    }
    for (const { onde, mudar } of p.atualizarMovimentos ?? []) {
      const campos = Object.fromEntries(['descricao', 'tipo'].filter(k => k in mudar).map(k => [k, mudar[k]]));
      if (mudar.categoria) campos.categoria_id = repo.idCategoria(db, mudar.categoria);
      for (const { id } of db.query('SELECT id FROM movimento WHERE descricao=? AND data=?', [onde.descricao, onde.data]))
      {
        repo.atualizar(db, 'movimento', id, campos);
        resumo.atualizados++;
      }
    }
    for (const r of p.reservas ?? []) repo.salvarReserva(db, r);
    if (p.saldo) repo.informarSaldo(db, p.saldo.valor, p.saldo.data);
    db.run('INSERT INTO config VALUES(?,?)', [`pacote:${p.id}`, new Date().toISOString()]);
  });
  return resumo;
}

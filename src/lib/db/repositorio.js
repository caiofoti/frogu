// Todo o SQL de leitura e escrita da aplicação.

// nomes de tabela e coluna vêm sempre do código; valores sempre por parâmetro
export function inserir(db, tabela, obj) {
  const cols = Object.keys(obj);
  db.run(`INSERT INTO ${tabela}(${cols}) VALUES(${cols.map(() => '?')})`, cols.map(c => obj[c]));
  return db.um('SELECT last_insert_rowid() AS id').id;
}
export function atualizar(db, tabela, id, obj) {
  const cols = Object.keys(obj);
  db.run(`UPDATE ${tabela} SET ${cols.map(c => `${c}=?`)} WHERE id=?`, [...cols.map(c => obj[c]), id]);
}
export const excluir = (db, tabela, id) => db.run(`DELETE FROM ${tabela} WHERE id=?`, [id]);

export function idCategoria(db, nome) {
  return db.um('SELECT id FROM categoria WHERE nome=?', [nome])?.id ?? inserir(db, 'categoria', { nome });
}

export const config = db => Object.fromEntries(db.query('SELECT chave,valor FROM config').map(r => [r.chave, r.valor]));
export const salvarConfig = (db, chave, valor) =>
  db.run('INSERT INTO config VALUES(?,?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor', [chave, valor]);

export const meses = db => db.query('SELECT mes FROM v_mes').map(r => r.mes);
export const contas = db => db.query('SELECT * FROM conta ORDER BY id');
export const contaEmUso = (db, id) => !!db.um('SELECT 1 AS x FROM lancamento WHERE conta_id=? LIMIT 1', [id]);
/** As mais usadas primeiro; sem uso, na ordem em que foram criadas. */
export const categorias = db => db.query(
  'SELECT k.nome FROM categoria k ORDER BY (SELECT COUNT(*) FROM lancamento l WHERE l.categoria_id=k.id) DESC, k.id').map(r => r.nome);

export const mensal = (db, mes) => db.query('SELECT * FROM v_mensal WHERE mes=? ORDER BY conta_id, valor DESC', [mes]);
export const mensalTodos = db => db.query('SELECT * FROM v_mensal ORDER BY mes');
export const receitas = (db, mes) => db.query('SELECT * FROM v_receita_mensal WHERE mes=? ORDER BY valor DESC', [mes]);

export const lancamento = (db, id) => db.um(
  'SELECT l.*, k.nome AS categoria FROM lancamento l JOIN categoria k ON k.id=l.categoria_id WHERE l.id=?', [id]);
export const lancamentos = db => db.query(
  'SELECT l.*, c.nome AS conta, c.cor, c.tipo AS conta_tipo, k.nome AS categoria FROM lancamento l JOIN conta c ON c.id=l.conta_id JOIN categoria k ON k.id=l.categoria_id ORDER BY l.valor DESC');
export const pendencias = db => db.query('SELECT id,descricao,revisar FROM lancamento WHERE revisar IS NOT NULL');

/** Categoria usada da última vez com a mesma descrição. */
export const categoriaSugerida = (db, descricao) => db.um(
  `SELECT k.nome FROM lancamento l JOIN categoria k ON k.id=l.categoria_id
   WHERE l.descricao = ? COLLATE NOCASE ORDER BY l.id DESC LIMIT 1`, [descricao.trim()])?.nome;

/** Último retrato de limite informado para o cartão. */
export const retratoLimite = (db, contaId) => db.um(
  'SELECT * FROM fatura WHERE conta_id=? AND limite_disponivel IS NOT NULL ORDER BY mes DESC LIMIT 1', [contaId]);
export const fatura = (db, contaId, mes) => db.um('SELECT * FROM fatura WHERE conta_id=? AND mes=?', [contaId, mes]);
export const salvarFatura = (db, f) => db.run(
  `INSERT INTO fatura VALUES(?,?,?,?) ON CONFLICT(conta_id,mes)
   DO UPDATE SET valor_informado=excluded.valor_informado, limite_disponivel=excluded.limite_disponivel`,
  [f.conta_id, f.mes, f.valor_informado, f.limite_disponivel]);

export const registro = (db, tabela, id) => db.um(`SELECT * FROM ${tabela} WHERE id=?`, [id]);

export const contasPagas = (db, mes) => new Set(db.query('SELECT conta_id FROM pagamento WHERE mes=?', [mes]).map(r => r.conta_id));
/** Saldo em conta informado; null enquanto não houver. */
export function saldo(db) {
  const c = config(db);
  return c.saldo == null ? null : { valor: Number(c.saldo), data: c.saldo_data };
}
export function informarSaldo(db, valor, data) {
  salvarConfig(db, 'saldo', String(valor));
  salvarConfig(db, 'saldo_data', data);
}
function moverSaldo(db, diferenca) {
  const s = saldo(db);
  if (s) salvarConfig(db, 'saldo', String(s.valor + diferenca));
}

// marcar mexe no saldo; desmarcar devolve exatamente o valor registrado
function alternar(db, tabela, coluna, id, mes, valor, sinal) {
  const marcado = db.um(`SELECT valor FROM ${tabela} WHERE ${coluna}=? AND mes=?`, [id, mes]);
  if (marcado) {
    db.run(`DELETE FROM ${tabela} WHERE ${coluna}=? AND mes=?`, [id, mes]);
    moverSaldo(db, -sinal * marcado.valor);
  } else {
    inserir(db, tabela, { [coluna]: id, mes, valor });
    moverSaldo(db, sinal * valor);
  }
}
export const alternarPago = (db, contaId, mes, valor) => alternar(db, 'pagamento', 'conta_id', contaId, mes, valor, -1);
export const alternarRecebido = (db, receitaId, mes, valor) => alternar(db, 'recebimento', 'receita_id', receitaId, mes, valor, 1);
export const recebidos = (db, mes) => new Set(db.query('SELECT receita_id FROM recebimento WHERE mes=?', [mes]).map(r => r.receita_id));

export const orcamentos = db => db.query(
  'SELECT o.categoria_id AS id, k.nome AS categoria, o.limite FROM orcamento o JOIN categoria k ON k.id=o.categoria_id ORDER BY k.nome');
export const salvarOrcamento = (db, categoria, limite) => db.run(
  'INSERT INTO orcamento VALUES(?,?) ON CONFLICT(categoria_id) DO UPDATE SET limite=excluded.limite', [idCategoria(db, categoria), limite]);
export const excluirOrcamento = (db, categoriaId) => db.run('DELETE FROM orcamento WHERE categoria_id=?', [categoriaId]);
export const reservas = db => db.query('SELECT * FROM reserva ORDER BY nome');
export const salvarReserva = (db, { nome, valor, data }) => db.run(
  'INSERT INTO reserva(nome,valor,data) VALUES(?,?,?) ON CONFLICT(nome) DO UPDATE SET valor=excluded.valor, data=excluded.data', [nome, valor, data]);
export const objetivos = db => db.query('SELECT * FROM objetivo ORDER BY prazo');

export const itensPagos = (db, mes) => new Set(db.query('SELECT lancamento_id FROM pagamento_item WHERE mes=?', [mes]).map(r => r.lancamento_id));
export const alternarItemPago = (db, id, mes, valor) => alternar(db, 'pagamento_item', 'lancamento_id', id, mes, valor, -1);

/** O que já foi marcado como pago ou recebido, o mais recente primeiro (a ordem de gravação vale como histórico). */
export const marcados = (db, limite = 30) => db.query(`
  SELECT * FROM (
    SELECT 'item' AS tipo, p.rowid AS ordem, l.id, l.descricao AS nome, p.mes, p.valor FROM pagamento_item p JOIN lancamento l ON l.id = p.lancamento_id
    UNION ALL SELECT 'conta', p.rowid, c.id, 'Fatura ' || c.nome, p.mes, p.valor FROM pagamento p JOIN conta c ON c.id = p.conta_id
    UNION ALL SELECT 'entrada', r.rowid, e.id, e.descricao, r.mes, r.valor FROM recebimento r JOIN receita e ON e.id = r.receita_id
  ) ORDER BY ordem DESC LIMIT ?`, [limite]);
export const desmarcar = (db, m) =>
  (m.tipo === 'item' ? alternarItemPago : m.tipo === 'conta' ? alternarPago : alternarRecebido)(db, m.id, m.mes, m.valor);

const PAGAMENTOS = { conta: ['pagamento', 'conta_id'], item: ['pagamento_item', 'lancamento_id'] };
/** O dinheiro já tinha saído antes de informar o saldo: mantém pago sem descontar de novo. */
export function jaEstavaNoSaldo(db, tipo, id, mes) {
  const [tabela, coluna] = PAGAMENTOS[tipo];
  const marcado = db.um(`SELECT valor FROM ${tabela} WHERE ${coluna}=? AND mes=?`, [id, mes]);
  if (!marcado) return;
  moverSaldo(db, marcado.valor);
  db.run(`UPDATE ${tabela} SET valor=0 WHERE ${coluna}=? AND mes=?`, [id, mes]);
}

export const movimentos = db => db.query(
  'SELECT m.*, k.nome AS categoria FROM movimento m JOIN categoria k ON k.id=m.categoria_id ORDER BY m.data DESC, m.id DESC');
export const recategorizar = (db, descricao, categoria) => db.run(
  'UPDATE movimento SET categoria_id=? WHERE descricao=?', [idCategoria(db, categoria), descricao]);

export const definirQuantidade = (db, id, mes, qtd) => db.run(
  'INSERT INTO quantidade VALUES(?,?,?) ON CONFLICT(lancamento_id,mes) DO UPDATE SET qtd=excluded.qtd', [id, mes, qtd]);

export const movimentoDoLancamento = (db, id) => db.um('SELECT * FROM movimento WHERE lancamento_id=?', [id]);

/** Exclui o lançamento devolvendo ao saldo o que ele já tinha tirado. Retorna o necessário para desfazer. */
export function removerLancamento(db, id) {
  const filhos = tabela => db.query(`SELECT * FROM ${tabela} WHERE lancamento_id=?`, [id]);
  const copia = { linha: registro(db, 'lancamento', id), movimento: filhos('movimento'), pagamento_item: filhos('pagamento_item'), quantidade: filhos('quantidade') };
  moverSaldo(db, copia.pagamento_item.reduce((t, p) => t + p.valor, 0));
  excluir(db, 'lancamento', id);
  return copia;
}
export function restaurarLancamento(db, { linha, ...filhos }) {
  inserir(db, 'lancamento', linha);
  for (const [tabela, linhas] of Object.entries(filhos)) linhas.forEach(l => inserir(db, tabela, l));
  moverSaldo(db, -filhos.pagamento_item.reduce((t, p) => t + p.valor, 0));
}

/** Mantém a movimentação e o pagamento de uma compra iguais ao lançamento editado. */
export function sincronizarCompra(db, id) {
  const l = lancamento(db, id), m = movimentoDoLancamento(db, id);
  if (!m) return;
  atualizar(db, 'movimento', m.id, { descricao: l.descricao, categoria_id: l.categoria_id, valor: -l.valor });
  const pago = db.um('SELECT mes, valor FROM pagamento_item WHERE lancamento_id=? AND valor>0', [id]);
  if (!pago) return;
  moverSaldo(db, pago.valor - l.valor);
  db.run('UPDATE pagamento_item SET valor=? WHERE lancamento_id=? AND mes=?', [l.valor, id, pago.mes]);
}

/** O período acompanhado avança sozinho: sempre há meses à frente. */
export function cobrirPeriodo(db, primeiro, ultimo) {
  const { mes_inicial, mes_final } = config(db);
  const novo = { mes_inicial: !mes_inicial || primeiro < mes_inicial ? primeiro : null, mes_final: !mes_final || ultimo > mes_final ? ultimo : null };
  for (const [chave, valor] of Object.entries(novo)) if (valor) salvarConfig(db, chave, valor);
  return Object.values(novo).some(Boolean);
}

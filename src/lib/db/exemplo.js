// Dados fictícios, com datas relativas a hoje, para conhecer o app.
import * as repo from './repositorio.js';
import { HORIZONTE_PADRAO } from '../config/app.js';
import { somarMeses, somarDias } from '../dominio/meses.js';

export function carregarExemplo(db, hoje = new Date().toLocaleDateString('sv')) {
  const mes = hoje.slice(0, 7), antes = somarMeses(mes, -1);
  const conta = (nome, campos) => db.um('SELECT id FROM conta WHERE nome=?', [nome])?.id ?? repo.inserir(db, 'conta', { nome, ...campos });
  const banco = conta('Cartão do banco', { tipo: 'cartao', cor: 1, dia_fecha: 3, dia_vence: 10, limite_total: 400000 });
  const loja = conta('Cartão da loja', { tipo: 'cartao', cor: 2, dia_fecha: 20, dia_vence: 27, limite_total: 120000 });
  const pix = conta('Pix e boletos', { tipo: 'outro', cor: 3 });
  const folha = conta('Folha', { tipo: 'folha', cor: 0 });
  repo.salvarFatura(db, { conta_id: banco, mes, valor_informado: null, limite_disponivel: 185000 });

  const lancar = (conta_id, descricao, categoria, valor, extra = {}) =>
    repo.inserir(db, 'lancamento', { conta_id, categoria_id: repo.idCategoria(db, categoria), descricao, valor, inicio: antes, ...extra });
  lancar(folha, 'Previdência', 'Impostos', 46000, { recorrente: 1 });
  lancar(folha, 'Vale transporte', 'Benefícios', 14000, { recorrente: 1 });
  lancar(pix, 'Aluguel', 'Outros', 130000, { recorrente: 1 });
  lancar(pix, 'Internet', 'Assinaturas', 9990, { recorrente: 1 });
  lancar(pix, 'Aulas de inglês', 'Estudos', 6000, { recorrente: 1, qtd: 4 });
  lancar(pix, 'Plano de saúde', 'Saúde', 38000, { recorrente: 1, ir: 'saude' });
  lancar(pix, 'Mensalidade do curso', 'Estudos', 45000, { recorrente: 1, ir: 'educacao' });
  lancar(banco, 'Streaming', 'Assinaturas', 3990, { recorrente: 1 });
  lancar(banco, 'Notebook', 'Eletrônicos', 32000, { parc_ini: 1, parc_total: 10 });
  lancar(banco, 'Passagens', 'Viagem', 21500, { parc_ini: 2, parc_total: 5 });
  lancar(loja, 'Roupas', 'Compras', 8990, { parc_ini: 1, parc_total: 3 });
  lancar(banco, 'Supermercado', 'Mercado', 38650, { inicio: mes });
  lancar(banco, 'Consulta', 'Saúde', 25000, { inicio: mes, ir: 'saude' });

  repo.inserir(db, 'receita', { descricao: 'Salário', valor: 520000, inicio: antes, recorrente: 1, dia: 5 });
  repo.inserir(db, 'receita', { descricao: 'Trabalho extra', valor: 80000, inicio: mes, recorrente: 0, dia: 22 });
  repo.informarSaldo(db, 164000, hoje);
  repo.salvarOrcamento(db, 'Alimentação', 60000);
  repo.inserir(db, 'objetivo', { nome: 'Reserva', alvo: 600000, guardado: 90000, prazo: somarMeses(mes, 10) });

  // trinta dias de gastos variados, sempre iguais para o mesmo dia
  const gastos = [['Padaria', 'Alimentação', 1450], ['Ônibus', 'Transporte', 960], ['Restaurante', 'Alimentação', 4200],
    ['Feira', 'Mercado', 5870], ['Cinema', 'Lazer', 3600], ['Café', 'Alimentação', 850]];
  for (let d = 0; d < 30; d++) {
    const data = somarDias(hoje, -d);
    for (let n = 0; n < (d % 3 === 0 ? 2 : 1); n++) {
      const [descricao, categoria, valor] = gastos[(d * 7 + n * 3) % gastos.length];
      repo.inserir(db, 'movimento', { data, origem: 'Exemplo', descricao, categoria_id: repo.idCategoria(db, categoria), tipo: 'gasto', valor: -valor });
    }
  }
  // o mês anterior já está quitado
  for (const id of [banco, loja]) db.run('INSERT OR IGNORE INTO pagamento(conta_id,mes,valor) VALUES(?,?,0)', [id, antes]);
  db.run('INSERT OR IGNORE INTO pagamento_item(lancamento_id,mes,valor) SELECT id,?,0 FROM lancamento WHERE conta_id=?', [antes, pix]);
  db.run('INSERT OR IGNORE INTO recebimento(receita_id,mes,valor) SELECT id,?,0 FROM receita WHERE recorrente=1', [antes]);
  // no mês corrente, o que já venceu também está em dia (saldo informado depois disso)
  const dia = Number(hoje.slice(8));
  for (const [id, vence] of [[banco, 10], [loja, 27]])
    if (vence <= dia) db.run('INSERT OR IGNORE INTO pagamento(conta_id,mes,valor) VALUES(?,?,0)', [id, mes]);
  if (dia >= 5) {
    db.run('INSERT OR IGNORE INTO pagamento_item(lancamento_id,mes,valor) SELECT id,?,0 FROM lancamento WHERE conta_id=?', [mes, pix]);
    db.run('INSERT OR IGNORE INTO recebimento(receita_id,mes,valor) SELECT id,?,0 FROM receita WHERE recorrente=1', [mes]);
  }
  if (dia >= 22) db.run('INSERT OR IGNORE INTO recebimento(receita_id,mes,valor) SELECT id,?,0 FROM receita WHERE recorrente=0', [mes]);
  // o período acompanhado precisa cobrir o exemplo
  const { mes_inicial, mes_final } = repo.config(db), fim = somarMeses(mes, HORIZONTE_PADRAO);
  if (mes_inicial > antes) repo.salvarConfig(db, 'mes_inicial', antes);
  if (mes_final < fim) repo.salvarConfig(db, 'mes_final', fim);
}

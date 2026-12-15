const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const raiz = path.join(__dirname, '..');
const mod = p => import(pathToFileURL(path.join(raiz, 'src', 'lib', p)));

async function bancoTeste() {
  const SQL = await require(path.join(raiz, 'public', 'vendor', 'sql-wasm.js'))({ locateFile: f => path.join(raiz, 'public', 'vendor', f) });
  const { criarBanco } = await mod('db/nucleo.js');
  const { semear } = await mod('db/semente.js');
  const db = criarBanco(SQL);
  db.migrar();
  semear(db, {
    config: { mes_inicial: '2030-11', mes_final: '2031-03' },
    contas: [{ nome: 'C', tipo: 'cartao' }],
    lancamentos: [
      { conta: 'C', categoria: 'x', descricao: 'parcelado', valor: 100, inicio: '2030-12', parc_ini: 2, parc_total: 3 },
      { conta: 'C', categoria: 'X', descricao: 'fixo', valor: 10, inicio: '2031-01', recorrente: 1 },
      { conta: 'C', categoria: 'y', descricao: 'avulso', valor: 1, inicio: '2030-11' },
    ],
  });
  return db;
}

test('view mensal projeta avulso, parcelas e fixos, atravessando o ano', async () => {
  const db = await bancoTeste();
  const repo = await mod('db/repositorio.js');
  const total = m => repo.mensal(db, m).reduce((t, i) => t + i.valor, 0);
  assert.deepStrictEqual(repo.meses(db).map(total), [1, 100, 110, 10, 10]);
  assert.deepStrictEqual(repo.mensal(db, '2031-01').map(i => i.parcela ?? null), [3, null]);
  assert.strictEqual(repo.categorias(db).length, 2); // 'x' e 'X' são a mesma
});

test('banco recusa dado inválido, mesmo depois de exportar', async () => {
  const db = await bancoTeste();
  db.exportar();
  const inserir = (campos, valores) => () =>
    db.run(`INSERT INTO lancamento(conta_id,categoria_id,descricao,inicio,${campos}) VALUES(${valores})`);
  assert.throws(inserir('valor', "1,1,'a','2030-11',-5"));
  assert.throws(inserir('valor', "99,1,'a','2030-11',5"));
  assert.throws(inserir('valor,parc_ini,parc_total', "1,1,'a','2030-11',5,4,3"));
});

test('andamento das parcelas', async () => {
  const { parcelamento } = await mod('dominio/calculos.js');
  const p = parcelamento({ valor: 100, inicio: '2031-01', parc_ini: 3, parc_total: 6 }, '2031-02');
  assert.deepStrictEqual([p.pagas, p.restantes, p.saldo], [3, 3, 300]);
});

test('atualizar o esquema preserva os dados e permite encerrar um fixo', async () => {
  const SQL = await require(path.join(raiz, 'public', 'vendor', 'sql-wasm.js'))({ locateFile: f => path.join(raiz, 'public', 'vendor', f) });
  const { MIGRACOES } = await mod('db/schema.js');
  const { criarBanco } = await mod('db/nucleo.js');
  const antigo = new SQL.Database();
  antigo.exec(MIGRACOES[0]);
  antigo.exec(`PRAGMA user_version = 1;
    INSERT INTO config VALUES('mes_inicial','2031-01'),('mes_final','2031-03');
    INSERT INTO conta(id,nome,tipo) VALUES(1,'C','cartao');
    INSERT INTO categoria VALUES(1,'x');
    INSERT INTO lancamento(conta_id,categoria_id,descricao,valor,inicio,recorrente) VALUES(1,1,'fixo',10,'2031-01',1);`);
  const db = criarBanco(SQL, antigo.export());
  assert.strictEqual(db.migrar(), true);
  db.run("UPDATE lancamento SET fim='2031-02'");
  assert.deepStrictEqual(db.query('SELECT mes FROM v_mensal').map(r => r.mes), ['2031-01', '2031-02']);
});

test('simulador de compra e parcelamento encerrado', async () => {
  const { simularCompra, parcelamento } = await mod('dominio/calculos.js');
  const sobras = [{ mes: '2031-01', sobra: 100 }, { mes: '2031-02', sobra: 30 }];
  const r = simularCompra(sobras, 150, 3, '2031-01');
  assert.deepStrictEqual([r.valor, r.pior.mes, r.negativos, r.foraDoPeriodo], [50, '2031-02', 1, 1]);
  const p = parcelamento({ valor: 100, inicio: '2031-01', parc_ini: 1, parc_total: 6, fim: '2031-02' }, '2031-01');
  assert.strictEqual(p.restantes, 2);
});

test('caixa previsto ignora o salário já recebido e as contas pagas', async () => {
  const { previsaoCaixa } = await mod('dominio/calculos.js');
  const proventos = [{ id: 1, valor: 1000, recorrente: 1 }, { id: 2, valor: 200, recorrente: 0 }];
  const itens = [{ conta_id: 9, conta_tipo: 'folha', valor: 300 }, { conta_id: 1, conta_tipo: 'cartao', valor: 50 },
    { conta_id: 2, conta_tipo: 'outro', valor: 70 }];
  const base = { saldo: 100, proventos, itens };
  assert.strictEqual(previsaoCaixa({ ...base, recebidos: new Set([1]), pagas: new Set([1]) }).previsto, 230);
  assert.strictEqual(previsaoCaixa({ ...base, recebidos: new Set(), pagas: new Set() }).previsto, 880);
});

test('marcar e desmarcar pago devolve o saldo', async () => {
  const db = await bancoTeste();
  const repo = await mod('db/repositorio.js');
  repo.informarSaldo(db, 1000, '2030-11-01');
  repo.alternarPago(db, 1, '2030-11', 300);
  assert.strictEqual(repo.saldo(db).valor, 700);
  repo.alternarPago(db, 1, '2030-11', 999);
  assert.strictEqual(repo.saldo(db).valor, 1000);
});

test('CSV: fatura do Nubank, extrato com saídas negativas e parcelas', async () => {
  const { lerCsv } = await mod('dominio/csv.js');
  const fatura = 'date,title,amount\n2031-01-02,"Loja, Centro - Parcela 2/10",36.08\n2031-01-03,Pagamento recebido,-500.00\n2031-01-04,Cafe,7.50\n';
  assert.deepStrictEqual(lerCsv(fatura), [
    { descricao: 'Loja, Centro', valor: 3608, parc_ini: 2, parc_total: 10, data: '2031-01-02' },
    { descricao: 'Cafe', valor: 750, parc_ini: null, parc_total: null, data: '2031-01-04' }]);
  const extrato = 'Data;Histórico;Valor\n01/01/2031;Mercado;-1.234,56\n02/01/2031;Salario;900,00\n03/01/2031;Onibus;-5,00\n';
  assert.deepStrictEqual(lerCsv(extrato).map(x => x.valor), [123456, 500]);
  assert.deepStrictEqual(lerCsv('a,b\n1,2'), []);
});

test('objetivo, soma no campo de valor e calendário', async () => {
  const { planoObjetivo } = await mod('dominio/calculos.js');
  const { centavos } = await mod('formato.js');
  const { gerarIcs } = await mod('dominio/ics.js');
  const p = planoObjetivo({ alvo: 1000, guardado: 100, prazo: '2031-03' }, '2031-01');
  assert.deepStrictEqual([p.falta, p.meses, p.porMes], [900, 3, 300]);
  assert.strictEqual(centavos('12+8,50'), 2050);
  assert.ok(Number.isNaN(centavos('12+x')));
  assert.match(gerarIcs([{ id: 'a', data: '2031-01-10', titulo: 'Vence X: R$ 1,00' }]), /DTSTART;VALUE=DATE:20310110[\s\S]*R\$ 1\\,00/);
});

test('pagamento por item: não conta de novo e respeita o saldo anterior', async () => {
  const db = await bancoTeste();
  const repo = await mod('db/repositorio.js');
  const { emAberto } = await mod('dominio/calculos.js');
  const [item] = repo.mensal(db, '2030-11');
  repo.informarSaldo(db, 500, '2030-11-01');
  repo.alternarItemPago(db, item.id, '2030-11', item.valor);
  assert.strictEqual(repo.saldo(db).valor, 500 - item.valor);
  repo.jaEstavaNoSaldo(db, 'item', item.id, '2030-11');
  assert.strictEqual(repo.saldo(db).valor, 500);
  assert.strictEqual(emAberto(repo.mensal(db, '2030-11'), new Set(), repo.itensPagos(db, '2030-11')).length, 0);
  repo.alternarItemPago(db, item.id, '2030-11', item.valor); // desmarcar não mexe no saldo
  assert.strictEqual(repo.saldo(db).valor, 500);
});

test('pacote de dados: corrige, marca pago sem mexer no saldo e só entra uma vez', async () => {
  const db = await bancoTeste();
  const repo = await mod('db/repositorio.js');
  const { aplicarPacote } = await mod('db/pacote.js');
  const pacote = {
    formato: 'financas-pacote', versao: 1, id: 't1',
    remover: [{ conta: 'C', descricao: 'avulso' }],
    atualizar: [{ onde: { conta: 'C', descricao: 'fixo' }, mudar: { inicio: '2030-11', conta_id: 999 } }],
    lancamentos: [{ conta: 'C', categoria: 'z', descricao: 'novo', valor: 7, inicio: '2030-11' }],
    pagas: [{ conta: 'C', mes: '2030-11' }],
    movimentos: [{ data: '2030-11-02', origem: 'C', descricao: 'novo', categoria: 'z', tipo: 'gasto', valor: -7 }],
    saldo: { valor: 500, data: '2030-11-03' },
  };
  assert.deepStrictEqual(aplicarPacote(db, pacote), { novos: 1, atualizados: 1, removidos: 1, movimentos: 1 });
  assert.strictEqual(repo.saldo(db).valor, 500);
  assert.strictEqual(repo.contasPagas(db, '2030-11').size, 1);
  assert.strictEqual(repo.movimentos(db).length, 1);
  assert.throws(() => aplicarPacote(db, pacote), /já foi importado/);
  assert.throws(() => aplicarPacote(db, { formato: 'outro' }), /não é um pacote/);
});

test('gastos do mês ignoram faturas e outros meses, com média pelos dias passados', async () => {
  const { gastosDoMes } = await mod('dominio/calculos.js');
  const m = (data, tipo, valor, categoria = 'a', descricao = 'x') => ({ data, tipo, valor, categoria, descricao });
  const movimentos = [m('2030-11-10', 'gasto', -300), m('2030-11-09', 'fatura', -999), m('2030-11-01', 'gasto', -100, 'b'), m('2030-10-31', 'gasto', -50)];
  const r = gastosDoMes(movimentos, '2030-11', '2030-11-10');
  assert.deepStrictEqual([r.total, r.dias, r.porDia, r.categorias[0], r.serie.length], [400, 10, 40, ['a', 300], 10]);
  assert.strictEqual(gastosDoMes(movimentos, '2030-10', '2030-11-10').dias, 31);
});

test('compra no cartão cai na fatura certa', async () => {
  const { mesDoPagamento } = await mod('dominio/calculos.js');
  const cartao = { tipo: 'cartao', dia_fecha: 3, dia_vence: 10 };
  assert.strictEqual(mesDoPagamento('2030-12-02', cartao), '2030-12');
  assert.strictEqual(mesDoPagamento('2030-12-04', cartao), '2031-01');
  assert.strictEqual(mesDoPagamento('2030-12-04', { tipo: 'cartao', dia_fecha: 28, dia_vence: 8 }), '2031-01');
  assert.strictEqual(mesDoPagamento('2030-12-30', { tipo: 'outro' }), '2030-12');
});

test('excluir compra paga devolve o saldo, e desfazer tira de novo', async () => {
  const db = await bancoTeste();
  const repo = await mod('db/repositorio.js');
  const [item] = repo.mensal(db, '2030-11');
  repo.informarSaldo(db, 500, '2030-11-01');
  repo.inserir(db, 'movimento', { data: '2030-11-01', origem: 'C', descricao: 'avulso', categoria_id: 1, tipo: 'gasto', valor: -1, lancamento_id: item.id });
  repo.alternarItemPago(db, item.id, '2030-11', item.valor);
  repo.atualizar(db, 'lancamento', item.id, { valor: 21 });
  repo.sincronizarCompra(db, item.id);
  assert.deepStrictEqual([repo.saldo(db).valor, repo.movimentos(db)[0].valor], [479, -21]);
  const copia = repo.removerLancamento(db, item.id);
  assert.deepStrictEqual([repo.saldo(db).valor, repo.movimentos(db).length], [500, 0]);
  repo.restaurarLancamento(db, copia);
  assert.deepStrictEqual([repo.saldo(db).valor, repo.movimentos(db).length], [479, 1]);
});

test('cobrança por vez: preço x quantidade, com ajuste em um só mês', async () => {
  const db = await bancoTeste();
  const repo = await mod('db/repositorio.js');
  const fixo = repo.mensal(db, '2031-01').find(i => i.descricao === 'fixo');
  repo.atualizar(db, 'lancamento', fixo.id, { qtd: 4 });
  repo.definirQuantidade(db, fixo.id, '2031-02', 3);
  const de = m => repo.mensal(db, m).find(i => i.id === fixo.id);
  assert.deepStrictEqual([de('2031-01').valor, de('2031-02').valor, de('2031-02').qtd, de('2031-03').valor], [40, 30, 3, 40]);
  assert.strictEqual(repo.mensal(db, '2030-11')[0].qtd, null);
});

test('agenda ordena por data a partir de hoje, soma o saldo e acha o aperto', async () => {
  const { agenda, folga } = await import('../src/lib/dominio/agenda.js');
  const contas = [{ id: 1, nome: 'Cartão', tipo: 'cartao', dia_vence: 10 }, { id: 2, nome: 'Folha', tipo: 'folha' }, { id: 3, nome: 'Pix', tipo: 'outro' }];
  const vazio = { pagas: new Set(), itensPagos: new Set(), recebidos: new Set() };
  const eventos = agenda({ hoje: '2026-12-13', saldo: 100, contas, meses: [
    { mes: '2027-01', ...vazio,
      receitas: [{ id: 1, descricao: 'Salário', valor: 1000, recorrente: 1, dia: 4 }],
      itens: [{ id: 1, conta_id: 1, conta_tipo: 'cartao', valor: 600 }, { id: 2, conta_id: 2, conta_tipo: 'folha', valor: 200 },
        { id: 3, conta_id: 3, conta_tipo: 'outro', valor: 100, descricao: 'Aluguel' }] },
  ] });
  assert.deepEqual(eventos.map(e => [e.data, e.valor, e.saldo]), [['2027-01-04', 800, 900], ['2027-01-04', -100, 800], ['2027-01-10', -600, 200]]);
  const f = folga(eventos, '2026-12-13', 100);
  // 100 precisam durar 22 dias até o salário; depois dele, 200 até 10/01
  assert.equal(f.entrada, '2027-01-04');
  assert.equal(f.agora.porDia, 4);
  assert.equal(f.depois.porDia, 7);
  assert.equal(f.seguro.porDia, 4);
});

test('aperto depois da próxima entrada limita o quanto dá para gastar hoje', async () => {
  const { folga } = await import('../src/lib/dominio/agenda.js');
  // 1000 hoje, entra pouco em 10 dias, conta grande em 30
  const eventos = [{ data: '2031-01-11', valor: 100, saldo: 1100 }, { data: '2031-01-31', valor: -800, saldo: 300 }];
  const f = folga(eventos, '2031-01-01', 1000);
  assert.deepStrictEqual([f.agora.porDia, f.depois.porDia, f.seguro.porDia], [100, 10, 10]);
});

test('dados de exemplo nascem em dia e sem repetir conta', async () => {
  const SQL = await require(path.join(raiz, 'public', 'vendor', 'sql-wasm.js'))({ locateFile: f => path.join(raiz, 'public', 'vendor', f) });
  const { criarBanco } = await mod('db/nucleo.js');
  const { semear } = await mod('db/semente.js');
  const { carregarExemplo } = await mod('db/exemplo.js');
  const { proximos } = await mod('servicos/projecao.js');
  const db = criarBanco(SQL);
  db.migrar();
  semear(db, {});
  carregarExemplo(db, '2031-03-18');
  const p = proximos(db, '2031-03-18');
  assert.strictEqual(p.eventos.filter(e => e.atrasado).length, 0);
  assert.ok(p.folga.seguro.porDia > 0);
  assert.strictEqual(new Set(p.contas.map(c => c.nome)).size, p.contas.length);
});

test('planilha: exporta tudo, importa igual e aponta a linha com erro', async () => {
  const origem = await bancoTeste();
  const repo = await mod('db/repositorio.js');
  const { criarBanco } = await mod('db/nucleo.js');
  const { paraAbas, deAbas } = await mod('db/planilha.js');
  const { escreverXlsx, lerXlsx } = await mod('dominio/xlsx.js');
  const SQL = await require(path.join(raiz, 'public', 'vendor', 'sql-wasm.js'))({ locateFile: f => path.join(raiz, 'public', 'vendor', f) });
  repo.informarSaldo(origem, 12345, '2030-11-02');
  repo.alternarItemPago(origem, repo.mensal(origem, '2030-11')[0].id, '2030-11', 1);
  repo.salvarOrcamento(origem, 'x', 5000);
  repo.salvarReserva(origem, { nome: 'Poupança', valor: 30149, data: '2030-11-02' });
  repo.inserir(origem, 'receita', { descricao: 'a & <b> "c"', valor: 9, inicio: '2030-11' });

  const abas = await lerXlsx(escreverXlsx(paraAbas(origem)));
  const novo = criarBanco(SQL);
  novo.migrar();
  deAbas(novo, abas);
  assert.deepStrictEqual(paraAbas(novo).map(a => a.linhas), paraAbas(origem).map(a => a.linhas));
  assert.deepStrictEqual(novo.query('SELECT * FROM v_mensal'), origem.query('SELECT * FROM v_mensal'));

  // linha nova sem id e mês que o Excel converteu em data (46023 = 2026-01-01)
  const lanc = abas.find(a => a.nome === 'Lançamentos').linhas;
  const linha = Object.fromEntries(lanc[0].map((n, i) => [n, i]));
  const nova = [];
  Object.entries({ conta: 'c', categoria: 'x', descricao: 'nova', valor: 12.34, inicio: 46023 }).forEach(([k, v]) => { nova[linha[k]] = v; });
  lanc.push(Array.from(nova, v => v ?? null));
  const outro = criarBanco(SQL);
  outro.migrar();
  deAbas(outro, abas);
  assert.deepStrictEqual(outro.um("SELECT valor, inicio FROM lancamento WHERE descricao='nova'"), { valor: 1234, inicio: '2026-01' });

  const vazio = criarBanco(SQL);
  vazio.migrar();
  assert.throws(() => deAbas(vazio, abas.filter(a => a.nome !== 'Entradas')), /falta a aba Entradas/);

  lanc.at(-1)[linha.conta] = 'não existe';
  const falho = criarBanco(SQL);
  falho.migrar();
  assert.throws(() => deAbas(falho, abas), /Aba Lançamentos, linha \d+: conta desconhecida/);
  assert.strictEqual(falho.query('SELECT * FROM conta').length, 0);
});

test('pacote cadastra cartão com limite e reserva; o resumo para e-mail traz os números', async () => {
  const db = await bancoTeste();
  const repo = await mod('db/repositorio.js');
  const { aplicarPacote } = await mod('db/pacote.js');
  const { resumoTexto } = await mod('relatorio.js');
  aplicarPacote(db, {
    formato: 'financas-pacote', versao: 1, id: 'caixa',
    contas: [{ nome: 'Caixa', tipo: 'cartao', limite_total: 30000, dia_fecha: 11, dia_vence: 20 }],
    lancamentos: [{ conta: 'Caixa', categoria: 'Alimentação', descricao: 'Comida', valor: 1400, inicio: '2030-11' }],
    faturas: [{ conta: 'Caixa', mes: '2030-11', valor_informado: 1400, limite_disponivel: 28600 }],
    reservas: [{ nome: 'Poupança Caixa', valor: 30149, data: '2030-11-02' }],
  });
  assert.strictEqual(repo.reservas(db)[0].valor, 30149);
  assert.strictEqual(repo.retratoLimite(db, repo.contas(db).find(c => c.nome === 'Caixa').id).limite_disponivel, 28600);
  const texto = resumoTexto(db, '2030-11');
  assert.match(texto, /Guardado/);
  assert.match(texto, /Poupança Caixa: R\$\s?301,49/);
  assert.ok(!/<[a-z]/.test(texto), 'sem HTML no texto');
});

test('pacote ignora nomes de coluna desconhecidos em vez de ir para o SQL', async () => {
  const db = await bancoTeste();
  const { aplicarPacote } = await mod('db/pacote.js');
  assert.doesNotThrow(() => aplicarPacote(db, {
    formato: 'financas-pacote', versao: 1, id: 'hostil',
    contas: [{ nome: 'X', tipo: 'outro', 'nome) VALUES(1); DROP TABLE conta; --': 1 }],
  }));
  assert.strictEqual(db.um('SELECT COUNT(*) AS n FROM conta WHERE nome=?', ['X']).n, 1);
});

test('modelo cria entrada, fixos preenchidos, limites e reserva; ignora o que está em branco e não duplica', async () => {
  const db = await bancoTeste();
  const { aplicarModelo } = await mod('servicos/modelos.js');
  const { MODELOS } = await mod('config/modelos.js');
  const repo = await mod('db/repositorio.js');
  const modelo = MODELOS.find(m => m.id === 'sozinho');
  const fixos = [{ descricao: 'Luz', categoria: 'Contas da casa', valor: 15000 }, { descricao: 'Água', categoria: 'Contas da casa', valor: 0 }];

  const criados = aplicarModelo(db, modelo, { renda: 400000, fixos });
  assert.strictEqual(criados, 2); // salário + Luz; Água estava em branco
  assert.strictEqual(repo.orcamentos(db).find(o => o.categoria === 'Mercado').limite, 60000); // 15% de 4.000,00
  assert.strictEqual(repo.objetivos(db)[0].alvo, 1200000); // 3 meses de renda

  assert.strictEqual(aplicarModelo(db, modelo, { renda: 400000, fixos }), 0, 'repetir não duplica');
});

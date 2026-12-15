// Todos os dados do banco numa planilha legível e de volta.
// Dinheiro aparece em reais; contas e categorias pelo nome.

// tipos de coluna: texto (padrão), int, reais, mes, data, conta, categoria
const col = (nome, tipo = 'texto') => ({ nome, tipo });
const id = col('id', 'int'), conta = col('conta', 'conta'), categoria = col('categoria', 'categoria');
const mes = col('mes', 'mes');

// a ordem é a de carga: cada tabela só depende das anteriores
const TABELAS = [
  { aba: 'Contas', tabela: 'conta', colunas: [id, col('nome'), col('tipo'), col('cor', 'int'), col('dia_fecha', 'int'), col('dia_vence', 'int'), col('limite_total', 'reais')] },
  { aba: 'Categorias', tabela: 'categoria', colunas: [id, col('nome')] },
  { aba: 'Faturas', tabela: 'fatura', colunas: [conta, mes, col('valor_informado', 'reais'), col('limite_disponivel', 'reais')] },
  { aba: 'Lançamentos', tabela: 'lancamento', colunas: [id, conta, categoria, col('descricao'), col('valor', 'reais'), col('inicio', 'mes'), col('fim', 'mes'),
    col('parc_ini', 'int'), col('parc_total', 'int'), col('recorrente', 'int'), col('qtd', 'int'), col('revisar'), col('ir'), col('criado_em')] },
  { aba: 'Entradas', tabela: 'receita', colunas: [id, col('descricao'), col('valor', 'reais'), col('inicio', 'mes'), col('recorrente', 'int'), col('dia', 'int')] },
  { aba: 'Movimentações', tabela: 'movimento', colunas: [id, col('data', 'data'), col('origem'), col('descricao'), categoria, col('tipo'), col('valor', 'reais'), col('lancamento_id', 'int')] },
  { aba: 'Contas pagas', tabela: 'pagamento', colunas: [conta, mes, col('valor', 'reais')] },
  { aba: 'Itens pagos', tabela: 'pagamento_item', colunas: [col('lancamento_id', 'int'), mes, col('valor', 'reais')] },
  { aba: 'Recebidos', tabela: 'recebimento', colunas: [col('receita_id', 'int'), mes, col('valor', 'reais')] },
  { aba: 'Quantidades', tabela: 'quantidade', colunas: [col('lancamento_id', 'int'), mes, col('qtd', 'int')] },
  { aba: 'Limites', tabela: 'orcamento', colunas: [categoria, col('limite', 'reais')] },
  { aba: 'Objetivos', tabela: 'objetivo', colunas: [id, col('nome'), col('alvo', 'reais'), col('guardado', 'reais'), col('prazo', 'mes')] },
  { aba: 'Reservas', tabela: 'reserva', colunas: [id, col('nome'), col('valor', 'reais'), col('data', 'data')] },
  { aba: 'Config', tabela: 'config', colunas: [col('chave'), col('valor')] },
];

// chaves de config que não são texto livre
const TIPO_CONFIG = { saldo: 'reais', saldo_data: 'data', mes_inicial: 'mes', mes_final: 'mes' };

const LEIA_ME = [
  ['Frogu: todos os seus dados'],
  ['Para carregar: abra o app, Ajustes > Importar e escolha este arquivo. Os dados atuais são substituídos.'],
  ['Valores em reais. Meses como 2027-01, datas como 2027-01-15.'],
  ['Para incluir uma linha nova, deixe a coluna id vazia. Não renomeie as abas nem os cabeçalhos.'],
  ['Este arquivo contém dados financeiros pessoais: não publique e não coloque no repositório.'],
];

export function paraAbas(db) {
  const nomes = tabela => Object.fromEntries(db.query(`SELECT id, nome FROM ${tabela}`).map(r => [r.id, r.nome]));
  const contas = nomes('conta'), categorias = nomes('categoria');

  const celula = (tipo, v) => v === null ? null
    : tipo === 'reais' ? Number(v) / 100
    : tipo === 'conta' ? contas[v]
    : tipo === 'categoria' ? categorias[v]
    : v;

  return [{ nome: 'Leia-me', linhas: LEIA_ME, larguras: [100] }, ...TABELAS.map(({ aba, tabela, colunas }) => ({
    nome: aba,
    decimais: colunas.flatMap((c, i) => c.tipo === 'reais' ? [i] : []),
    linhas: [colunas.map(c => c.nome), ...db.query(`SELECT * FROM ${tabela} ORDER BY rowid`).map(r => colunas.map(c => {
      const chave = c.nome === 'conta' || c.nome === 'categoria' ? `${c.nome}_id` : c.nome;
      return celula(tabela === 'config' && c.nome === 'valor' ? TIPO_CONFIG[r.chave] ?? 'texto' : c.tipo, r[chave]);
    }))],
  }))];
}

// o Excel transforma "2027-01" digitado em número de série de data
const deSerie = n => new Date(Date.UTC(1899, 11, 30) + n * 86400000).toISOString().slice(0, 10);

/** Enche um banco recém-migrado com o conteúdo das abas. Lança erro apontando aba e linha. */
export function deAbas(db, abas) {
  const porNome = Object.fromEntries(abas.map(a => [a.nome, a.linhas]));
  // uma aba ou coluna renomeada entraria vazia e apagaria dados sem avisar
  for (const { aba, colunas } of TABELAS) {
    if (!porNome[aba]) throw new Error(`A planilha não é do Frogu ou está incompleta: falta a aba ${aba}.`);
    const falta = colunas.find(c => !porNome[aba][0]?.includes(c.nome));
    if (falta) throw new Error(`Aba ${aba}: falta a coluna ${falta.nome}.`);
  }
  const ids = { conta: new Map(), categoria: new Map() };

  db.transacao(() => {
    for (const { aba, tabela, colunas } of TABELAS) {
      const [cabecalho, ...linhas] = porNome[aba];
      linhas.forEach((linha, n) => {
        if (linha.every(v => v === null || v === '')) return;
        try {
          const registro = {};
          const chave = linha[cabecalho.indexOf('chave')];
          for (const c of colunas) {
            let v = linha[cabecalho.indexOf(c.nome)];
            if (v === undefined || v === null || v === '') continue;
            const tipo = tabela === 'config' && c.nome === 'valor' ? TIPO_CONFIG[chave] ?? 'texto' : c.tipo;
            if (tipo === 'conta' || tipo === 'categoria') {
              const achado = ids[tipo].get(String(v).trim().toLowerCase());
              if (!achado) throw new Error(`${tipo} desconhecida: ${v}`);
              registro[`${c.nome}_id`] = achado;
              continue;
            }
            if (tipo === 'reais' || tipo === 'int') {
              v = Number(v);
              if (!Number.isFinite(v)) throw new Error(`${c.nome} não é um número`);
              v = Math.round(tipo === 'reais' ? v * 100 : v);
              if (tabela === 'config') v = String(v);
            } else if (tipo === 'mes') v = typeof v === 'number' ? deSerie(v).slice(0, 7) : String(v);
            else if (tipo === 'data') v = typeof v === 'number' ? deSerie(v) : String(v);
            else v = String(v);
            registro[c.nome] = v;
          }
          const cols = Object.keys(registro);
          db.run(`INSERT INTO ${tabela}(${cols}) VALUES(${cols.map(() => '?')})`, cols.map(c => registro[c]));
          if (tabela === 'conta' || tabela === 'categoria') {
            const novo = db.um('SELECT last_insert_rowid() AS id').id;
            ids[tabela].set(String(registro.nome).trim().toLowerCase(), novo);
          }
        } catch (e) {
          throw new Error(`Aba ${aba}, linha ${n + 2}: ${e.message}`);
        }
      });
    }
  });
}

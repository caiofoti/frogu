// Modelos de partida: o que a maioria das pessoas naquela situação paga todo mês e quanto
// da renda costuma caber em cada gasto variável. Nenhum valor é imposto: a pessoa preenche.
const CASA = [['Aluguel ou prestação', 'Moradia'], ['Condomínio', 'Moradia'], ['Luz', 'Contas da casa'], ['Água', 'Contas da casa'], ['Internet', 'Contas da casa'], ['Celular', 'Contas da casa']];

export const MODELOS = [
  {
    id: 'sozinho', nome: 'Morando sozinho', resumo: 'Casa, contas e mercado', desenho: 'modelo_sozinho',
    fixos: [...CASA, ['Plano de saúde', 'Saúde', 'saude'], ['Streaming', 'Assinaturas']],
    limites: { Mercado: 15, Alimentação: 8, Transporte: 8, Lazer: 6, Compras: 5 },
  },
  {
    id: 'familia', nome: 'Casal ou família', resumo: 'Casa, filhos e saúde', desenho: 'modelo_familia',
    fixos: [...CASA, ['Plano de saúde', 'Saúde', 'saude'], ['Escola ou creche', 'Estudos', 'educacao'], ['Seguro', 'Outros'], ['Streaming', 'Assinaturas']],
    limites: { Mercado: 20, Alimentação: 6, Transporte: 8, Lazer: 5, Compras: 5 },
  },
  {
    id: 'estudante', nome: 'Estudante', resumo: 'Mensalidade, transporte e lazer', desenho: 'modelo_estudante',
    fixos: [['Mensalidade', 'Estudos', 'educacao'], ['Aluguel ou moradia', 'Moradia'], ['Celular', 'Contas da casa'], ['Internet', 'Contas da casa'], ['Streaming', 'Assinaturas']],
    limites: { Mercado: 12, Alimentação: 10, Transporte: 10, Lazer: 8, Compras: 4 },
  },
  {
    id: 'autonomo', nome: 'Autônomo ou MEI', resumo: 'Renda variável e impostos', desenho: 'modelo_autonomo',
    fixos: [['Imposto do MEI (DAS)', 'Impostos'], ['Contador', 'Outros'], ['Previdência', 'Impostos', 'previdencia'], ...CASA.slice(2), ['Plano de saúde', 'Saúde', 'saude']],
    limites: { Mercado: 14, Alimentação: 8, Transporte: 8, Lazer: 5, Compras: 4 },
    nota: 'Com renda que varia, informe uma média dos últimos meses.',
  },
  {
    id: 'senior', nome: 'Aposentado', resumo: 'Saúde, casa e remédios', desenho: 'modelo_aposentado',
    fixos: [...CASA.slice(0, 5), ['Plano de saúde', 'Saúde', 'saude'], ['Medicamentos', 'Saúde'], ['Telefone', 'Contas da casa']],
    limites: { Mercado: 18, Alimentação: 6, Transporte: 5, Lazer: 5, Compras: 4 },
  },
  {
    id: 'vazio', nome: 'Do zero', resumo: 'Só as categorias básicas', desenho: 'modelo_zero',
    fixos: [], limites: {},
  },
];

/** Regra 50/30/20 como referência: necessidades, desejos e o que fica guardado. */
export const REFERENCIA = { necessidades: .5, desejos: .3, guardar: .2 };
export const NECESSIDADES = ['Moradia', 'Contas da casa', 'Mercado', 'Transporte', 'Saúde', 'Estudos', 'Família', 'Impostos', 'Benefícios', 'Empréstimo'];

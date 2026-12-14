// Constantes técnicas. Dados do usuário ficam no banco, nunca aqui.
export const ARMAZENAMENTO = { nome: 'financas', loja: 'arquivo', chave: 'db-v2' };
export const DADOS_INICIAIS = 'dados/inicial.json';
export const HORIZONTE_PADRAO = 12;
export const JANELA = { largura: 520, altura: 780 };
export const CORES_SERIE = 4; // cores validadas em css/tokens.css; além disso usa cinza
export const TIPOS_CONTA = { cartao: 'Cartão', outro: 'Outra', folha: 'Folha de pagamento' };
// cores de cada paleta em css/tokens.css
export const PALETAS = [
  { id: 'brejo', nome: 'Brejo', amostra: ['#3d1c5c', '#c8f24a', '#efe7d6'] },
  { id: 'lagoa', nome: 'Lagoa', amostra: ['#0b4f5c', '#ffb199', '#e4eff0'] },
  { id: 'vitoria', nome: 'Vitória-régia', amostra: ['#24502a', '#ff9ec4', '#eef1e4'] },
  { id: 'tarde', nome: 'Tarde no campo', amostra: ['#2f5d86', '#ffd27a', '#e9f1f7'] },
  { id: 'papel', nome: 'Papel', amostra: ['#1d1d22', '#ff7a45', '#f1f0ed'] },
];

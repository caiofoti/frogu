// Categorias sugeridas, o desenho de cada uma (icons/objetos) e a comemoração ao pagar.
export const CATEGORIAS = [
  ['Moradia', 'cat_moradia'], ['Contas da casa', 'cat_contas'], ['Alimentação', 'ramen'], ['Mercado', 'feira'], ['Transporte', 'onibus'], ['Viagem', 'mala', 'ferias'],
  ['Compras', 'sacola'], ['Assinaturas', 'calendario'], ['Saúde', 'cat_saude', 'diva'], ['Estudos', 'livros'], ['Família', 'cat_familia'], ['Doações', 'cat_doacoes'],
  ['Lazer', 'controle'], ['Eletrônicos', 'gabinete', 'montando'], ['Impostos', 'cat_impostos'], ['Benefícios', 'envelope'],
  ['Empréstimo', 'saco', 'corrente'], ['Taxas', 'etiqueta'], ['Pets', 'cat_pets'], ['Outros', 'carteira'],
].map(([nome, desenho, festa]) => ({ nome, desenho, festa }));

// nomes alternativos que aparecem em importações
const APELIDOS = { pc: 'eletronicos', ferias: 'viagem', folha: 'trabalho' };
const DESENHOS_EXTRAS = { trabalho: 'maleta', 'fatura anterior': 'cartao', tabacaria: 'cachimbo' };

const chave = s => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const achar = nome => {
  const c = APELIDOS[chave(nome)] ?? chave(nome);
  return { c, item: CATEGORIAS.find(x => chave(x.nome) === c) };
};

export const desenhoDe = nome => { const { c, item } = achar(nome); return item?.desenho ?? DESENHOS_EXTRAS[c] ?? 'carteira'; };
export const festaDe = nome => achar(nome).item?.festa ?? 'pulando';
/** Entradas com este nome comemoram com presente. */
export const E_DECIMO = /13|d[ée]cimo/i;

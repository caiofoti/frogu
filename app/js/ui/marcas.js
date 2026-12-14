// Catálogo de marcas e avatares. O nome é comparado sem acentos.
import { esc } from './formato.js';
import { doCatalogo, semAcento as limpo } from '../catalogo.js';

const MARCAS = [
  [/mercado ?pago/, 'mercado-pago.jpg'],
  [/mercado ?li[vb]re/, 'mercado-livre.jpg'],
  [/nubank/, 'nubank.jpg'],
  [/banrisul/, 'banrisul.jpg'],
  [/\buber/, 'uber.jpg'],
  [/\b99/, '99.jpg'],
  [/prime ?video/, 'prime-video.jpg'],
  [/tinder/, 'tinder.jpg'],
  [/claude|anthropic/, 'claude.jpg'],
  [/airbnb/, 'airbnb.jpg'],
  [/carrefour/, 'carrefour.jpg'],
  [/\bazul/, 'azul.jpg'],
  [/decolar/, 'decolar.jpg'],
  [/itau/, 'itau.jpg'],
  [/\bpix\b/, 'pix.svg'],
];

// desenho (icons/objetos) de cada categoria; o que não estiver aqui usa a carteira
const CATEGORIAS = {
  alimentacao: 'ramen', mercado: 'feira', transporte: 'onibus', viagem: 'mala', ferias: 'mala', compras: 'sacola',
  assinaturas: 'calendario', saude: 'coracao', estudos: 'livros', impostos: 'predio', beneficios: 'envelope',
  emprestimo: 'saco', taxas: 'etiqueta', pc: 'gabinete', eletronicos: 'gabinete', folha: 'maleta', lazer: 'controle',
  tabacaria: 'cachimbo', 'fatura anterior': 'cartao',
};

/** Ícone ilustrado avulso, no mesmo formato dos avatares. */
export const objeto = nome => `<span class="avatar objeto"><img src="icons/objetos/${nome}.webp" alt=""></span>`;
export const objetoDaCategoria = categoria => objeto(CATEGORIAS[limpo(categoria)] ?? 'carteira');

const CORES = [[/nubank/, '#6f12b5'], [/banrisul/, '#04367a'], [/mercado ?pago/, '#0a6fc2'], [/\bpix\b/, '#0f766e']];

export const corMarca = nome => doCatalogo(nome)?.cor ?? CORES.find(([re]) => re.test(limpo(nome)))?.[1] ?? '#334155';

/** Logo da marca reconhecida no nome; senão, ícone da categoria (ou a inicial). */
export function avatar(nome, categoria) {
  const marca = MARCAS.find(([re]) => re.test(limpo(nome)));
  const cartao = doCatalogo(nome);
  const arquivo = marca?.[1] ?? (cartao && `${cartao.id}.jpg`);
  // sem o arquivo do logo, main.js troca pela inicial na cor da marca
  if (arquivo) return `<img class="avatar" src="icons/marcas/${arquivo}" data-inicial="${esc(String(nome).charAt(0).toUpperCase())}" data-cor="${cartao?.cor ?? ''}" alt="">`;
  if (categoria == null) return `<span class="avatar">${esc(String(nome).charAt(0).toUpperCase())}</span>`;
  return objetoDaCategoria(categoria);
}

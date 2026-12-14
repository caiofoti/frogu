// Logo da marca, desenho da categoria ou inicial.
import { MARCAS, COR_SEM_MARCA } from '../config/marcas.js';
import { desenhoDe } from '../config/categorias.js';
import { doCatalogo, semAcento, SEM_LOGO } from '../config/cartoes.js';
import { esc } from './formato.js';

const marcaDe = nome => MARCAS.find(([re]) => re.test(semAcento(nome)));
const inicial = nome => esc(String(nome).charAt(0).toUpperCase());

export const corMarca = nome => doCatalogo(nome)?.cor ?? marcaDe(nome)?.[2] ?? COR_SEM_MARCA;

export const objeto = desenho => `<span class="avatar objeto"><img src="icons/objetos/${desenho}.webp" alt=""></span>`;
export const objetoDaCategoria = categoria => objeto(desenhoDe(categoria));

export function avatar(nome, categoria) {
  const cartao = doCatalogo(nome);
  const arquivo = marcaDe(nome)?.[1] ?? (cartao && `${cartao.id}.jpg`);
  if (cartao && SEM_LOGO.has(cartao.id)) return `<span class="avatar" style="background:${cartao.cor};color:#fff">${inicial(nome)}</span>`;
  if (arquivo) return `<img class="avatar" src="icons/marcas/${arquivo}" data-inicial="${inicial(nome)}" data-cor="${cartao?.cor ?? ''}" alt="">`;
  return categoria == null ? `<span class="avatar">${inicial(nome)}</span>` : objetoDaCategoria(categoria);
}

export const avatarConta = c => c.tipo === 'folha' ? objeto('maleta') : avatar(c.nome);

/** Logo que não existe (ex.: clone do repositório) vira a inicial na cor da marca. */
export function substituirLogosAusentes() {
  document.addEventListener('error', e => {
    const img = e.target;
    if (!img.matches?.('img.avatar')) return;
    const s = Object.assign(document.createElement('span'), { className: 'avatar', textContent: img.dataset.inicial });
    if (img.dataset.cor) Object.assign(s.style, { background: img.dataset.cor, color: '#fff' });
    img.replaceWith(s);
  }, true);
}

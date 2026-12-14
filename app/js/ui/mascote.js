// Ilustrações do mascote (icons/mascote). Decorativas: o texto ao lado diz o mesmo.
export const mascote = (cena, classe = 'mascote') => `<img class="${classe}" src="icons/mascote/${cena}.webp" alt="">`;

/** Frase curta com o sapo, para tela ou lista sem conteúdo. */
export const recado = (cena, texto) => `<div class="recado">${mascote(cena)}<p>${texto}</p></div>`;

/** Sapo que pula no meio da tela e some sozinho. */
export function festejar(cena) {
  document.querySelector('.festa')?.remove();
  const img = document.body.appendChild(Object.assign(document.createElement('img'), { className: 'festa', src: `icons/mascote/${cena}.webp`, alt: '' }));
  setTimeout(() => img.remove(), 1700);
}

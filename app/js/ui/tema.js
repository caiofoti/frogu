// Paleta escolhida pelo usuário, lembrada no aparelho.
export const paletaAtual = () => localStorage.paleta || 'brejo';

export function aplicarPaleta(id = paletaAtual()) {
  localStorage.paleta = document.documentElement.dataset.paleta = id;
  // a barra do sistema acompanha o fundo
  const fundo = getComputedStyle(document.body).backgroundColor;
  for (const meta of document.querySelectorAll('meta[name=theme-color]')) meta.content = fundo;
}

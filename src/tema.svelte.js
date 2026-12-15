// Modo (claro, escuro ou o do sistema) e paleta de cores, lembrados no aparelho.
export const PALETAS = [
  ['pantano', 'Pântano'], ['oceano', 'Oceano'], ['entardecer', 'Entardecer'], ['papel', 'Papel'], ['grafite', 'Grafite'],
];
export const tema = $state({ modo: localStorage.tema ?? 'auto', paleta: localStorage.paleta ?? 'pantano' });

export function aplicarTema(modo = tema.modo, paleta = tema.paleta) {
  Object.assign(tema, { modo, paleta });
  localStorage.tema = modo;
  localStorage.paleta = paleta;
  const raiz = document.documentElement.dataset;
  if (modo === 'auto') delete raiz.tema; else raiz.tema = modo;
  if (paleta === 'pantano') delete raiz.paleta; else raiz.paleta = paleta;
}

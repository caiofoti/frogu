// Tema claro, escuro ou o do sistema, lembrado no aparelho.
export const tema = $state({ modo: localStorage.tema ?? 'auto' });

export function aplicarTema(modo = tema.modo) {
  tema.modo = modo;
  localStorage.tema = modo;
  if (modo === 'auto') delete document.documentElement.dataset.tema;
  else document.documentElement.dataset.tema = modo;
}

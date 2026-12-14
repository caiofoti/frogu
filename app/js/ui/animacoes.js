// Movimento: troca de tela suave e números que sobem. Respeita "reduzir movimento".
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function transicao(desenhar) {
  if (quieto() || !document.startViewTransition || document.visibilityState !== 'visible') return desenhar();
  document.startViewTransition(desenhar);
}

/** Conta de zero até o valor nos elementos com data-contar (em centavos). */
export function contarNumeros(raiz, formatar) {
  for (const el of raiz.querySelectorAll('[data-contar]')) {
    const fim = Number(el.dataset.contar);
    el.textContent = formatar(fim);
    if (quieto() || !fim) continue;
    const inicio = performance.now();
    const passo = agora => {
      const t = Math.min(1, (agora - inicio) / 600);
      el.textContent = formatar(Math.round(fim * (1 - (1 - t) ** 3)));
      if (t < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }
}

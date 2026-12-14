let relogio;
/** Mensagem curta; com `desfazer`, mostra o botão por alguns segundos. */
export function avisar(texto, desfazer, rotulo = 'Desfazer') {
  const el = document.querySelector('#aviso');
  el.textContent = texto;
  if (desfazer) {
    const b = el.appendChild(document.createElement('button'));
    b.textContent = rotulo;
    b.onclick = () => { el.hidden = true; desfazer(); };
  }
  el.hidden = false;
  clearTimeout(relogio);
  relogio = setTimeout(() => { el.hidden = true; }, desfazer ? 6000 : 1800);
}

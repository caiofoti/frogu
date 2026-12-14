// Gráficos em HTML/SVG: seguem o tema pelo CSS, animam sem biblioteca e têm dica ao passar o mouse.
import { brl, esc } from './formato.js';
import { cor } from './componentes.js';

/** Colunas simples (gasto por dia). itens: [{ rotulo, valor, dica }]; `meta` vira linha tracejada. */
export function colunas(itens, meta) {
  const maiorValor = Math.max(1, ...itens.map(i => i.valor));
  // uma meta muito acima de tudo achataria as colunas; nesse caso o texto basta
  const linha = meta > 0 && meta <= maiorValor * 1.5;
  const max = linha ? Math.max(maiorValor, meta) : maiorValor;
  return `<figure class="colunas"><div class="area">
    ${linha ? `<span class="meta" style="bottom:${meta / max * 100}%"></span>` : ''}
    ${itens.map((i, n) => `<span class="col ${meta && i.valor > meta ? 'acima' : ''}" style="--h:${i.valor / max};--n:${n}" data-dica="${esc(i.dica)}" tabindex="0"><i></i></span>`).join('')}
    </div><figcaption><span>${esc(itens[0]?.rotulo ?? '')}</span><span>${esc(itens.at(-1)?.rotulo ?? '')}</span></figcaption></figure>`;
}

/** Colunas empilhadas por mês, com marca do que entra. meses: [{ rotulo, mes, partes:[{nome,cor,valor}], marca }]. */
export function pilhas(meses, legenda) {
  const max = Math.max(1, ...meses.map(m => Math.max(m.marca, m.partes.reduce((t, p) => t + p.valor, 0))));
  return `<figure class="pilhas"><div class="area">${meses.map((m, n) => `<button type="button" class="mes-col" style="--n:${n}" data-acao="abrirMes" data-mes="${m.mes}"
      data-dica="${esc(`${m.titulo}: entra ${brl(m.marca)}, contas ${brl(m.partes.reduce((t, p) => t + p.valor, 0))}`)}">
      <span class="pilha"><span class="marca" style="bottom:${m.marca / max * 100}%"></span>
        ${m.partes.filter(p => p.valor).map(p => `<i style="height:${p.valor / max * 100}%;background:${cor(p.cor)}"></i>`).join('')}</span>
      <small>${esc(m.rotulo)}</small></button>`).join('')}</div>
    <figcaption>${legenda.map(l => `<span><i style="background:${cor(l.cor)}"></i>${esc(l.nome)}</span>`).join('')}<span><i class="traco"></i>Entradas</span></figcaption></figure>`;
}

/** Dica flutuante para qualquer elemento com data-dica (mouse, toque e teclado). */
export function ligarDicas() {
  const dica = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'dica', hidden: true }));
  const mostrar = e => {
    const alvo = e.target.closest?.('[data-dica]');
    if (!alvo || document.body.classList.contains('privado')) return void (dica.hidden = true);
    dica.textContent = alvo.dataset.dica;
    dica.hidden = false;
    const r = alvo.getBoundingClientRect(), d = dica.getBoundingClientRect();
    dica.style.left = `${Math.min(innerWidth - d.width - 8, Math.max(8, r.left + r.width / 2 - d.width / 2))}px`;
    dica.style.top = `${Math.max(8, r.top - d.height - 6)}px`;
  };
  addEventListener('pointerover', mostrar);
  addEventListener('focusin', mostrar);
  addEventListener('scroll', () => { dica.hidden = true; }, true);
  addEventListener('click', () => { dica.hidden = true; }, true);
}

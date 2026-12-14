// "Posso comprar?": efeito de uma compra nova sobre os meses à frente.
import { simularCompra } from '../../dominio/calculos.js';
import { nomeMes } from '../../dominio/meses.js';
import { brl, centavos } from '../../ui/formato.js';
import { secao, escolhaMes } from '../../ui/componentes.js';
import { campo } from '../../ui/janela.js';
import { mascote } from '../../ui/mascote.js';

export const simulador = meses => secao({ titulo: 'Posso comprar?', ordem: 2, extra: mascote('vitrine', 'mascote mini'),
  corpo: `<form id="simulador"><div class="par">${campo('Valor total', 'total', '', 'inputmode="decimal" placeholder="0,00"')}
    ${campo('Parcelas', 'parcelas', 1, 'type="number" min="1" max="48"')}</div>
    <fieldset><legend>1º pagamento</legend>${escolhaMes('inicio', meses, meses[1] ?? meses[0])}</fieldset></form>
    <p class="veredito" aria-live="polite"></p>` });

export function ligarSimulador(raiz, base, porDia) {
  const form = raiz.querySelector('#simulador'), saida = raiz.querySelector('.veredito');
  if (!form) return;
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('input', () => {
    const total = centavos(form.elements.total.value), n = Number(form.elements.parcelas.value);
    if (!total || !Number.isInteger(n) || n < 1) { saida.textContent = ''; return; }
    const r = simularCompra(base, total, n, form.elements.inicio.value);
    saida.className = `veredito ${r.negativos ? 'nao' : 'sim'}`;
    const dias = porDia ? Math.ceil(total / porDia) : 0;
    saida.innerHTML = `<strong>${r.negativos ? `Não cabe: ${r.negativos} mês(es) no vermelho.` : 'Cabe.'}</strong>
      ${n}x de <b>${brl(r.valor)}</b>. Pior mês: ${nomeMes(r.pior.mes)}, sobraria ${brl(r.pior.sobra)}.
      ${dias ? `Custa o mesmo que <b>${dias} ${dias === 1 ? 'dia' : 'dias'}</b> do seu limite diário.` : ''}
      ${r.foraDoPeriodo ? ` ${r.foraDoPeriodo} parcela(s) ficam fora do período.` : ''}`;
  });
}

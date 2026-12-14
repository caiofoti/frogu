// Barra única mostrando como o que entra se divide.
import { brl } from '../../ui/formato.js';
import { soma } from '../../dominio/calculos.js';

export function fluxo(mes, b, gastos, falta, acao = '') {
  const de = tipo => soma(gastos.filter(i => i.tipo === tipo));
  const partes = [
    ['Folha', b.descontos, 'folha'], ['Parcelas', de('Parcelado'), 'parcelas'], ['Fixos', de('Fixo'), 'fixos'],
    ['Avulsos', de('Avulso'), 'avulsos'], ['Sobra', Math.max(0, b.sobra), 'sobra'],
  ].filter(([, v]) => v > 0);
  const base = Math.max(1, b.bruto, b.descontos + b.gastos);
  const pct = v => Math.round(v / Math.max(1, b.bruto) * 100);
  return `<section class="cartao-tela topo" style="--ordem:0">
    <div class="par-linha"><span>${b.sobra < 0 ? 'Falta' : 'Sobra'} em ${mes}</span>${acao}</div>
    <strong class="valor ${b.sobra < 0 ? 'alerta' : ''}" data-contar="${Math.abs(b.sobra)}">${brl(Math.abs(b.sobra))}</strong>
    ${falta ? `<p class="sub">Falta pagar <b class="valor">${brl(falta.aPagar)}</b> e receber <b class="valor">${brl(falta.aReceber)}</b>.</p>` : ''}
    <div class="fluxo" role="img" aria-label="Divisão do que entra no mês">${partes.map(([nome, v, classe], n) =>
      `<i class="f-${classe}" style="flex-grow:${v / base};--n:${n}" data-dica="${nome}: ${brl(v)}" tabindex="0"></i>`).join('')}</div>
    <ul class="legenda">${partes.map(([nome, v, classe]) => `<li><i class="f-${classe}"></i>${nome}<b class="valor">${brl(v)}</b><small>${b.bruto ? `${pct(v)}%` : ''}</small></li>`).join('')}</ul>
  </section>`;
}

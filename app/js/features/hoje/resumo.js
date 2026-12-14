// O número principal: quanto dá para gastar por dia sem faltar em nenhuma data.
import { brl } from '../../ui/formato.js';
import { botao, estatisticas, barra } from '../../ui/componentes.js';
import { mascote } from '../../ui/mascote.js';
import { diaMes } from '../../dominio/meses.js';
import { diasEntre } from '../../dominio/agenda.js';
import { DIAS_SALDO_VALIDO } from '../../config/app.js';

/** O menor limite manda; a frase diz se há mais folga antes ou depois. */
function numero(folga) {
  if (!folga) return `<span>Informe quanto tem na conta para saber quanto pode gastar</span><strong>R$ —</strong>
    <p class="sub">${botao('corrigirSaldo', 'Informar saldo', { classe: 'no-topo' })}</p>`;
  const { entrada, agora, depois, seguro } = folga;
  const curto = agora.porDia <= seguro.porDia;
  const ate = curto ? entrada : seguro.ate;
  const frase = !depois ? 'Nenhuma entrada prevista depois disso.'
    : curto ? `Depois do que entra, a média sobe para <b class="valor">${brl(depois.porDia)}</b>.`
      : `Até ${diaMes(entrada)} caberiam <b class="valor">${brl(agora.porDia)}</b>, mas nesse ritmo faltaria depois.`;
  return `<span>Livre para gastar por dia${ate ? `${curto ? '' : ' sem faltar'} até ${diaMes(ate)}` : ''}</span>
    <strong class="valor" data-contar="${seguro.porDia}">${brl(seguro.porDia)}</strong><p class="sub">${frase}</p>`;
}

/** Quanto do limite de hoje já foi usado. */
function hojeGasto(folga, gastoHoje) {
  if (!folga || !gastoHoje) return '';
  const limite = folga.seguro.porDia, passou = gastoHoje > limite;
  return `<div class="hoje-gasto">${barra(limite ? gastoHoje / limite : 1, passou)}
    <small class="valor">Hoje: ${brl(gastoHoje)}${passou ? `, ${brl(gastoHoje - limite)} acima do limite` : `, restam ${brl(limite - gastoHoje)}`}</small></div>`;
}

export function resumo({ hoje, saldo, folga, eventos }, gastoHoje) {
  const entrada = eventos.find(e => e.tipo === 'entrada' && !e.atrasado);
  const velho = saldo && diasEntre(saldo.data, hoje) > DIAS_SALDO_VALIDO;
  return `<section class="cartao-tela topo" style="--ordem:1">${mascote(folga && !folga.seguro.porDia ? 'chuva' : 'acenando', 'heroi')}
    ${numero(folga)}${hojeGasto(folga, gastoHoje)}
    ${saldo ? estatisticas([
      [`Na conta em ${diaMes(saldo.data)}`, `${brl(saldo.valor)} ${botao('corrigirSaldo', velho ? 'conferir' : 'corrigir', { classe: `no-topo ${velho ? 'destaque' : ''}` })}`, saldo.valor < 0],
      entrada ? [`Entra ${diaMes(entrada.data)}`, brl(entrada.valor)] : ['Entradas', 'nenhuma'],
    ]) : ''}
  </section>`;
}

// O número principal: quanto dá para gastar por dia sem faltar em nenhuma data.
import { brl } from '../../ui/formato.js';
import { botao, estatisticas } from '../../ui/componentes.js';
import { mascote } from '../../ui/mascote.js';
import { icone } from '../../ui/icones.js';
import { diaMes } from '../../dominio/meses.js';

const atalho = (acao, nome, rotulo) => botao(acao, `<i>${icone(nome)}</i>${rotulo}`);

/** O menor limite manda; a frase diz se há mais folga antes ou depois. */
function numero(folga) {
  if (!folga) return '<span>Informe quanto tem na conta para ver quanto pode gastar</span><strong>R$ —</strong>';
  const { entrada, agora, depois, seguro } = folga;
  const curto = agora.porDia <= seguro.porDia;
  const ate = curto ? entrada : seguro.ate;
  const frase = !depois ? 'Sem nova entrada no período.'
    : curto ? `Contando o que entra depois, a média vai a <b class="valor">${brl(depois.porDia)}</b>.`
      : `Até ${diaMes(entrada)} caberiam <b class="valor">${brl(agora.porDia)}</b>, mas nesse ritmo faltaria mais à frente.`;
  return `<span>Pode gastar por dia${ate ? `${curto ? '' : ' sem faltar'} até ${diaMes(ate)}` : ''}</span>
    <strong class="valor" data-contar="${seguro.porDia}">${brl(seguro.porDia)}</strong><p class="sub">${frase}</p>`;
}

export function resumo({ hoje, saldo, folga, eventos }) {
  const entrada = eventos.find(e => e.tipo === 'entrada' && !e.atrasado);
  return `<section class="cartao-tela topo" style="--ordem:1">${mascote(folga && !folga.seguro.porDia ? 'chuva' : 'acenando', 'heroi')}
    ${numero(folga)}
    ${saldo ? estatisticas([
      [`Na conta em ${diaMes(saldo.data)}`, brl(saldo.valor), saldo.valor < 0],
      entrada ? [`Entra ${diaMes(entrada.data)}`, brl(entrada.valor)] : ['Entradas', 'nenhuma'],
    ]) : ''}
    <div class="atalhos">${atalho('novo', 'mais', 'Gasto')}${atalho('novaEntrada', 'salario', 'Entrada')}${atalho('corrigirSaldo', 'saldo', 'Saldo')}</div>
  </section>`;
}

// Quando cada parcelamento acaba e quanto isso libera por mês.
import * as repo from '../../db/repositorio.js';
import { parcelasAbertas, soma } from '../../dominio/calculos.js';
import { nomeMes, deIndice, mesDeHoje } from '../../dominio/meses.js';
import { brl, num, esc } from '../../ui/formato.js';
import { secao, linha, lista, barra, estatisticas } from '../../ui/componentes.js';
import { avatar } from '../../ui/avatar.js';
import { recado } from '../../ui/mascote.js';

export function parcelas(db) {
  const mes = mesDeHoje();
  const abertas = parcelasAbertas(repo.lancamentos(db), mes);
  if (!abertas.length) return secao({ titulo: 'Parcelas', ordem: 3, cresce: true, corpo: recado('pulando', 'Nenhum parcelamento em aberto.') });
  const falta = abertas.reduce((t, l) => t + l.saldo, 0);
  const grupos = Object.entries(Object.groupBy(abertas, l => deIndice(l.fim))).map(([fim, itens]) =>
    `<h3 class="dia"><span>Acaba em ${nomeMes(fim)}</span><small class="valor">libera ${brl(soma(itens))}/mês</small></h3>${lista(itens.map(l =>
      linha({ antes: avatar(l.descricao, l.categoria ?? 'Outros'), titulo: esc(l.descricao),
        detalhe: `${l.conta_tipo === 'folha' ? 'em folha · ' : ''}${l.pagas}/${l.parc_total} pagas · ${num(l.valor)}/mês${barra(l.pagas / l.parc_total)}`,
        depois: `<b>${num(l.saldo)}</b>`, acao: 'editar', dados: { id: l.id } })))}`).join('');
  return secao({ titulo: 'Parcelas', ordem: 3, cresce: true,
    corpo: estatisticas([['Falta pagar', brl(falta)], ['Por mês hoje', brl(soma(abertas))], ['Última em', nomeMes(deIndice(abertas.at(-1).fim))]]) + grupos });
}

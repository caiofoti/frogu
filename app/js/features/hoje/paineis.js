// Ao lado da linha do tempo: o que pede atenção, a curva do saldo e os cartões.
import * as repo from '../../db/repositorio.js';
import { soma, resumoGastos } from '../../dominio/calculos.js';
import { diasEntre } from '../../dominio/agenda.js';
import { diaMes, nomeMes } from '../../dominio/meses.js';
import { brl, esc } from '../../ui/formato.js';
import { avatar, corMarca, objeto } from '../../ui/avatar.js';
import { secao, linhaAbrir, lista, linha } from '../../ui/componentes.js';
import { curva } from '../../ui/graficos.js';

/** Só o que muda uma decisão; sem nada disso, o bloco some. */
export function atencao(db, { eventos, contas, folga, hoje }) {
  const avisos = [];
  const atrasados = eventos.filter(e => e.atrasado && e.tipo !== 'entrada');
  if (atrasados.length) avisos.push(linha({ antes: objeto('sino'), titulo: `${atrasados.length} em atraso`, detalhe: brl(-soma(atrasados)) }));
  const vermelho = eventos.find(e => e.saldo < 0);
  if (vermelho) avisos.push(linha({ antes: objeto('sino'), titulo: `Falta dinheiro em ${diaMes(vermelho.data)}`, detalhe: `saldo previsto ${brl(vermelho.saldo)}` }));

  const movimentos = repo.movimentos(db);
  if (movimentos.length && folga) {
    const real = resumoGastos(movimentos);
    if (real.porDia > folga.seguro.porDia) avisos.push(linhaAbrir('irGastos', 0, objeto('feira'),
      `No seu ritmo (${brl(real.porDia)} por dia) não fecha`));
  }
  for (const c of contas) {
    const r = c.tipo === 'cartao' && repo.retratoLimite(db, c.id);
    if (r && r.limite_disponivel <= 0) avisos.push(linha({ antes: avatar(c.nome), titulo: `${esc(c.nome)} sem limite`, detalhe: 'evite novas compras nele' }));
  }
  const pend = repo.pendencias(db);
  if (pend.length) avisos.push(linhaAbrir('verPendencias', 0, objeto('carteira'), `${pend.length} ${pend.length === 1 ? 'item' : 'itens'} a confirmar`));
  return avisos.length ? secao({ titulo: 'Atenção', corpo: lista(avisos), ordem: 2 }) : '';
}

export function saldoPrevisto({ eventos, saldo, hoje }) {
  if (!saldo || !eventos.length) return '';
  const porDia = new Map([[hoje, { y: saldo.valor, nomes: ['hoje'] }]]);
  for (const e of eventos) {
    const d = e.atrasado ? hoje : e.data;
    const atual = porDia.get(d) ?? { nomes: [] };
    porDia.set(d, { y: e.saldo, nomes: [...atual.nomes, e.nome] });
  }
  const pontos = [...porDia].map(([d, p]) => ({ x: diasEntre(hoje, d), y: p.y, dica: `${diaMes(d)}: ${brl(p.y)}` }));
  const ultimo = [...porDia.keys()].at(-1);
  return secao({ titulo: 'Saldo previsto', extra: `<small class="valor">${brl(pontos.at(-1).y)} em ${diaMes(ultimo)}</small>`,
    corpo: curva(pontos, ['hoje', diaMes(ultimo)]) + '<p class="nota">Só o que já está lançado. Compra nova no cartão entra na fatura seguinte.</p>', ordem: 4 });
}

export function cartoes(db, { contas, hoje }) {
  const todos = repo.mensalTodos(db), atual = hoje.slice(0, 7);
  const blocos = contas.filter(c => c.tipo === 'cartao').map(c => {
    const doCartao = todos.filter(i => i.conta_id === c.id);
    const ref = doCartao.map(i => i.mes).filter(m => m >= atual && !repo.contasPagas(db, m).has(c.id)).sort()[0] ?? atual;
    const r = repo.retratoLimite(db, c.id);
    const uso = r && c.limite_total ? 1 - r.limite_disponivel / c.limite_total : null;
    return `<button class="plastico" style="--marca:${corMarca(c.nome)}" data-acao="verFatura" data-id="${c.id}" data-mes="${ref}">
      <span class="quem">${avatar(c.nome)}${esc(c.nome)}</span>
      <span class="rotulo">${c.dia_vence ? `Vence ${String(c.dia_vence).padStart(2, '0')}/${ref.slice(5)}` : `Fatura de ${nomeMes(ref)}`}</span>
      <b class="valor">${brl(soma(doCartao.filter(i => i.mes === ref)))}</b>
      ${doCartao.some(i => i.mes === ref) ? '' : '<span class="rotulo">Nada lançado ainda</span>'}
      ${uso == null ? '' : `<span class="trilho"><span style="width:${Math.min(1, Math.max(0, uso)) * 100}%"></span></span>
        <span class="rotulo valor">${r.limite_disponivel <= 0 ? 'Sem limite' : `${brl(r.limite_disponivel)} livres`}</span>`}
    </button>`;
  });
  return blocos.length ? secao({ titulo: 'Cartões', corpo: `<div class="plasticos">${blocos.join('')}</div>`, ordem: 5 }) : '';
}

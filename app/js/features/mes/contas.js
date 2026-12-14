// Uma gaveta por conta, com os lançamentos do mês.
import * as repo from '../../db/repositorio.js';
import { soma, semFolha } from '../../dominio/calculos.js';
import { brl, num, esc } from '../../ui/formato.js';
import { avatar } from '../../ui/avatar.js';
import { linha, lista } from '../../ui/componentes.js';
import { recado } from '../../ui/mascote.js';

const detalhe = i => [i.categoria, i.parcela ? `${i.parcela}/${i.parc_total}` : i.qtd != null ? `${i.qtd} × ${num(i.unitario)}` : i.tipo === 'Fixo' ? 'fixo' : '']
  .filter(Boolean).map(esc).join(' · ');

export const linhaItem = i => `<div data-texto="${esc(`${i.descricao} ${i.categoria}`.toLowerCase())}">${linha({
  antes: avatar(i.descricao, i.categoria), titulo: esc(i.descricao), detalhe: detalhe(i), depois: `<b>${num(i.valor)}</b>`,
  acao: 'editar', dados: { id: i.id } })}</div>`;

export function contas(db, mes, itens, aberta) {
  const gastos = semFolha(itens), pagas = repo.contasPagas(db, mes), pagos = repo.itensPagos(db, mes);
  const quitada = c => c.tipo === 'cartao' ? pagas.has(c.id) : c.itens.every(i => pagos.has(i.id));
  // o que ainda falta pagar vem primeiro
  const comGasto = repo.contas(db).map(c => ({ ...c, itens: gastos.filter(i => i.conta_id === c.id) }))
    .filter(c => c.itens.length).map(c => ({ ...c, paga: quitada(c), soma: soma(c.itens) }))
    .sort((a, b) => a.paga - b.paga || b.soma - a.soma);
  if (!comGasto.length) return recado('vazio', 'Nenhuma conta neste mês.');
  const maior = Math.max(...comGasto.map(c => c.soma));
  return comGasto.map((c, n) => {
    const abrir = aberta ? aberta === c.id : n === 0;
    return `<details class="gaveta ${c.paga ? 'quitada' : ''}" data-conta="${c.id}" ${abrir ? 'open' : ''}>
      <summary data-acao="lembrarConta" data-id="${c.id}" data-aberta="${abrir}">${avatar(c.nome)}<span class="texto"><span class="nome">${esc(c.nome)}</span>
        <small>${[c.dia_vence && `dia ${c.dia_vence}`, `${c.itens.length} ${c.itens.length === 1 ? 'item' : 'itens'}`, c.paga && 'paga'].filter(Boolean).join(' · ')}</small>
        <span class="trilho"><span style="width:${c.soma / maior * 100}%"></span></span></span><b class="valor">${brl(c.soma)}</b></summary>
      ${lista(c.itens.map(linhaItem))}</details>`;
  }).join('') + '<p class="nota" id="semResultado" hidden>Nada encontrado.</p>';
}

/** Esconde o que não bate com a busca, sem redesenhar (mantém o foco no campo). */
export function filtrar(raiz, termo) {
  const t = termo.trim().toLowerCase();
  let achou = false;
  for (const gaveta of raiz.querySelectorAll('.gaveta')) {
    let visiveis = 0;
    for (const item of gaveta.querySelectorAll('[data-texto]')) {
      item.hidden = !item.dataset.texto.includes(t);
      if (!item.hidden) visiveis++;
    }
    gaveta.hidden = !visiveis;
    if (t) gaveta.open = visiveis > 0;
    achou ||= visiveis > 0;
  }
  const aviso = raiz.querySelector('#semResultado');
  if (aviso) aviso.hidden = achou;
}

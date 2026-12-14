// Janela com as compras de um cartão, fatura por fatura.
import * as repo from '../db/repositorio.js';
import { soma } from '../dominio/calculos.js';
import { nomeMes } from '../dominio/meses.js';
import { brl, num, esc } from './formato.js';
import { avatar } from './marcas.js';
import { recado } from './mascote.js';
import { abrirCaixa } from './editor.js';

const FATURAS = 3;

/** A data da compra vem do extrato: mesma descrição e valor, cada movimentação usada uma vez. */
function datas(db, conta) {
  const livres = repo.movimentos(db).filter(m => m.origem.includes(conta.nome) && m.origem.startsWith('Cartão'));
  return item => {
    const i = livres.findIndex(m => m.descricao === item.descricao && -m.valor === item.valor);
    return i < 0 ? '' : livres.splice(i, 1)[0].data;
  };
}

export function abrirFatura(db, contaId, mesInicial) {
  const conta = repo.registro(db, 'conta', contaId);
  const dataDe = datas(db, conta);
  const blocos = repo.meses(db).filter(m => m >= mesInicial).slice(0, FATURAS).map((mes, n) => {
    const itens = repo.mensal(db, mes).filter(i => i.conta_id === contaId).map(i => ({ ...i, data: dataDe(i) }))
      .sort((a, b) => Number(!!b.parcela) - Number(!!a.parcela) || a.data.localeCompare(b.data));
    if (!itens.length && n) return '';
    const paga = repo.contasPagas(db, mes).has(contaId);
    const detalhe = i => [i.data && `${i.data.slice(8)}/${i.data.slice(5, 7)}`, i.parcela ? `parcela ${i.parcela}/${i.parc_total}` : i.tipo === 'Fixo' ? 'fixo' : i.categoria]
      .filter(Boolean).map(esc).join(' · ');
    return `<details ${n ? '' : 'open'}><summary><span>${nomeMes(mes)}${conta.dia_vence ? `, dia ${conta.dia_vence}` : ''}${paga ? ' · paga' : ''}</span><b>${brl(soma(itens))}</b></summary>
      <div class="lista">${itens.map(i => `<div class="linha clicavel" role="button" tabindex="0" data-acao="editar" data-id="${i.id}">
        <div class="texto"><span class="nome">${esc(i.descricao)}</span><small>${detalhe(i)}</small></div><b>${num(i.valor)}</b></div>`).join('')
        || recado('vazio', 'Nenhuma compra lançada.')}</div></details>`;
  }).join('');
  abrirCaixa(`${avatar(conta.nome)} ${esc(conta.nome)}`, `<div class="faturas">${blocos}</div>
    <div class="fixo"><button data-acao="editarCartao" data-id="${contaId}">Limite, fechamento e vencimento</button></div>`);
}

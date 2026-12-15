<script>
  // As compras de um cartão, fatura por fatura.
  import * as repo from '../lib/db/repositorio.js';
  import { banco } from '../lib/db/banco.js';
  import { soma } from '../lib/dominio/calculos.js';
  import { nomeMes } from '../lib/dominio/meses.js';
  import { brl, num } from '../lib/formato.js';
  import { lerBanco } from '../estado.svelte.js';
  import { editarGasto, conta as abrirConta } from './abrir.js';
  import Avatar from '../componentes/Avatar.svelte';
  import Vazio from '../componentes/Vazio.svelte';

  let { id, mes } = $props();
  const FATURAS = 3;
  const db = $derived(lerBanco());
  const c = $derived(repo.registro(db, 'conta', id));

  /** A data da compra vem do extrato: mesma descrição e valor, cada movimentação usada uma vez. */
  function blocos() {
    const livres = repo.movimentos(db).filter(m => m.origem.startsWith('Cartão') && m.origem.includes(c.nome));
    const dataDe = i => { const k = livres.findIndex(m => m.descricao === i.descricao && -m.valor === i.valor); return k < 0 ? '' : livres.splice(k, 1)[0].data; };
    return repo.meses(db).filter(m => m >= mes).slice(0, FATURAS).map((m, n) => {
      const itens = repo.mensal(db, m).filter(i => i.conta_id === id).map(i => ({ ...i, data: dataDe(i) }))
        .sort((a, b) => Number(!!b.parcela) - Number(!!a.parcela) || a.data.localeCompare(b.data));
      const informado = repo.fatura(db, id, m)?.valor_informado;
      return { mes: m, n, itens, paga: repo.contasPagas(db, m).has(id), falta: informado ? informado - soma(itens) : 0, informado };
    }).filter(b => b.itens.length || !b.n);
  }
  const lista = $derived(blocos());
</script>

<div class="quem"><Avatar nome={c.nome} /><b>{c.nome}</b></div>
{#each lista as b}
  <details open={!b.n}>
    <summary><span>{nomeMes(b.mes)}{c.dia_vence ? `, dia ${c.dia_vence}` : ''}{b.paga ? ' · paga' : ''}</span><b class="valor">{brl(soma(b.itens))}</b></summary>
    {#if b.falta > 0}<p class="nota">O banco informa <b>{brl(b.informado)}</b>: faltam <b>{brl(b.falta)}</b> em compras não lançadas.</p>{/if}
    <div class="lista">
      {#each b.itens as i}
        <button class="linha" onclick={() => editarGasto(i.id)}>
          <span class="texto"><span class="nome">{i.descricao}</span>
            <small>{[i.data && `${i.data.slice(8)}/${i.data.slice(5, 7)}`, i.parcela ? `parcela ${i.parcela}/${i.parc_total}` : i.tipo === 'Fixo' ? 'fixo' : i.categoria].filter(Boolean).join(' · ')}</small></span>
          <b>{num(i.valor)}</b>
        </button>
      {:else}<Vazio texto="Nenhuma compra lançada." />{/each}
    </div>
  </details>
{/each}
<button class="botao largo" onclick={() => abrirConta(id)}>Limite, fechamento e vencimento</button>

<style>
  .quem { display: flex; align-items: center; gap: .7rem; font-size: 1.1rem; }
  summary { display: flex; justify-content: space-between; cursor: pointer; font-weight: 700; padding: .5rem 0; }
  details + details { border-top: 1.5px dashed var(--borda); }
</style>

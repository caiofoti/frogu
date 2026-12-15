<script>
  // Quanto do que entra já tem destino, mês a mês. `meses`: [{ mes, rotulo, titulo, entra, contas }].
  import { brl } from '../lib/formato.js';
  let { meses, aoEscolher } = $props();
  const max = $derived(Math.max(1, ...meses.map(m => Math.max(m.entra, m.contas))));
</script>

<figure>
  <div class="area">
    {#each meses as m, n}
      <button class="mes-col" style="--n:{n}" title="{m.titulo}: entra {brl(m.entra)}, contas {brl(m.contas)}" onclick={() => aoEscolher?.(m.mes)}>
        <span class="pilha">
          <span class="marca" style="bottom:{m.entra / max * 100}%"></span>
          <i class:estoura={m.contas > m.entra} style="height:{m.contas / max * 100}%"></i>
        </span>
        <small>{m.rotulo}</small>
      </button>
    {/each}
  </div>
  <figcaption><span><i class="q"></i>Contas já assumidas</span><span><i class="traco"></i>Entradas</span></figcaption>
</figure>

<style>
  figure { margin: 0; }
  .area { display: flex; align-items: flex-end; gap: 6px; height: 170px; }
  .mes-col { flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: .3rem; background: none; border: 0; padding: 0; min-width: 0; }
  .pilha { position: relative; width: 100%; flex: 1; display: flex; align-items: flex-end; }
  .pilha i { width: 100%; background: var(--acento); border-radius: 6px 6px 0 0; transform-origin: bottom; animation: sobe-col .7s var(--curva) both; animation-delay: calc(var(--n) * 50ms); transition: filter .2s; }
  .pilha i.estoura { background: var(--perigo); }
  .mes-col:hover .pilha i { filter: brightness(1.25); }
  .marca { position: absolute; left: -2px; right: -2px; border-top: 2.5px solid var(--lanterna); z-index: 1; }
  small { color: var(--tinta2); font-weight: 700; text-transform: uppercase; font-size: .65rem; }
  figcaption { display: flex; gap: 1rem; font-size: .75rem; color: var(--tinta2); margin-top: .6rem; }
  figcaption span { display: flex; align-items: center; gap: .35rem; }
  .q { width: 10px; height: 10px; border-radius: 3px; background: var(--acento); }
  .traco { width: 14px; border-top: 2.5px solid var(--lanterna); }
  @keyframes sobe-col { from { transform: scaleY(0); } }
</style>

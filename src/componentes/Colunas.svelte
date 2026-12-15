<script>
  // Colunas simples (gasto por dia). `meta` vira uma linha tracejada.
  let { itens, meta = 0 } = $props();
  const maiorValor = $derived(Math.max(1, ...itens.map(i => i.valor)));
  // uma meta muito acima de tudo achataria as colunas; nesse caso o texto basta
  const linha = $derived(meta > 0 && meta <= maiorValor * 1.5);
  const max = $derived(linha ? Math.max(maiorValor, meta) : maiorValor);
</script>

<figure>
  <div class="area">
    {#if linha}<span class="meta" style="bottom:{meta / max * 100}%"></span>{/if}
    {#each itens as i, n}
      <span class="col" class:acima={meta && i.valor > meta} style="--h:{i.valor / max};--n:{n}" title={i.dica}><i></i></span>
    {/each}
  </div>
  <figcaption><span>{itens[0]?.rotulo ?? ''}</span><span>{itens.at(-1)?.rotulo ?? ''}</span></figcaption>
</figure>

<style>
  figure { margin: 0; }
  .area { position: relative; display: flex; align-items: flex-end; gap: 3px; height: 110px; border-bottom: 1.5px solid #fff4; }
  .col { flex: 1; height: 100%; display: flex; align-items: flex-end; }
  i { display: block; width: 100%; height: calc(var(--h) * 100%); min-height: 2px; background: #f3ffe0; border-radius: 4px 4px 0 0; transform-origin: bottom; animation: cresce .7s var(--curva) both; animation-delay: calc(var(--n) * 18ms); opacity: .85; }
  .col:hover i, .col:focus-visible i { opacity: 1; background: var(--lanterna); }
  .acima i { background: var(--lanterna); }
  .meta { position: absolute; left: 0; right: 0; border-top: 2px dashed var(--lanterna); pointer-events: none; }
  figcaption { display: flex; justify-content: space-between; font-size: .72rem; opacity: .8; margin-top: .3rem; }
  @keyframes cresce { from { transform: scaleY(0); } }
</style>

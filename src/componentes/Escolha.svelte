<script>
  // Opções sempre visíveis, em vez de lista suspensa. `opcoes`: [[valor, texto], ...].
  let { opcoes, valor = $bindable(), forma = 'chips', rotulo = '' } = $props();
</script>

<fieldset class={forma}>
  {#if rotulo}<legend class="rotulo">{rotulo}</legend>{/if}
  <div role="radiogroup">
    {#each opcoes as [v, texto]}
      <label><input type="radio" bind:group={valor} value={v} /><span>{texto}</span></label>
    {/each}
  </div>
</fieldset>

<style>
  fieldset { border: 0; padding: 0; margin: 0; display: grid; gap: .4rem; min-width: 0; }
  div { display: flex; gap: .4rem; overflow-x: auto; padding: 2px; scrollbar-width: none; }
  .segmentos div { background: var(--fundo); border-radius: 14px; padding: 4px; gap: 4px; }
  .segmentos label { flex: 1; }
  label { flex: none; }
  input { position: absolute; opacity: 0; pointer-events: none; }
  span { display: block; padding: .5rem .9rem; border: 1.5px solid var(--borda); border-radius: 999px; font-weight: 700; font-size: .88rem; cursor: pointer; text-align: center; white-space: nowrap; transition: all .15s var(--curva); }
  .segmentos span { border-color: transparent; border-radius: 11px; }
  span:hover { border-color: var(--acento); }
  input:checked + span { background: var(--acento); color: var(--sobre-acento); border-color: transparent; }
  input:focus-visible + span { outline: 3px solid var(--lanterna); }
</style>

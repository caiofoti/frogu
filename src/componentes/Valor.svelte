<script>
  // O campo de dinheiro: grande, com R$ na frente.
  let { valor = $bindable(''), rotulo = 'Valor', autofocus = false } = $props();
</script>

<label class="valorzao">
  <span class="rotulo">{rotulo}</span>
  <!-- svelte-ignore a11y_autofocus -->
  <div>R$<input bind:value={valor} inputmode="decimal" autocomplete="off" placeholder="0,00" {autofocus} /></div>
</label>

<style>
  .valorzao { display: grid; gap: .2rem; }
  div { display: flex; align-items: baseline; gap: .5rem; font-size: 2.2rem; font-weight: 800; border-bottom: 2px solid var(--borda); padding-bottom: .2rem; color: var(--tinta2); }
  div:focus-within { border-color: var(--acento); color: var(--tinta); }
  input { font: inherit; color: var(--tinta); background: none; border: 0; width: 100%; outline: none; font-variant-numeric: tabular-nums; }
</style>

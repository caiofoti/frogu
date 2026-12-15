<script>
  // Estado vazio: uma cena (`cena` = nome em icons/ilustracoes) ou o sapo.
  import Sapo from './Sapo.svelte';
  let { cena = null, acao = 'dormindo', texto } = $props();
</script>

<div class="vazio">
  {#if cena}<img src="/icons/ilustracoes/vazio_{cena}.webp" alt="" />{:else}<Sapo {acao} tamanho={110} />{/if}
  <p>{texto}</p>
</div>

<style>
  .vazio { display: grid; justify-items: center; gap: .5rem; padding: 1.5rem 1rem; text-align: center; color: var(--tinta2); }
  img { width: 130px; height: 130px; object-fit: contain; }
</style>

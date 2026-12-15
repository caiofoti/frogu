<script>
  import Sapo from './Sapo.svelte';
  let { texto = 'Acordando o pântano…' } = $props();
</script>

<div class="carregando" role="status">
  <Sapo acao="carregando" tamanho={150} />
  <p>{texto}</p>
</div>

<style>
  .carregando { display: grid; place-items: center; gap: .6rem; min-height: 60dvh; color: var(--tinta2); }
  p { font-weight: 600; letter-spacing: .02em; }
</style>

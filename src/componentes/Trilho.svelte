<script>
  let { proporcao, critico = false } = $props();
</script>

<div class="trilho" class:critico><i style="width:{Math.min(100, Math.max(0, proporcao * 100))}%"></i></div>

<style>
  .trilho { height: 8px; border-radius: 8px; background: var(--borda); overflow: hidden; }
  i { display: block; height: 100%; background: var(--acento); border-radius: inherit; transition: width .8s var(--curva); }
  .critico i { background: var(--perigo); }
</style>

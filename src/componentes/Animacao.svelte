<script>
  // Toca uma faixa de quadros (ferramentas/ilustracoes.py). Sem a faixa, mostra `reserva`.
  import animacoes from '../lib/config/animacoes.json';

  let { nome, tamanho = 120, reserva = null } = $props();
  const a = $derived(animacoes[nome]);
  const largura = $derived(a ? Math.round(tamanho * a.largura / a.altura) : tamanho);
  const duracao = $derived(a ? a.quadros / a.fps : 0);
</script>

{#if a}
  <span class="anim" role="img" aria-label={nome}
    style="width:{largura}px;height:{tamanho}px;background-image:url(/icons/animacoes/{nome}.webp);background-size:{largura * a.quadros}px {tamanho}px;--quadros:{a.quadros};--fim:-{largura * a.quadros}px;--dur:{duracao}s"></span>
{:else if reserva}
  {@render reserva()}
{/if}

<style>
  .anim { display: inline-block; background-repeat: no-repeat; animation: tocar var(--dur) steps(var(--quadros)) infinite; }
  @keyframes tocar { to { background-position-x: var(--fim); } }
  @media (prefers-reduced-motion: reduce) { .anim { animation: none; } }
</style>

<script>
  // Número que sobe até o valor, como moedas caindo no pote.
  import { brl } from '../lib/formato.js';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';

  let { valor } = $props();
  const t = new Tween(0, { duration: 900, easing: cubicOut });
  $effect(() => { t.target = valor; });
</script>

{brl(Math.round(t.current))}

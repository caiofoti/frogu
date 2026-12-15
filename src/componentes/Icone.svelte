<script>
  import { CAMINHOS } from '../lib/icones.js';
  let { nome, tamanho = 22 } = $props();
</script>

<svg class="ico" width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{@html CAMINHOS[nome]}</svg>

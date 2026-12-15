<script>
  // O mascote. `acao` escolhe a animação em faixa de quadros; sem ela, o sapo desenhado em SVG.
  import Animacao from './Animacao.svelte';
  import animacoes from '../lib/config/animacoes.json';

  const ANIMACAO = { parado: 'sapo-parado', feliz: 'sapo-festa', carregando: 'sapo-moedas', preocupado: 'sapo-preocupado',
    dormindo: 'sapo-dormindo', cadeado: 'sapo-cadeado', pensando: 'sapo-pensando', lupa: 'sapo-lupa' };
  let { acao = 'parado', tamanho = 120 } = $props();
  const nome = $derived(animacoes[ANIMACAO[acao]] ? ANIMACAO[acao] : null);
</script>

{#if nome}
  <Animacao {nome} tamanho={Math.round(tamanho * .95)} />
{:else}
<svg class="sapo {acao}" width={tamanho} height={tamanho * 0.8} viewBox="0 0 150 120" role="img" aria-label="Frogu, o sapo">
  <ellipse class="sombra" cx="75" cy="112" rx="42" ry="6" />
  <g class="corpo">
    <path class="perna" d="M34 98c-14 2-22-6-20-14 8 2 16 0 22-8z" />
    <path class="perna" d="M116 98c14 2 22-6 20-14-8 2-16 0-22-8z" />
    <ellipse class="pele" cx="75" cy="76" rx="48" ry="34" />
    <ellipse class="barriga" cx="75" cy="88" rx="30" ry="20" />
    <g class="olhos">
      <circle class="pele" cx="46" cy="40" r="17" /><circle class="pele" cx="104" cy="40" r="17" />
      <circle class="branco" cx="46" cy="38" r="11" /><circle class="branco" cx="104" cy="38" r="11" />
      <circle class="pupila" cx="48" cy="39" r="5.5" /><circle class="pupila" cx="106" cy="39" r="5.5" />
      <path class="pisca" d="M34 36h24M92 36h24" />
    </g>
    <path class="boca" d="M52 72q23 14 46 0" />
    <circle class="mancha" cx="58" cy="62" r="3" /><circle class="mancha" cx="92" cy="64" r="2.5" /><circle class="mancha" cx="75" cy="58" r="2" />
    <ellipse class="papo" cx="75" cy="84" rx="14" ry="8" />
  </g>
</svg>
{/if}

<style>
  .pele { fill: var(--sapo); }
  .barriga { fill: var(--sapo-claro); }
  .perna { fill: var(--sapo-escuro); }
  .branco { fill: #f6ffe8; }
  .pupila { fill: #12200f; }
  .mancha { fill: var(--sapo-escuro); opacity: .5; }
  .boca { fill: none; stroke: #12200f; stroke-width: 3; stroke-linecap: round; }
  .sombra { fill: #000; opacity: .25; transform-origin: 75px 112px; }
  .papo { fill: var(--sapo-claro); opacity: .7; transform-origin: 75px 84px; animation: respira 2.6s ease-in-out infinite; }
  .pisca { stroke: var(--sapo); stroke-width: 24; stroke-linecap: round; opacity: 0; animation: pisca 5s infinite; }
  .corpo { transform-origin: 75px 108px; transform-box: view-box; }

  .parado .corpo { animation: respira 3.4s ease-in-out infinite; }
  .pulando .corpo, .carregando .corpo { animation: pulo 1.1s cubic-bezier(.3, .1, .4, 1) infinite; }
  .pulando .sombra, .carregando .sombra { animation: sombra 1.1s cubic-bezier(.3, .1, .4, 1) infinite; }
  .feliz .corpo { animation: pulo .55s cubic-bezier(.3, .1, .4, 1) 3; }
  .feliz .papo { animation: respira .3s ease-in-out infinite; }

  @keyframes respira { 50% { transform: scale(1.025, .975); } }
  @keyframes pisca { 0%, 94%, 100% { opacity: 0; } 96%, 98% { opacity: 1; } }
  @keyframes pulo {
    0%, 100% { transform: translateY(0) scale(1.06, .92); }
    18% { transform: translateY(0) scale(.94, 1.08); }
    50% { transform: translateY(-34px) scale(.96, 1.06); }
    82% { transform: translateY(0) scale(1.08, .9); }
  }
  @keyframes sombra { 50% { transform: scale(.55); opacity: .12; } }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
</style>

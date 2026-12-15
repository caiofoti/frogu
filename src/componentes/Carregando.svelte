<script>
  import Sapo from './Sapo.svelte';
  let { texto = 'Acordando o pântano…' } = $props();
</script>

<div class="carregando" role="status">
  <div class="trilha">
    {#each [0, 1, 2, 3] as n}<i class="vitoria" style="--n:{n}"></i>{/each}
    <div class="pula"><Sapo acao="carregando" tamanho={96} /></div>
  </div>
  <p>{texto}</p>
</div>

<style>
  .carregando { display: grid; place-items: center; gap: 1rem; min-height: 60dvh; color: var(--tinta2); }
  .trilha { position: relative; display: flex; gap: 22px; padding-top: 70px; }
  .vitoria {
    width: 64px; height: 22px; border-radius: 50%; background: radial-gradient(var(--folha), var(--folha-escura));
    box-shadow: 0 0 0 2px #0004 inset; opacity: .9;
    animation: balanca 3s ease-in-out infinite; animation-delay: calc(var(--n) * -.4s);
  }
  .pula { position: absolute; left: 0; top: 0; animation: atravessa 4.4s cubic-bezier(.45, 0, .55, 1) infinite; }
  @keyframes atravessa { 0% { transform: translateX(-8px); } 45%, 55% { transform: translateX(200px); } 100% { transform: translateX(-8px); } }
  @keyframes balanca { 50% { transform: translateY(3px) scaleX(.97); } }
  p { font-weight: 600; letter-spacing: .02em; }
</style>

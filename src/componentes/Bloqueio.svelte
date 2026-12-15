<script>
  import { destravar } from '../estado.svelte.js';
  import Sapo from './Sapo.svelte';
  import Campo from './Campo.svelte';

  let senha = $state(''), erro = $state(''), ocupado = $state(false);

  async function abrir(e) {
    e.preventDefault();
    ocupado = true;
    try { await destravar(senha); } catch (x) { erro = x.message; senha = ''; }
    ocupado = false;
  }
</script>

<form class="pedra bloqueio" onsubmit={abrir}>
  <Sapo acao="cadeado" tamanho={120} />
  <h1>Frogu trancado</h1>
  <Campo rotulo="Senha" bind:valor={senha} type="password" autocomplete="current-password" autofocus required />
  {#if erro}<p class="erro-form" role="alert">{erro}</p>{/if}
  <button class="botao prim largo" disabled={ocupado}>{ocupado ? 'Abrindo…' : 'Abrir'}</button>
</form>

<style>
  .bloqueio { width: min(380px, calc(100vw - 2rem)); margin: 18vh auto 0; padding: 1.6rem; display: grid; gap: 1rem; justify-items: center; }
  .bloqueio > :global(*:not(h1):not(svg)) { width: 100%; }
  h1 { font-size: 1.3rem; font-weight: 800; }
</style>

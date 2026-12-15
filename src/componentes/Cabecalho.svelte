<script>
  // Título da tela, seletor de mês (quando a tela usa) e as ações do canto.
  import * as repo from '../lib/db/repositorio.js';
  import { nomeMes } from '../lib/dominio/meses.js';
  import { app, lerBanco } from '../estado.svelte.js';
  import Icone from './Icone.svelte';

  let { titulo, usaMes = false, acoes } = $props();
  const meses = $derived(repo.meses(lerBanco()));
  const i = $derived(meses.indexOf(app.mes));
  const ir = d => { const m = meses[i + d]; if (m) app.mes = m; };
</script>

<header class="cabecalho-tela">
  <h1 class="titulo-tela">{titulo}</h1>
  <div class="direita">
    {#if usaMes}
      <div class="mes pedra">
        <button onclick={() => ir(-1)} disabled={i <= 0} aria-label="Mês anterior"><Icone nome="anterior" /></button>
        <select bind:value={app.mes} aria-label="Mês">{#each meses as m}<option value={m}>{nomeMes(m)}</option>{/each}</select>
        <button onclick={() => ir(1)} disabled={i >= meses.length - 1} aria-label="Próximo mês"><Icone nome="proximo" /></button>
      </div>
    {/if}
    {@render acoes?.()}
  </div>
</header>

<style>
  .direita { display: flex; gap: .6rem; align-items: center; flex-wrap: wrap; }
  .mes { display: flex; align-items: center; padding: .15rem; border-radius: 16px; }
  .mes button { background: none; border: 0; padding: .4rem; border-radius: 10px; display: grid; color: var(--tinta2); }
  .mes button:hover:not(:disabled) { color: var(--acento); }
  .mes button:disabled { opacity: .3; cursor: default; }
  select { font: inherit; font-weight: 700; background: none; color: var(--tinta); border: 0; padding: .3rem .2rem; text-align: center; cursor: pointer; }
  select option { background: var(--pedra); }
</style>

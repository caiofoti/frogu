<script>
  // Janelinha para deixar na área de trabalho: o que pode gastar hoje e o que vem pela frente.
  import { app, lerBanco } from './estado.svelte.js';
  import { proximos } from './lib/servicos/projecao.js';
  import { diaMes } from './lib/dominio/meses.js';
  import { brl } from './lib/formato.js';
  import Bloqueio from './componentes/Bloqueio.svelte';
  import Sapo from './componentes/Sapo.svelte';

  const p = $derived(app.pronto ? proximos(lerBanco()) : null);
  const porDia = $derived(p?.folga?.seguro.porDia);
  const proximosEventos = $derived(p?.eventos.filter(e => e.tipo !== 'entrada' || !e.atrasado).slice(0, 3) ?? []);
</script>

{#if app.bloqueado}
  <Bloqueio />
{:else if p}
  <main>
    <header>
      <span class="rotulo">Livre por dia</span>
      <button class="abrir" onclick={() => window.frogu?.abrirPrincipal()} title="Abrir o Frogu" aria-label="Abrir o Frogu">↗</button>
    </header>
    <div class="numero"><strong class="valor">{porDia != null ? brl(porDia) : 'R$ —'}</strong><Sapo acao="feliz" tamanho={54} /></div>
    <ul>
      {#each proximosEventos as e}
        <li><small>{diaMes(e.data)}</small><span>{e.tipo === 'cartao' ? `Fatura ${e.nome}` : e.nome}</span><b class="valor" class:entra={e.tipo === 'entrada'}>{brl(Math.abs(e.valor))}</b></li>
      {:else}<li><span>Nada pela frente.</span></li>{/each}
    </ul>
  </main>
{/if}

<style>
  main { height: 100dvh; padding: .8rem 1rem; display: grid; grid-template-rows: auto auto 1fr; gap: .4rem; background: linear-gradient(160deg, var(--pedra), var(--pedra-2)); border: 1.5px solid var(--borda); overflow: hidden; }
  header { display: flex; justify-content: space-between; align-items: center; -webkit-app-region: drag; }
  .abrir { -webkit-app-region: no-drag; border: 0; background: none; color: var(--tinta2); font-size: 1.1rem; padding: .1rem .4rem; border-radius: 8px; }
  .abrir:hover { color: var(--acento); }
  .numero { display: flex; align-items: center; justify-content: space-between; -webkit-app-region: drag; }
  strong { font-size: clamp(1.8rem, 11vw, 2.6rem); font-weight: 800; letter-spacing: -.03em; line-height: 1; color: var(--acento); }
  ul { list-style: none; margin: 0; padding: 0; display: grid; gap: .3rem; align-content: start; font-size: .82rem; }
  li { display: flex; gap: .5rem; align-items: baseline; border-top: 1px dashed var(--borda); padding-top: .3rem; }
  li span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
  li small { color: var(--tinta2); }
  .entra { color: var(--entra); }
</style>

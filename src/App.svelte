<script>
  import { app, alternarPrivado, segurarAviso, agendarAviso } from './estado.svelte.js';
  import { aplicarTema } from './tema.svelte.js';
  import Carregando from './componentes/Carregando.svelte';
  import VagaLumes from './componentes/VagaLumes.svelte';
  import Icone from './componentes/Icone.svelte';
  import Sapo from './componentes/Sapo.svelte';
  import Hoje from './telas/Hoje.svelte';
  import Mes from './telas/Mes.svelte';
  import Gastos from './telas/Gastos.svelte';
  import Futuro from './telas/Futuro.svelte';
  import Ajustes from './telas/Ajustes.svelte';
  import Folha from './componentes/Folha.svelte';
  import Bloqueio from './componentes/Bloqueio.svelte';
  import { novoGasto, cadastrar } from './folhas/abrir.js';

  const TELAS = [
    { id: 'hoje', rotulo: 'Hoje', icone: 'inicio', componente: Hoje },
    { id: 'mes', rotulo: 'Mês', icone: 'lancamentos', componente: Mes },
    { id: 'gastos', rotulo: 'Gastos', icone: 'carrinho', componente: Gastos },
    { id: 'futuro', rotulo: 'Futuro', icone: 'projecao', componente: Futuro },
    { id: 'ajustes', rotulo: 'Ajustes', icone: 'ajustes', componente: Ajustes },
  ];
  const atual = $derived(TELAS.find(t => t.id === app.tela));
  const Tela = $derived(atual.componente);

  $effect(() => document.body.classList.toggle('privado', app.privado));

  function tecla(e) {
    if (e.target.matches('input, textarea, select') || e.ctrlKey || e.metaKey) return;
    const n = Number(e.key);
    if (n >= 1 && n <= TELAS.length) app.tela = TELAS[n - 1].id;
    if (e.key === 'H') alternarPrivado();
    if (e.key === 'n' || e.key === 'N') { e.preventDefault(); novoGasto(); }
  }
</script>

<svelte:window onkeydown={tecla} />
<VagaLumes />

{#if app.bloqueado}
  <Bloqueio />
{:else if app.erro}
  <p class="erro">Erro ao abrir o banco: {app.erro}</p>
{:else if !app.pronto}
  <Carregando />
{:else}
  <div class="casca">
    <nav aria-label="Telas">
      <div class="marca"><img src="/icons/frogu-192.png" alt="" /><b>Frogu</b></div>
      {#each TELAS as t, n}
        {#if n === 2}<button class="novo" data-tour="novo" onclick={cadastrar} title="Cadastrar (N: novo gasto)" aria-label="Cadastrar"><Icone nome="mais" tamanho={26} /></button>{/if}
        <button class="aba" data-tour={t.id} aria-current={app.tela === t.id} onclick={() => (app.tela = t.id)} title={t.rotulo}>
          <Icone nome={t.icone} /><span>{t.rotulo}</span>
        </button>
      {/each}
      <span class="folga"></span>
      <button class="aba" onclick={alternarPrivado} title="Ocultar valores (Shift+H)" aria-pressed={app.privado}>
        <Icone nome={app.privado ? 'olhoFechado' : 'olho'} /><span>Ocultar</span>
      </button>
    </nav>

    <main>
      {#key app.tela}<div class="tela"><Tela /></div>{/key}
    </main>
  </div>

  <Folha />
  {#if app.festa}<div class="festa"><Sapo acao="feliz" tamanho={180} /></div>{/if}
  {#if app.aviso}
    <div class="aviso pedra" role="status" onmouseenter={segurarAviso} onmouseleave={() => agendarAviso(4000)} ontouchstart={segurarAviso}>
      <Sapo tamanho={34} />
      <span>{app.aviso.texto}</span>
      {#if app.aviso.desfazer}
        <button class="botao" onclick={() => { app.aviso.desfazer(); app.aviso = null; }}>Desfazer</button>
      {/if}
      {#if app.aviso.extra}
        <button class="botao" onclick={() => { app.aviso.extra.fn(); app.aviso = null; }}>{app.aviso.extra.rotulo}</button>
      {/if}
    </div>
  {/if}
{/if}

<style>
  .erro { padding: 2rem; color: var(--perigo); }
  .casca { display: grid; grid-template-columns: 92px minmax(0, 1fr); min-height: 100dvh; }

  /* desktop: um totem de pedra à esquerda */
  nav {
    position: sticky; top: 0; height: 100dvh; display: flex; flex-direction: column; align-items: center; gap: .35rem;
    padding: 1rem .5rem; background: linear-gradient(180deg, #0000, color-mix(in srgb, var(--pedra) 70%, transparent));
    border-right: 1.5px solid var(--borda);
  }
  .marca { display: grid; justify-items: center; gap: .2rem; margin-bottom: 1rem; font-weight: 800; letter-spacing: .06em; font-size: .75rem; }
  .marca img { width: 44px; height: 44px; border-radius: 14px; }
  .aba {
    width: 100%; display: grid; justify-items: center; gap: .15rem; padding: .65rem .2rem; border: 0; background: none; border-radius: 16px;
    color: var(--tinta2); font-size: .68rem; font-weight: 700; letter-spacing: 0;
    transition: color .2s, background .2s, transform .2s var(--curva);
  }
  .aba:hover { color: var(--tinta); transform: translateX(3px); }
  .aba[aria-current='true'] { color: var(--sobre-acento); background: var(--acento); box-shadow: 0 0 22px -4px var(--acento); }
  .folga { flex: 1; }
  .novo {
    order: -1; width: 54px; height: 54px; border-radius: 50% 46% 52% 48%; border: 0; display: grid; place-items: center; margin-bottom: .6rem;
    background: var(--lanterna); color: #2a1600; box-shadow: 0 0 24px -4px var(--lanterna); transition: transform .2s var(--curva);
  }
  .novo:hover { transform: rotate(90deg) scale(1.08); }

  main { padding: clamp(1rem, 3vw, 2.5rem); min-width: 0; }
  .tela { max-width: 1180px; margin: 0 auto; }

  .festa { position: fixed; z-index: 60; left: 50%; bottom: 18%; translate: -50% 0; pointer-events: none; animation: festa 1.7s var(--curva) both; }
  @keyframes festa { 0% { opacity: 0; transform: translateY(80px) scale(.6); } 20%, 70% { opacity: 1; transform: translateY(0) scale(1); } 100% { opacity: 0; transform: translateY(-40px) scale(1); } }
  .aviso { position: fixed; z-index: 70; left: 50%; bottom: 5.5rem; translate: -50% 0; display: flex; align-items: center; gap: .8rem; padding: .6rem .9rem; animation: sobe .4s var(--curva); }

  /* celular: a navegação vira uma pílula flutuante na base */
  @media (max-width: 760px) {
    .casca { grid-template-columns: 1fr; }
    nav {
      position: fixed; z-index: 40; inset: auto .75rem calc(.75rem + env(safe-area-inset-bottom)) .75rem; height: auto; flex-direction: row; justify-content: space-around;
      padding: .35rem; border: 1.5px solid var(--borda); border-radius: 26px; background: color-mix(in srgb, var(--pedra) 88%, transparent); backdrop-filter: blur(14px);
      box-shadow: 0 18px 40px -12px #000d;
    }
    .marca, .folga, nav .aba:last-child { display: none; }
    .novo { order: 0; margin: -1.6rem 0 0; width: 58px; height: 58px; flex: none; }
    .aba { width: auto; flex: 1; font-size: .6rem; padding: .5rem .1rem; }
    .aba:hover { transform: none; }
    main { padding: 1rem 1rem 7rem; }
  }
</style>

<script>
  import { folha, fecharFolha } from '../folha.svelte.js';
  import Icone from './Icone.svelte';

  let caixa = $state();
  const aberta = $derived(folha.aberta);
  const Corpo = $derived(aberta?.componente);

  $effect(() => {
    if (aberta && !caixa.open) caixa.showModal();
    if (!aberta && caixa.open) caixa.close();
  });
  const fora = e => { if (e.target === caixa) fecharFolha(); };
</script>

<dialog bind:this={caixa} onclose={fecharFolha} onclick={fora}>
  {#if aberta}
    <header>
      <h2>{aberta.titulo}</h2>
      <button class="icone" onclick={fecharFolha} aria-label="Fechar"><Icone nome="fechar" /></button>
    </header>
    <div class="corpo">{#key aberta}<Corpo {...aberta.props} />{/key}</div>
  {/if}
</dialog>

<style>
  dialog {
    margin: 0 0 0 auto; height: 100dvh; max-height: none; max-width: none; width: min(480px, 100vw); padding: 0; border: 0; border-left: 1.5px solid var(--borda);
    background: linear-gradient(170deg, var(--pedra), var(--pedra-2)); color: var(--tinta); box-shadow: -30px 0 60px -20px #000c;
    display: none; flex-direction: column; overflow: hidden;
  }
  dialog[open] { display: flex; animation: entra .35s var(--curva); }
  dialog::backdrop { background: #040a08b3; backdrop-filter: blur(3px); animation: aparece .3s; }
  header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 1.1rem 1.3rem; border-bottom: 1.5px dashed var(--borda); }
  h2 { font-size: 1.15rem; font-weight: 800; }
  .icone { border: 0; background: none; color: var(--tinta2); padding: .4rem; border-radius: 10px; display: grid; }
  .icone:hover { color: var(--tinta); background: var(--pedra-2); }
  .corpo { overflow: hidden auto; min-width: 0; padding: 1.2rem 1.3rem 2rem; display: grid; gap: 1rem; align-content: start; flex: 1; }
  @keyframes entra { from { transform: translateX(40px); opacity: 0; } }
  @keyframes aparece { from { opacity: 0; } }
  @media (max-width: 760px) {
    dialog { margin: auto 0 0; width: 100vw; height: auto; max-height: 92dvh; border-left: 0; border-top: 1.5px solid var(--borda); border-radius: 26px 26px 0 0; }
    dialog[open] { animation: sobe-gaveta .35s var(--curva); }
    @keyframes sobe-gaveta { from { transform: translateY(60px); opacity: 0; } }
  }
</style>

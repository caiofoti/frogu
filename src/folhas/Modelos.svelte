<script>
  import { banco } from '../lib/db/banco.js';
  import { MODELOS } from '../lib/config/modelos.js';
  import { aplicarModelo } from '../lib/servicos/modelos.js';
  import { centavos } from '../lib/formato.js';
  import { gravar, avisar } from '../estado.svelte.js';
  import { fecharFolha } from '../folha.svelte.js';
  import Campo from '../componentes/Campo.svelte';

  let modelo = $state(null), renda = $state(''), valores = $state({});

  async function aplicar(e) {
    e.preventDefault();
    const fixos = modelo.fixos.map(([descricao, categoria, ir]) => ({ descricao, categoria, ir, valor: centavos(valores[descricao] ?? '') || 0 }));
    let criados = 0;
    await gravar(d => { criados = aplicarModelo(d, modelo, { renda: centavos(renda) || 0, fixos }); });
    fecharFolha();
    avisar(criados ? `${criados} itens criados` : 'Nada para criar: preencha algum valor');
  }
</script>

{#if !modelo}
  <p class="nota">Escolha o que mais se parece com você. Dá para mudar tudo depois.</p>
  <div class="modelos">
    {#each MODELOS as m}
      <button class="modelo" onclick={() => (modelo = m)}>
        <img src="/icons/ilustracoes/{m.desenho}.webp" alt="" /><b>{m.nome}</b><small>{m.resumo}</small>
      </button>
    {/each}
  </div>
{:else}
  <form class="grade-form" onsubmit={aplicar}>
    <button type="button" class="ligacao voltar" onclick={() => (modelo = null)}>← {modelo.nome}</button>
    <Campo rotulo="Quanto você recebe por mês" bind:valor={renda} inputmode="decimal" placeholder="0,00" />
    {#if modelo.nota}<p class="nota">{modelo.nota}</p>{/if}
    {#if modelo.fixos.length}
      <h3>O que você paga todo mês</h3>
      <div class="itens">
        {#each modelo.fixos as [descricao]}
          <label class="item"><span>{descricao}</span><input inputmode="decimal" placeholder="0,00" bind:value={valores[descricao]} aria-label={descricao} /></label>
        {/each}
      </div>
      <p class="nota">Deixe em branco o que não se aplica.</p>
    {/if}
    {#if Object.keys(modelo.limites).length}
      <p class="nota">Com a renda informada, criamos limites por categoria ({Object.keys(modelo.limites).join(', ')}) e uma meta de reserva de emergência.</p>
    {/if}
    <button class="botao prim largo">Aplicar</button>
  </form>
{/if}

<style>
  .modelos { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: .6rem; }
  .modelo { display: grid; gap: .2rem; text-align: left; padding: .9rem 1rem; background: var(--fundo); border: 1.5px solid var(--borda); border-radius: 16px; transition: border-color .15s, transform .15s var(--curva); }
  .modelo:hover { border-color: var(--acento); transform: translateY(-2px); }
  .modelo small { color: var(--tinta2); }
  .modelo img { width: 64px; height: 64px; object-fit: contain; margin-bottom: .2rem; }
  h3 { font-size: .95rem; font-weight: 800; }
  .itens { display: grid; gap: .5rem; }
  .item { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  .item span { font-weight: 600; min-width: 0; }
  .item input { width: 8.5rem; font: inherit; font-weight: 600; text-align: right; color: var(--tinta); background: var(--fundo); border: 1.5px solid var(--borda); border-radius: 12px; padding: .5rem .7rem; }
  .item input:focus { outline: none; border-color: var(--acento); }
  .voltar { justify-self: start; text-decoration: none; }
</style>

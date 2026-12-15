<script>
  import * as repo from '../lib/db/repositorio.js';
  import { banco } from '../lib/db/banco.js';
  import { gravar } from '../estado.svelte.js';
  import { fecharFolha } from '../folha.svelte.js';
  import { editarGasto } from './abrir.js';
  import Campo from '../componentes/Campo.svelte';

  let { id } = $props();
  const m = repo.movimentos(banco()).find(x => x.id === id), categorias = repo.categorias(banco());
  let categoria = $state(m.categoria);

  async function salvar(e) {
    e.preventDefault();
    await gravar(d => repo.recategorizar(d, m.descricao, categoria.trim()));
    fecharFolha();
  }
</script>

<p><b>{m.descricao}</b></p>
<form class="grade-form" onsubmit={salvar}>
  <div class="chips-linha">
    {#each categorias as c}<button type="button" class="botao pequeno" class:prim={categoria === c} onclick={() => (categoria = c)}>{c}</button>{/each}
  </div>
  <Campo rotulo="Categoria" bind:valor={categoria} required />
  <p class="nota">Vale para todas as compras com este nome.</p>
  <button class="botao prim largo">Salvar</button>
</form>
{#if m.lancamento_id}<div class="rodape-form"><button class="botao" onclick={() => editarGasto(m.lancamento_id)}>Editar valor ou excluir</button></div>{/if}

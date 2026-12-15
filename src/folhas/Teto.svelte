<script>
  import * as repo from '../lib/db/repositorio.js';
  import { banco } from '../lib/db/banco.js';
  import { num, centavos } from '../lib/formato.js';
  import { gravar } from '../estado.svelte.js';
  import { fecharFolha } from '../folha.svelte.js';
  import Valor from '../componentes/Valor.svelte';

  let { categoria } = $props();
  const atual = repo.orcamentos(banco()).find(o => o.categoria === categoria);
  let valor = $state(atual ? num(atual.limite) : ''), erro = $state('');

  async function salvar(e) {
    e.preventDefault();
    const vazio = !valor.trim(), limite = centavos(valor);
    if (!vazio && !(limite > 0)) return (erro = 'Valor inválido.');
    await gravar(d => vazio ? repo.excluirOrcamento(d, repo.idCategoria(d, categoria)) : repo.salvarOrcamento(d, categoria, limite));
    fecharFolha();
  }
</script>

<form class="grade-form" onsubmit={salvar}>
  <Valor bind:valor rotulo="Limite por mês (vazio remove)" autofocus />
  {#if erro}<p class="erro-form" role="alert">{erro}</p>{/if}
  <button class="botao prim largo">Salvar</button>
</form>

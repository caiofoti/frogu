<script>
  import * as repo from '../lib/db/repositorio.js';
  import { banco } from '../lib/db/banco.js';
  import { nomeMes } from '../lib/dominio/meses.js';
  import { num, centavos } from '../lib/formato.js';
  import { app, gravar, avisar } from '../estado.svelte.js';
  import { fecharFolha } from '../folha.svelte.js';
  import Valor from '../componentes/Valor.svelte';
  import Campo from '../componentes/Campo.svelte';
  import Escolha from '../componentes/Escolha.svelte';

  let { id = null } = $props();
  const db = banco(), r = id ? repo.registro(db, 'receita', id) : null, meses = repo.meses(db);
  let valor = $state(r ? num(r.valor) : ''), descricao = $state(r?.descricao ?? ''), recorrente = $state(r?.recorrente ?? 0);
  let inicio = $state(r?.inicio ?? app.mes), dia = $state(r?.dia ?? ''), erro = $state('');

  async function salvar(e) {
    e.preventDefault();
    const v = centavos(valor);
    if (!v) return (erro = 'Informe o valor.');
    const linha = { descricao: descricao.trim(), valor: v, inicio, recorrente: Number(recorrente), dia: Number(dia) || null };
    await gravar(d => id ? repo.atualizar(d, 'receita', id, linha) : repo.inserir(d, 'receita', linha));
    fecharFolha();
  }
  async function excluir() {
    const linha = repo.registro(banco(), 'receita', id);
    await gravar(d => repo.excluir(d, 'receita', id));
    fecharFolha();
    avisar('Entrada excluída', () => gravar(d => repo.inserir(d, 'receita', linha)));
  }
</script>

<form class="grade-form" onsubmit={salvar}>
  <Valor bind:valor autofocus={!id} />
  <Campo rotulo="Descrição" bind:valor={descricao} required placeholder="13º, férias, venda..." />
  <Escolha forma="segmentos" bind:valor={recorrente} opcoes={[[0, 'Só uma vez'], [1, 'Todo mês']]} />
  <Escolha rotulo="Quando entra" bind:valor={inicio} opcoes={meses.map(m => [m, nomeMes(m)])} />
  <Campo rotulo="Dia do mês" bind:valor={dia} type="number" min="1" max="31" />
  {#if erro}<p class="erro-form" role="alert">{erro}</p>{/if}
  <button class="botao prim largo">{id ? 'Salvar' : 'Adicionar'}</button>
</form>
{#if id}<div class="rodape-form"><button class="botao alerta" onclick={excluir}>Excluir</button></div>{/if}

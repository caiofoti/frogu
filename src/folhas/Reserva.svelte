<script>
  // Dinheiro guardado fora da conta corrente: poupança, reserva, cofrinho.
  import * as repo from '../lib/db/repositorio.js';
  import { banco } from '../lib/db/banco.js';
  import { num, centavos } from '../lib/formato.js';
  import { hojeIso } from '../lib/servicos/projecao.js';
  import { gravar, avisar } from '../estado.svelte.js';
  import { fecharFolha } from '../folha.svelte.js';
  import Valor from '../componentes/Valor.svelte';
  import Campo from '../componentes/Campo.svelte';

  let { id = null } = $props();
  const r = id ? repo.registro(banco(), 'reserva', id) : null;
  let valor = $state(r ? num(r.valor) : ''), nome = $state(r?.nome ?? ''), erro = $state('');

  async function salvar(e) {
    e.preventDefault();
    const v = centavos(valor);
    if (v == null || Number.isNaN(v) || !nome.trim()) return (erro = 'Informe o nome e o valor.');
    await gravar(d => repo.salvarReserva(d, { nome: nome.trim(), valor: v, data: hojeIso() }));
    fecharFolha();
  }
  async function excluir() {
    const linha = { ...r };
    await gravar(d => repo.excluir(d, 'reserva', id));
    fecharFolha();
    avisar('Reserva excluída', () => gravar(d => repo.inserir(d, 'reserva', linha)));
  }
</script>

<form class="grade-form" onsubmit={salvar}>
  <Valor bind:valor rotulo="Quanto tem agora" autofocus />
  <Campo rotulo="Nome" bind:valor={nome} required placeholder="Poupança, reserva..." />
  {#if erro}<p class="erro-form" role="alert">{erro}</p>{/if}
  <button class="botao prim largo">Salvar</button>
</form>
{#if id}<div class="rodape-form"><button class="botao alerta" onclick={excluir}>Excluir</button></div>{/if}

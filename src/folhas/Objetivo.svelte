<script>
  import * as repo from '../lib/db/repositorio.js';
  import { banco } from '../lib/db/banco.js';
  import { num, centavos } from '../lib/formato.js';
  import { gravar, avisar } from '../estado.svelte.js';
  import { fecharFolha } from '../folha.svelte.js';
  import Campo from '../componentes/Campo.svelte';

  let { id = null } = $props();
  const o = id ? repo.registro(banco(), 'objetivo', id) : null;
  let nome = $state(o?.nome ?? ''), alvo = $state(o ? num(o.alvo) : ''), guardado = $state(o ? num(o.guardado) : ''), prazo = $state(o?.prazo ?? ''), erro = $state('');

  async function salvar(e) {
    e.preventDefault();
    const a = centavos(alvo), g = guardado.trim() ? centavos(guardado) : 0;
    if (!a || !Number.isFinite(g)) return (erro = 'Valor inválido.');
    const linha = { nome: nome.trim(), alvo: a, guardado: g, prazo };
    await gravar(d => id ? repo.atualizar(d, 'objetivo', id, linha) : repo.inserir(d, 'objetivo', linha));
    fecharFolha();
  }
  async function excluir() {
    await gravar(d => repo.excluir(d, 'objetivo', id));
    fecharFolha();
    avisar('Objetivo excluído', () => gravar(d => repo.inserir(d, 'objetivo', o)));
  }
</script>

<form class="grade-form" onsubmit={salvar}>
  <Campo rotulo="Nome" bind:valor={nome} required placeholder="Reserva, viagem..." />
  <div class="par"><Campo rotulo="Quanto quer juntar" bind:valor={alvo} required inputmode="decimal" /><Campo rotulo="Já guardado" bind:valor={guardado} inputmode="decimal" /></div>
  <Campo rotulo="Até quando" bind:valor={prazo} type="month" required />
  {#if erro}<p class="erro-form" role="alert">{erro}</p>{/if}
  <button class="botao prim largo">Salvar</button>
</form>
{#if id}<div class="rodape-form"><button class="botao alerta" onclick={excluir}>Excluir</button></div>{/if}

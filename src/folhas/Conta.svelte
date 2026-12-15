<script>
  // Cartão ou conta: limite, fechamento, vencimento e o retrato da fatura do mês.
  import * as repo from '../lib/db/repositorio.js';
  import { banco } from '../lib/db/banco.js';
  import { nomeMes } from '../lib/dominio/meses.js';
  import { num, centavos } from '../lib/formato.js';
  import { app, gravar, avisar } from '../estado.svelte.js';
  import { fecharFolha } from '../folha.svelte.js';
  import Campo from '../componentes/Campo.svelte';
  import Escolha from '../componentes/Escolha.svelte';
  import Vazio from '../componentes/Vazio.svelte';

  let { id } = $props();
  const db = banco(), c = repo.registro(db, 'conta', id), meses = repo.meses(db);
  const retrato = repo.retratoLimite(db, id), cartao = c.tipo === 'cartao';
  let mes = $state(retrato?.mes ?? app.mes);
  const f = $derived(repo.fatura(db, id, mes));
  const reais = v => (v != null ? num(v) : '');
  let informada = $state(reais(repo.fatura(db, id, mes)?.valor_informado));
  let livre = $state(reais(repo.fatura(db, id, mes)?.limite_disponivel));
  $effect(() => { informada = reais(f?.valor_informado); livre = reais(f?.limite_disponivel); });
  let limite = $state(reais(c.limite_total)), fecha = $state(c.dia_fecha ?? ''), vence = $state(c.dia_vence ?? ''), erro = $state('');
  const emUso = repo.contaEmUso(db, id);

  async function salvar(e) {
    e.preventDefault();
    const n = [informada, livre, limite].map(v => centavos(v));
    if (n.some(Number.isNaN)) return (erro = 'Valor inválido.');
    await gravar(d => {
      const campos = { dia_vence: Number(vence) || null };
      if (cartao) {
        Object.assign(campos, { limite_total: n[2], dia_fecha: Number(fecha) || null });
        repo.salvarFatura(d, { conta_id: id, mes, valor_informado: n[0], limite_disponivel: n[1] });
      }
      repo.atualizar(d, 'conta', id, campos);
    });
    fecharFolha();
  }
  async function excluir() {
    if (!confirm('Excluir esta conta?')) return;
    await gravar(d => repo.excluir(d, 'conta', id));
    fecharFolha();
    avisar('Conta excluída');
  }
</script>

{#if retrato?.limite_disponivel <= 0}<Vazio acao="preocupado" texto="Sem limite. Hora de segurar." />{/if}
<form class="grade-form" onsubmit={salvar}>
  {#if cartao}
    <div class="par"><Campo rotulo="Fatura informada" bind:valor={informada} inputmode="decimal" /><Campo rotulo="Limite livre" bind:valor={livre} inputmode="decimal" /></div>
    <div class="par"><Campo rotulo="Limite total" bind:valor={limite} inputmode="decimal" /><Campo rotulo="Fecha no dia" bind:valor={fecha} type="number" min="1" max="31" /></div>
  {/if}
  {#if c.tipo === 'folha'}<p class="nota">Descontos em folha saem junto com o salário.</p>
  {:else}<Campo rotulo="Vence no dia" bind:valor={vence} type="number" min="1" max="31" />{/if}
  {#if cartao}<Escolha rotulo="Mês desta fatura" bind:valor={mes} opcoes={meses.map(m => [m, nomeMes(m)])} />{/if}
  {#if erro}<p class="erro-form" role="alert">{erro}</p>{/if}
  <button class="botao prim largo">Salvar</button>
</form>
{#if !emUso}<div class="rodape-form"><button class="botao alerta" onclick={excluir}>Excluir (sem lançamentos)</button></div>{/if}

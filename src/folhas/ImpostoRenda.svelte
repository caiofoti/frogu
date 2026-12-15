<script>
  import * as repo from '../lib/db/repositorio.js';
  import { banco } from '../lib/db/banco.js';
  import { soma } from '../lib/dominio/calculos.js';
  import { IR_TIPOS, IR_LIMITE_EDUCACAO } from '../lib/config/app.js';
  import { brl, num } from '../lib/formato.js';
  import { baixar } from '../lib/baixar.js';
  import { mesDeHoje } from '../lib/dominio/meses.js';
  import Escolha from '../componentes/Escolha.svelte';

  const db = banco();
  const anos = [...new Set(repo.meses(db).map(m => m.slice(0, 4)).concat(mesDeHoje().slice(0, 4)))].sort();
  let ano = $state(mesDeHoje().slice(0, 4));

  const itens = $derived(repo.mensalTodos(db).filter(i => i.ir && i.mes.startsWith(ano)));
  const grupos = $derived(Object.entries(IR_TIPOS).map(([chave, nome]) => ({ nome, chave, lista: itens.filter(i => i.ir === chave) })).filter(g => g.lista.length));
  const entradas = $derived(soma(repo.meses(db).filter(m => m.startsWith(ano)).flatMap(m => repo.receitas(db, m))));

  function exportar() {
    const celula = t => `"${String(t).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
    const linhas = itens.map(i => [i.mes, IR_TIPOS[i.ir], i.descricao, i.conta, num(i.valor)].map(celula).join(';'));
    baixar('﻿' + ['Mês;Tipo;Descrição;Conta;Valor', ...linhas].join('\r\n'), `imposto-de-renda-${ano}.csv`, 'text/csv');
  }
</script>

<div class="grade-form">
  <Escolha bind:valor={ano} opcoes={anos.map(a => [a, a])} />

  <div class="numeros">
    <div><span class="rotulo">Entradas no ano</span><b class="valor">{brl(entradas)}</b></div>
    <div><span class="rotulo">Despesas dedutíveis</span><b class="valor">{brl(soma(itens))}</b></div>
  </div>

  {#each grupos as g}
    <section>
      <h3><span>{g.nome}</span><b class="valor">{brl(soma(g.lista))}</b></h3>
      {#if g.chave === 'educacao' && soma(g.lista) > IR_LIMITE_EDUCACAO}
        <p class="nota">Passa do teto de {brl(IR_LIMITE_EDUCACAO)} por pessoa. O excedente não abate.</p>
      {/if}
      <div class="lista">
        {#each g.lista as i}<div class="linha"><span class="texto"><span class="nome">{i.descricao}</span><small>{i.mes.slice(5)}/{i.mes.slice(0, 4)} · {i.conta}</small></span><b class="valor">{brl(i.valor)}</b></div>{/each}
      </div>
    </section>
  {:else}
    <p class="nota">Nada marcado em {ano}. Ao registrar um gasto, escolha o tipo em “Imposto de renda”.</p>
  {/each}

  {#if itens.length}<button class="botao largo" onclick={exportar}>Baixar lista (.csv)</button>{/if}
</div>

<style>
  h3 { display: flex; justify-content: space-between; font-size: .95rem; font-weight: 800; padding-bottom: .3rem; }
</style>

<script>
  // Gastos mês a mês, agrupados por categoria, conta ou descrição.
  import * as repo from '../lib/db/repositorio.js';
  import { banco } from '../lib/db/banco.js';
  import { soma, semFolha } from '../lib/dominio/calculos.js';
  import { nomeMes, mesDeHoje } from '../lib/dominio/meses.js';
  import { num } from '../lib/formato.js';
  import Escolha from '../componentes/Escolha.svelte';

  const db = banco(), meses = repo.meses(db).filter(m => m >= mesDeHoje()).slice(0, 6);
  const base = semFolha(repo.mensalTodos(db)).filter(i => meses.includes(i.mes));
  let linha = $state('categoria');
  const grupos = $derived(Object.entries(Object.groupBy(base, i => i[linha])).sort((a, b) => soma(b[1]) - soma(a[1])));
  const celula = v => (v ? num(v) : '·');
</script>

<Escolha bind:valor={linha} forma="segmentos" opcoes={[['categoria', 'Categoria'], ['conta', 'Conta'], ['descricao', 'Descrição']]} />
<div class="rolar">
  <table class="tabela">
    <thead><tr><th></th>{#each meses as m}<th class="n">{nomeMes(m)}</th>{/each}</tr></thead>
    <tbody>
      {#each grupos as [k, itens]}
        <tr><td>{k}</td>{#each meses as m}<td class="n">{celula(soma(itens.filter(i => i.mes === m)))}</td>{/each}</tr>
      {/each}
    </tbody>
    <tfoot><tr><th>Total</th>{#each meses as m}<th class="n">{num(soma(base.filter(i => i.mes === m)))}</th>{/each}</tr></tfoot>
  </table>
</div>

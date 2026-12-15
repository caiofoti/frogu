<script>
  // Fatura ou extrato em CSV: escolhe o destino, revisa e confirma.
  import * as repo from '../lib/db/repositorio.js';
  import { banco } from '../lib/db/banco.js';
  import { lerCsv } from '../lib/dominio/csv.js';
  import { nomeMes } from '../lib/dominio/meses.js';
  import { num } from '../lib/formato.js';
  import { app, gravar, avisar } from '../estado.svelte.js';
  import { fecharFolha } from '../folha.svelte.js';
  import Escolha from '../componentes/Escolha.svelte';
  import Vazio from '../componentes/Vazio.svelte';

  const db = banco(), contas = repo.contas(db).filter(c => c.tipo !== 'folha'), meses = repo.meses(db);
  let contaId = $state(contas[0]?.id), mes = $state(app.mes), linhas = $state(null), erro = $state('');

  async function ler(e) {
    const arquivo = e.target.files[0];
    if (!arquivo) return;
    const bytes = await arquivo.arrayBuffer();
    let texto = new TextDecoder().decode(bytes);
    if (texto.includes('�')) texto = new TextDecoder('windows-1252').decode(bytes); // bancos que não usam UTF-8
    const lidas = lerCsv(texto);
    if (!lidas.length) return (erro = 'Não reconheci despesas nesse arquivo.');
    // mesmo valor já lançado na conta e no mês conta como repetido (um para um)
    const existentes = repo.mensal(db, mes).filter(i => i.conta_id === contaId).map(i => i.valor);
    linhas = lidas.map(l => {
      const i = existentes.indexOf(l.valor);
      if (i >= 0) existentes.splice(i, 1);
      return { ...l, repetido: i >= 0, marcada: i < 0, categoria: repo.categoriaSugerida(db, l.descricao) ?? 'Outros' };
    });
  }

  async function importar() {
    const escolhidas = linhas.filter(l => l.marcada);
    if (!escolhidas.length) return (erro = 'Marque ao menos um item.');
    await gravar(d => {
      const conta = repo.registro(d, 'conta', contaId);
      for (const { repetido, marcada, categoria, data, ...l } of escolhidas) {
        const categoria_id = repo.idCategoria(d, categoria);
        const id = repo.inserir(d, 'lancamento', { ...l, conta_id: conta.id, categoria_id, inicio: mes });
        if (data && !l.parc_total) repo.inserir(d, 'movimento', { data, origem: conta.nome, descricao: l.descricao, categoria_id, tipo: 'gasto', valor: -l.valor, lancamento_id: id });
      }
    });
    app.mes = mes;
    fecharFolha();
    avisar(`${escolhidas.length} lançamentos importados`);
  }
</script>

{#if !linhas}
  <Vazio cena="puxando" texto="Fatura do cartão ou extrato em CSV." />
  <Escolha rotulo="De qual conta?" bind:valor={contaId} opcoes={contas.map(c => [c.id, c.nome])} />
  <Escolha rotulo="Mês do pagamento" bind:valor={mes} opcoes={meses.map(m => [m, nomeMes(m)])} />
  <label class="botao prim largo arquivo">Escolher arquivo<input type="file" accept=".csv,text/csv,text/plain" onchange={ler} hidden /></label>
{:else}
  <div class="lista">
    {#each linhas as l}
      <label class="linha">
        <input type="checkbox" bind:checked={l.marcada} />
        <span class="texto"><span class="nome">{l.descricao}</span>
          <small>{l.categoria}{l.parc_total ? ` · ${l.parc_ini}/${l.parc_total}` : ''}{l.repetido ? ' · já lançado' : ''}</small></span>
        <b>{num(l.valor)}</b>
      </label>
    {/each}
  </div>
  <button class="botao prim largo" onclick={importar}>Importar marcados</button>
{/if}
{#if erro}<p class="erro-form" role="alert">{erro}</p>{/if}

<style>.arquivo { text-align: center; cursor: pointer; }</style>

<script>
  // Novo gasto ou edição de um lançamento: uma vez, parcelado ou todo mês.
  import * as repo from '../lib/db/repositorio.js';
  import { banco } from '../lib/db/banco.js';
  import { mesDoPagamento } from '../lib/dominio/calculos.js';
  import { nomeMes, somarMeses } from '../lib/dominio/meses.js';
  import { hojeIso } from '../lib/servicos/projecao.js';
  import { brl, num, centavos } from '../lib/formato.js';
  import { IR_TIPOS } from '../lib/config/app.js';
  import { app, gravar, avisar } from '../estado.svelte.js';
  import { fecharFolha } from '../folha.svelte.js';
  import { novoGasto } from './abrir.js';
  import Valor from '../componentes/Valor.svelte';
  import Campo from '../componentes/Campo.svelte';
  import Escolha from '../componentes/Escolha.svelte';

  let { id = null, copiaDe = null, tipoInicial = 'avulso' } = $props();
  const db = banco(), e = id || copiaDe ? repo.lancamento(db, id ?? copiaDe) : null;
  const contas = repo.contas(db), meses = repo.meses(db), categorias = repo.categorias(db);
  const hoje = hojeIso();

  let tipo = $state(!e ? tipoInicial : e.recorrente ? 'fixo' : e.parc_total ? 'parcelado' : 'avulso');
  let valor = $state(e ? num(e.valor) : '');
  let descricao = $state(e?.descricao ?? '');
  let contaId = $state(e?.conta_id ?? contas[0]?.id);
  let categoria = $state(e?.categoria ?? '');
  let qtd = $state(e?.qtd ?? '');
  let ir = $state(e?.ir ?? '');
  let valorDe = $state('total');
  let total = $state(e?.parc_total ?? 2);
  let parcIni = $state(e?.parc_ini ?? 1);
  let data = $state(hoje);
  let paguei = $state(false);
  let inicio = $state(e?.inicio ?? '');
  let inicioManual = $state(!!e);
  let daqui = $state(false);
  let erro = $state('');
  let todasCategorias = $state(false);

  const conta = $derived(contas.find(c => c.id === contaId));
  // sem escolha manual, o mês de pagamento acompanha a conta e a data da compra
  $effect(() => { if (!inicioManual && conta) inicio = mesDoPagamento(data || hoje, conta); });
  $effect(() => { paguei = !id && conta?.tipo === 'outro'; });
  $effect(() => { if (!id && !categoria && descricao.length > 2) categoria = repo.categoriaSugerida(db, descricao) ?? ''; });

  const emAndamento = $derived(id && e && tipo !== 'avulso' && app.mes > e.inicio && (!e.fim || app.mes <= e.fim));
  const centavosValor = $derived(centavos(valor));
  const mensal = $derived(tipo === 'parcelado' && valorDe === 'total' && total > 0 ? Math.round(centavosValor / total) : centavosValor);

  async function salvar(ev) {
    ev.preventDefault();
    const parcelado = tipo === 'parcelado', ini = Number(parcIni), n = Number(total);
    if (!mensal) return (erro = 'Informe o valor.');
    if (!descricao.trim() || !categoria.trim()) return (erro = 'Preencha a descrição e a categoria.');
    if (parcelado && !(Number.isInteger(ini) && Number.isInteger(n) && ini >= 1 && ini <= n)) return (erro = 'Parcelas inválidas.');
    await gravar(d => {
      const linha = {
        conta_id: contaId, categoria_id: repo.idCategoria(d, categoria.trim()), descricao: descricao.trim(), valor: mensal, inicio,
        parc_ini: parcelado ? ini : null, parc_total: parcelado ? n : null, recorrente: tipo === 'fixo' ? 1 : 0,
        qtd: tipo === 'fixo' && Number(qtd) > 0 ? Math.trunc(Number(qtd)) : null, ir: ir || null,
      };
      if (daqui) {
        repo.atualizar(d, 'lancamento', id, { fim: somarMeses(app.mes, -1), revisar: null });
        repo.inserir(d, 'lancamento', { ...linha, inicio: app.mes, fim: e.fim });
      } else if (id) {
        repo.atualizar(d, 'lancamento', id, { ...linha, revisar: null });
        repo.sincronizarCompra(d, id);
      } else {
        const novo = repo.inserir(d, 'lancamento', linha);
        if (tipo !== 'avulso' || !data) return;
        repo.inserir(d, 'movimento', { data, origem: conta.nome, descricao: linha.descricao, categoria_id: linha.categoria_id, tipo: 'gasto', valor: -mensal, lancamento_id: novo });
        if (paguei && conta.tipo === 'outro') repo.alternarItemPago(d, novo, inicio, mensal);
      }
    });
    fecharFolha();
    if (!id && inicio !== hoje.slice(0, 7)) avisar(`Adicionado. Paga em ${nomeMes(inicio)}`);
  }

  async function excluir() {
    let copia;
    await gravar(d => { copia = repo.removerLancamento(d, id); });
    fecharFolha();
    avisar('Lançamento excluído', () => gravar(d => repo.restaurarLancamento(d, copia)));
  }
  async function encerrar() {
    const antes = e.fim, trocar = fim => gravar(d => repo.atualizar(d, 'lancamento', id, { fim }));
    await trocar(somarMeses(app.mes, -1));
    fecharFolha();
    avisar('Encerrado', () => trocar(antes));
  }
</script>

<form class="grade-form" onsubmit={salvar}>
  <Valor bind:valor autofocus={!id} />
  <Campo rotulo="O que foi?" bind:valor={descricao} required />

  <Escolha rotulo="Pagou com" bind:valor={contaId} opcoes={contas.map(c => [c.id, c.nome])} />

  <div class="grade-form">
    <span class="rotulo">Categoria</span>
    <div class="chips-linha">
      {#each todasCategorias ? categorias : categorias.slice(0, 8) as c}<button type="button" class="botao pequeno" class:prim={categoria === c} onclick={() => (categoria = c)}>{c}</button>{/each}
      {#if categorias.length > 8}<button type="button" class="ligacao" onclick={() => (todasCategorias = !todasCategorias)}>{todasCategorias ? 'menos' : 'mais'}</button>{/if}
    </div>
    <Campo rotulo="" bind:valor={categoria} placeholder="Ou escreva outra" required />
  </div>

  <Escolha forma="segmentos" bind:valor={tipo} opcoes={[['avulso', 'Uma vez'], ['parcelado', 'Parcelado'], ['fixo', 'Todo mês']]} />

  {#if tipo === 'fixo'}
    <Campo rotulo="Vezes por mês" bind:valor={qtd} type="number" min="1" placeholder="Opcional: sessões, aulas" />
    {#if centavosValor && Number(qtd) > 0}<p class="nota">{qtd} × {brl(centavosValor)} = {brl(centavosValor * qtd)} por mês</p>{/if}
  {:else if tipo === 'parcelado'}
    {#if !id}<Escolha forma="segmentos" bind:valor={valorDe} opcoes={[['total', 'Digitei o total'], ['parcela', 'Digitei a parcela']]} />{/if}
    <div class="par">
      <Campo rotulo="Nº de parcelas" bind:valor={total} type="number" min="1" />
      <Campo rotulo="Começa na parcela" bind:valor={parcIni} type="number" min="1" />
    </div>
    {#if mensal && total > 0}<p class="nota">{total}x de {brl(mensal)} · total {brl(mensal * total)}</p>{/if}
  {:else if !id}
    <Campo rotulo="Quando foi" bind:valor={data} type="date" required />
    {#if conta?.tipo === 'outro'}<label class="check-linha"><input type="checkbox" bind:checked={paguei} /> Já saiu da minha conta</label>{/if}
  {/if}

  <details open={!!id}>
    <summary>Paga em <b>{inicio ? nomeMes(inicio) : '—'}</b></summary>
    <Escolha bind:valor={inicio} opcoes={meses.map(m => [m, nomeMes(m)])} />
  </details>
  <details open={!!ir}>
    <summary>Imposto de renda{ir ? `: ${IR_TIPOS[ir]}` : ''}</summary>
    <Escolha bind:valor={ir} opcoes={[['', 'Não se aplica'], ...Object.entries(IR_TIPOS)]} />
  </details>
  {#if emAndamento && e.recorrente}<label class="check-linha"><input type="checkbox" bind:checked={daqui} /> Mudar só de {nomeMes(app.mes)} em diante</label>{/if}

  {#if erro}<p class="erro-form" role="alert">{erro}</p>{/if}
  <button class="botao prim largo">{id ? 'Salvar' : 'Adicionar'}</button>
</form>

{#if id}
  <div class="rodape-form">
    <button class="botao" onclick={() => novoGasto({ copiaDe: id })}>Duplicar</button>
    {#if emAndamento}<button class="botao" onclick={encerrar}>Encerrar em {nomeMes(somarMeses(app.mes, -1))}</button>{/if}
    <button class="botao alerta" onclick={excluir}>Excluir</button>
  </div>
{/if}

<style>
  .check-linha { display: flex; gap: .5rem; align-items: center; font-weight: 600; }
  details summary { cursor: pointer; padding: .3rem 0; }
</style>

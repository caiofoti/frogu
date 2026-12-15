<script>
  // Mês: para onde vai o que entra, conta por conta, em gavetas ou numa tabela única.
  import * as repo from '../lib/db/repositorio.js';
  import { caixaDoMes } from '../lib/servicos/sobra.js';
  import { analise } from '../lib/servicos/analise.js';
  import Leitura from '../componentes/Leitura.svelte';
  import { balanco, soma, semFolha } from '../lib/dominio/calculos.js';
  import { nomeMes, mesDeHoje } from '../lib/dominio/meses.js';
  import { brl, num } from '../lib/formato.js';
  import { app, lerBanco } from '../estado.svelte.js';
  import { editarGasto, entrada, novoGasto, importarCsv, relatorio } from '../folhas/abrir.js';
  import Cabecalho from '../componentes/Cabecalho.svelte';
  import Avatar from '../componentes/Avatar.svelte';
  import Icone from '../componentes/Icone.svelte';
  import Trilho from '../componentes/Trilho.svelte';
  import Vazio from '../componentes/Vazio.svelte';

  const db = $derived(lerBanco());
  const itens = $derived(repo.mensal(db, app.mes));
  const receitas = $derived(repo.receitas(db, app.mes));
  const b = $derived(balanco(itens, receitas));
  const gastos = $derived(semFolha(itens));
  const folha = $derived(itens.filter(i => i.conta_tipo === 'folha'));
  const falta = $derived(app.mes === mesDeHoje() && caixaDoMes(db, app.mes, 0));
  const pagas = $derived(repo.contasPagas(db, app.mes));
  const pagos = $derived(repo.itensPagos(db, app.mes));

  let busca = $state(''), vista = $state(localStorage.vistaMes ?? 'contas'), ordem = $state({ por: 'valor', cresc: false });
  $effect(() => { localStorage.vistaMes = vista; });

  const casa = i => `${i.descricao} ${i.categoria} ${i.conta}`.toLowerCase().includes(busca.trim().toLowerCase());
  const quitado = i => (i.conta_tipo === 'cartao' ? pagas.has(i.conta_id) : pagos.has(i.id));
  const contas = $derived(repo.contas(db).map(c => ({ ...c, itens: gastos.filter(i => i.conta_id === c.id && casa(i)) }))
    .filter(c => c.itens.length).map(c => ({ ...c, soma: soma(c.itens), paga: c.itens.every(quitado) }))
    .sort((a, z) => a.paga - z.paga || z.soma - a.soma));
  const maior = $derived(Math.max(1, ...contas.map(c => c.soma)));
  const plana = $derived(gastos.filter(casa).toSorted((a, z) => {
    const va = a[ordem.por], vz = z[ordem.por], r = typeof va === 'number' ? va - vz : String(va).localeCompare(String(vz));
    return ordem.cresc ? r : -r;
  }));
  const ordenar = por => { ordem = { por, cresc: ordem.por === por ? !ordem.cresc : por !== 'valor' }; };
  const detalhe = i => [i.categoria, i.parcela ? `${i.parcela}/${i.parc_total}` : i.qtd != null ? `${i.qtd} × ${num(i.unitario)}` : i.tipo === 'Fixo' ? 'fixo' : ''].filter(Boolean).join(' · ');

  const leitura = $derived(analise(db, app.mes));
  const de = tipo => soma(gastos.filter(i => i.tipo === tipo));
  const partes = $derived([['Folha', b.descontos, 'folha'], ['Parcelas', de('Parcelado'), 'parcelas'], ['Fixos', de('Fixo'), 'fixos'],
    ['Avulsos', de('Avulso'), 'avulsos'], ['Sobra', Math.max(0, b.sobra), 'sobra']].filter(([, v]) => v > 0));
  const base = $derived(Math.max(1, b.bruto, b.descontos + b.gastos));
</script>

<Cabecalho titulo="Mês" usaMes>
  {#snippet acoes()}
    <button class="botao" onclick={importarCsv}>Importar CSV</button>
    <button class="botao" onclick={relatorio}>Relatório</button>
  {/snippet}
</Cabecalho>

<div class="mes-grade">
  <section class="pedra resumo entra-sobe">
    <span class="rotulo">{b.sobra < 0 ? 'Falta' : 'Sobra'} em {nomeMes(app.mes)}</span>
    <strong class="valor" class:alerta={b.sobra < 0}>{brl(Math.abs(b.sobra))}</strong>
    {#if falta}<p>Falta pagar <b class="valor">{brl(falta.aPagar)}</b> e receber <b class="valor">{brl(falta.aReceber)}</b>.</p>{/if}
    <div class="fluxo" role="img" aria-label="Divisão do que entra no mês">
      {#each partes as [nome, v, classe], n}<i class="f-{classe}" style="flex-grow:{v / base};--n:{n}" title="{nome}: {brl(v)}"></i>{/each}
    </div>
    <ul class="legenda">
      {#each partes as [nome, v, classe]}
        <li><i class="f-{classe}"></i>{nome}<b class="valor">{brl(v)}</b><small>{b.bruto ? `${Math.round(v / b.bruto * 100)}%` : ''}</small></li>
      {/each}
    </ul>
  </section>

  <div class="coluna entra-sobe" style="--i:1">
    <section class="pedra bloco">
      <h2><span>Entradas</span><b class="valor">{brl(soma(receitas))}</b></h2>
      <div class="lista">
        {#each receitas as r}
          <button class="linha" onclick={() => entrada(r.id)}>
            <span class="avatar-moeda"><img src="/icons/objetos/cofrinho.webp" alt="" /></span>
            <span class="texto"><span class="nome">{r.descricao}</span><small>{[r.dia && `dia ${r.dia}`, r.recorrente ? 'todo mês' : 'só neste mês'].filter(Boolean).join(' · ')}</small></span>
            <b class="valor entra">{brl(r.valor)}</b>
          </button>
        {:else}<Vazio cena="entradas" texto="Nenhuma entrada neste mês." />{/each}
      </div>
      <button class="botao largo" onclick={() => entrada()}>Adicionar entrada</button>
    </section>
    {#if folha.length}
      <details class="pedra bloco">
        <summary><span class="rotulo">Descontos em folha</span> <b class="valor">{brl(soma(folha))}</b></summary>
        <div class="lista">
          {#each folha as i}<button class="linha" onclick={() => editarGasto(i.id)}><span class="texto"><span class="nome">{i.descricao}</span></span><b class="valor">{num(i.valor)}</b></button>{/each}
        </div>
      </details>
    {/if}
    {#if leitura}<Leitura dados={leitura} />{/if}
  </div>

  <section class="pedra bloco contas entra-sobe" style="--i:2">
    <h2><span>Contas do mês</span><b class="valor">{brl(soma(gastos))}</b></h2>
    <div class="ferramentas">
      <label class="busca"><Icone nome="busca" tamanho={18} /><input type="search" placeholder="Buscar por nome, categoria ou conta" bind:value={busca} aria-label="Buscar" /></label>
      <div class="vistas" role="group" aria-label="Vista">
        <button class:on={vista === 'contas'} onclick={() => (vista = 'contas')}>Por conta</button>
        <button class:on={vista === 'tabela'} onclick={() => (vista = 'tabela')}>Tabela</button>
      </div>
    </div>

    {#if vista === 'contas'}
      {#each contas as c, n (c.id)}
        <details class="gaveta" class:quitada={c.paga} open={n === 0 || !!busca}>
          <summary>
            <Avatar nome={c.nome} />
            <span class="texto"><span class="nome">{c.nome}</span>
              <small>{[c.dia_vence && `dia ${c.dia_vence}`, `${c.itens.length} ${c.itens.length === 1 ? 'item' : 'itens'}`, c.paga && 'paga'].filter(Boolean).join(' · ')}</small>
              <Trilho proporcao={c.soma / maior} /></span>
            <b class="valor">{brl(c.soma)}</b>
          </summary>
          <div class="lista">
            {#each c.itens as i}
              <button class="linha" onclick={() => editarGasto(i.id)}>
                <Avatar nome={i.descricao} categoria={i.categoria} />
                <span class="texto"><span class="nome">{i.descricao}</span><small>{detalhe(i)}</small></span>
                <b class="valor">{num(i.valor)}</b>
              </button>
            {/each}
          </div>
        </details>
      {:else}<Vazio texto={busca ? 'Nada encontrado.' : 'Nenhuma conta neste mês.'} />{/each}
    {:else}
      <div class="rolar">
        <table class="tabela cartoes">
          <thead><tr>
            {#each [['descricao', 'Item'], ['conta', 'Conta'], ['categoria', 'Categoria'], ['tipo', 'Tipo']] as [k, t]}
              <th><button class="ord" onclick={() => ordenar(k)}>{t}{ordem.por === k ? (ordem.cresc ? ' ↑' : ' ↓') : ''}</button></th>
            {/each}
            <th class="n"><button class="ord" onclick={() => ordenar('valor')}>Valor{ordem.por === 'valor' ? (ordem.cresc ? ' ↑' : ' ↓') : ''}</button></th>
          </tr></thead>
          <tbody>
            {#each plana as i (i.id)}
              <tr class="clic" onclick={() => editarGasto(i.id)} class:paga={quitado(i)}>
                <td><b>{i.descricao}</b>{#if i.parcela} <small>{i.parcela}/{i.parc_total}</small>{/if}</td>
                <td data-rotulo="Conta">{i.conta}</td><td data-rotulo="Categoria">{i.categoria}</td><td data-rotulo="Tipo">{i.tipo}</td>
                <td class="n valor"><b>{num(i.valor)}</b></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      {#if !plana.length}<Vazio texto="Nada encontrado." />{/if}
    {/if}
  </section>
</div>

<style>
  .mes-grade { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr); gap: 1.2rem; align-items: start; }
  .resumo { grid-column: 1 / -1; padding: 1.6rem 1.8rem; display: grid; gap: .5rem; }
  .resumo strong { font-size: clamp(2.4rem, 7vw, 4.4rem); font-weight: 800; letter-spacing: -.04em; line-height: 1; font-stretch: 115%; }
  .contas { grid-column: 2; grid-row: 2 / span 2; }
  .fluxo { display: flex; gap: 3px; height: 16px; margin-top: .6rem; }
  .fluxo i { border-radius: 5px; animation: aparece-f .6s var(--curva) both; animation-delay: calc(var(--n) * 70ms); transform-origin: left; min-width: 4px; }
  @keyframes aparece-f { from { transform: scaleX(0); } }
  .legenda { list-style: none; padding: 0; margin: .3rem 0 0; display: flex; flex-wrap: wrap; gap: .4rem 1.2rem; font-size: .85rem; }
  .legenda li { display: flex; align-items: center; gap: .4rem; }
  .legenda i { width: 10px; height: 10px; border-radius: 3px; display: block; }
  .f-folha { background: #8a9a8f; } .f-parcelas { background: #5aa469; } .f-fixos { background: #3f9db5; } .f-avulsos { background: var(--lanterna); } .f-sobra { background: var(--acento); }
  .avatar-moeda { width: 40px; height: 40px; display: grid; place-items: center; background: var(--pedra-2); border-radius: 12px; flex: none; }
  .avatar-moeda img { width: 28px; height: 28px; }
  details.bloco summary { display: flex; justify-content: space-between; cursor: pointer; }
  .ferramentas { display: flex; gap: .6rem; flex-wrap: wrap; }
  .busca { flex: 1; min-width: 200px; display: flex; align-items: center; gap: .5rem; padding: 0 .8rem; border: 1.5px solid var(--borda); border-radius: 12px; background: var(--fundo); color: var(--tinta2); }
  .busca input { flex: 1; font: inherit; color: var(--tinta); background: none; border: 0; padding: .6rem 0; outline: none; }
  .vistas { display: flex; background: var(--fundo); border-radius: 12px; padding: 3px; }
  .vistas button { border: 0; background: none; padding: .4rem .8rem; border-radius: 9px; font-weight: 700; font-size: .85rem; color: var(--tinta2); }
  .vistas .on { background: var(--acento); color: var(--sobre-acento); }
  .gaveta { border-top: 1.5px dashed var(--borda); padding-top: .4rem; }
  .gaveta .texto { flex: 1; min-width: 0; display: grid; gap: .15rem; }
  .gaveta summary { display: flex; align-items: center; gap: .8rem; cursor: pointer; padding: .4rem 0; list-style: none; }
  .gaveta summary::-webkit-details-marker { display: none; }
  .gaveta.quitada { opacity: .6; }
  .ord { background: none; border: 0; font: inherit; text-transform: inherit; letter-spacing: inherit; color: inherit; font-weight: 800; padding: 0; }
  tr.paga { opacity: .55; }
  @media (max-width: 900px) {
    .mes-grade { grid-template-columns: 1fr; }
    .contas { grid-column: 1; grid-row: auto; }
  }
</style>

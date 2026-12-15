<script>
  // Gastos: o ritmo do mês, para onde foi e cada compra.
  import * as repo from '../lib/db/repositorio.js';
  import { soma, gastosDoMes } from '../lib/dominio/calculos.js';
  import { mesDeHoje, somarMeses, nomeMes, diaMes, diaSemana, diasNoMes } from '../lib/dominio/meses.js';
  import { leituraGastos } from '../lib/servicos/analise.js';
  import { proximos, hojeIso } from '../lib/servicos/projecao.js';
  import { brl, num } from '../lib/formato.js';
  import { app, lerBanco } from '../estado.svelte.js';
  import { novoGasto, categorizar, teto } from '../folhas/abrir.js';
  import Cabecalho from '../componentes/Cabecalho.svelte';
  import Colunas from '../componentes/Colunas.svelte';
  import Avatar from '../componentes/Avatar.svelte';
  import Trilho from '../componentes/Trilho.svelte';
  import Vazio from '../componentes/Vazio.svelte';
  import Contar from '../componentes/Contar.svelte';
  import Sapo from '../componentes/Sapo.svelte';

  const db = $derived(lerBanco());
  const todos = $derived(repo.movimentos(db));
  const atual = $derived(gastosDoMes(todos, app.mes, hojeIso()));
  const anterior = $derived(gastosDoMes(todos, somarMeses(app.mes, -1), hojeIso()));
  const pode = $derived(app.mes === mesDeHoje() ? proximos(db).folga?.seguro.porDia : null);
  const tetos = $derived(Object.fromEntries(repo.orcamentos(db).map(o => [o.categoria, o.limite])));
  const antes = $derived(Object.fromEntries(anterior.categorias));

  const frases = $derived(leituraGastos(atual, anterior, diasNoMes(app.mes)));
  const alerta = $derived(pode != null ? atual.porDia > pode : atual.porDia > anterior.porDia && anterior.total > 0);
  const dif = $derived(atual.porDia - anterior.porDia);
  const serie = $derived(atual.serie.map(d => ({ rotulo: diaMes(d.data), valor: d.valor, dica: `${diaMes(d.data)}: ${brl(d.valor)}` })));

  const linhas = $derived(Object.entries({ ...Object.fromEntries(Object.keys(tetos).map(k => [k, 0])), ...Object.fromEntries(atual.categorias) }).sort((a, z) => z[1] - a[1]));
  const maior = $derived(Math.max(1, ...linhas.map(([, v]) => v)));
  const nota = (nome, v) => tetos[nome] ? (v > tetos[nome] ? `passou ${brl(v - tetos[nome])} do limite` : `restam ${brl(tetos[nome] - v)} de ${brl(tetos[nome])}`)
    : antes[nome] ? `mês anterior: ${brl(antes[nome])}` : '';

  const DIAS = 7;
  let tudo = $state(false);
  const dias = $derived(Object.entries(Object.groupBy(atual.itens, m => m.data)).sort((a, z) => z[0].localeCompare(a[0])));
</script>

<Cabecalho titulo="Gastos" usaMes>
  {#snippet acoes()}<button class="botao prim" onclick={() => novoGasto()}>Novo gasto</button>{/snippet}
</Cabecalho>

{#if !atual.itens.length}
  <section class="pedra bloco"><Vazio cena="gastos" texto="Nenhuma compra neste mês. Cada gasto lançado aparece aqui." />
    <button class="botao prim largo" onclick={() => novoGasto()}>Novo gasto</button></section>
{:else}
  <div class="gastos">
    <div class="duas-colunas">
    <div class="coluna">
    <section class="pedra ritmo entra-sobe">
      
      <span class="lupa"><Sapo acao="lupa" tamanho={92} /></span>
      <span class="rotulo">Gasto por dia em {nomeMes(app.mes)}</span>
      <strong class="valor" class:alerta><Contar valor={atual.porDia} /></strong>
      <p>
        {#if pode != null}{atual.porDia > pode ? 'Acima' : 'Dentro'} dos <b class="valor">{brl(pode)}</b> livres por dia (linha tracejada).
        {:else if !anterior.total}Média de {atual.dias} dias.
        {:else}<b class="valor">{brl(Math.abs(dif))}</b> por dia a {dif > 0 ? 'mais' : 'menos'} que o mês anterior.{/if}
      </p>
      <Colunas itens={serie} meta={pode ?? 0} />
      <div class="duas"><div><span class="rotulo">Total</span><b class="valor">{brl(atual.total)}</b></div><div><span class="rotulo">Miudezas até R$ 20</span><b class="valor">{brl(atual.miudezas)}</b></div></div>
    </section>

    {#if frases.length}
      <section class="pedra bloco entra-sobe" style="--i:1">
        <h2><span>O que chama atenção</span></h2>
        <ul class="frases">{#each frases as f}<li class={f.tom}>{f.texto}</li>{/each}</ul>
      </section>
    {/if}

    </div>

    <div class="coluna">
    <section class="pedra bloco entra-sobe" style="--i:1">
      <h2><span>Por categoria</span></h2>
      {#each linhas as [nome, v]}
        <button class="categoria" onclick={() => teto(nome)}>
          <Avatar nome={nome} categoria={nome} />
          <span class="texto">
            <span class="par-linha"><span class="nome">{nome}</span><b class="valor">{brl(v)}</b></span>
            <Trilho proporcao={tetos[nome] ? v / tetos[nome] : v / maior} critico={v > tetos[nome]} />
            <small class="valor">{nota(nome, v)}</small>
          </span>
        </button>
      {/each}
      <p class="nota">Toque em uma categoria para pôr um limite mensal.</p>
    </section>
    <section class="pedra bloco entra-sobe" style="--i:2">
      <h2><span>Maiores destinos</span></h2>
      <div class="lista">
        {#each atual.lugares.slice(0, 5) as [nome, v]}
          <div class="linha"><Avatar nome={nome} /><span class="texto"><span class="nome">{nome}</span></span><b class="valor">{num(v)}</b></div>
        {/each}
      </div>
    </section>
    </div>

    </div>

    <section class="pedra bloco compras entra-sobe" style="--i:3">
      <h2><span>Compras</span><small>{atual.itens.length}</small></h2>
      {#each tudo ? dias : dias.slice(0, DIAS) as [d, doDia]}
        <h3><span>{diaSemana(d)}, {diaMes(d)}</span><small class="valor">{brl(-soma(doDia))}</small></h3>
        <div class="lista">
          {#each doDia as m}
            <button class="linha" onclick={() => categorizar(m.id)}>
              <Avatar nome={m.descricao} categoria={m.categoria} />
              <span class="texto"><span class="nome">{m.descricao}</span><small>{m.categoria} · {m.origem}</small></span>
              <b class="valor">{num(-m.valor)}</b>
            </button>
          {/each}
        </div>
      {/each}
      {#if dias.length > DIAS}<button class="botao largo" onclick={() => (tudo = !tudo)}>{tudo ? 'Mostrar menos' : `Mostrar mais ${dias.length - DIAS} dias`}</button>{/if}
    </section>
  </div>
{/if}

<style>
  .gastos { display: grid; gap: 1.2rem; }
  .ritmo { position: relative; padding: 1.6rem 1.8rem; display: grid; gap: .5rem; overflow: hidden;
    background: radial-gradient(120% 120% at 20% 0%, color-mix(in srgb, var(--folha) 55%, var(--pedra)), var(--folha-escura)); color: #f3ffe0; }
  .ritmo .rotulo { color: #d5ebb8; }
  .ritmo strong { font-size: clamp(2.4rem, 7vw, 4.2rem); font-weight: 800; letter-spacing: -.04em; line-height: 1; font-stretch: 115%; }
  .ritmo p { max-width: 38ch; }
  .lupa { position: absolute; right: 1rem; top: .6rem; }
  .duas { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-top: .6rem; }
  .duas b { display: block; font-size: 1.3rem; }
  .categoria { display: flex; gap: .8rem; align-items: center; width: 100%; background: none; border: 0; text-align: left; padding: .4rem 0; }
  .categoria:hover .nome { color: var(--acento); }
  .categoria .texto { flex: 1; display: grid; gap: .25rem; min-width: 0; }
  .par-linha { display: flex; justify-content: space-between; gap: .5rem; }
  h3 { display: flex; justify-content: space-between; font-size: .95rem; margin-top: .4rem; }
  .duas-colunas { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.2rem; align-items: start; }
  .frases { list-style: none; margin: 0; padding: 0; display: grid; gap: .5rem; }
  .frases li { padding: .6rem .8rem; background: var(--fundo); border-radius: 4px 12px 12px 4px; border-left: 3px solid var(--borda); font-size: .9rem; }
  .frases .bom { border-left-color: var(--entra); }
  .frases .atencao { border-left-color: var(--lanterna); }
  @media (max-width: 900px) { .lupa { width: 64px; } .duas-colunas { grid-template-columns: 1fr; } }
</style>

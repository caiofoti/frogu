<script>
  import * as repo from '../lib/db/repositorio.js';
  import { proximos } from '../lib/servicos/projecao.js';
  import { soma } from '../lib/dominio/calculos.js';
  import { diasEntre } from '../lib/dominio/agenda.js';
  import { diaMes, diaSemana, somarDias } from '../lib/dominio/meses.js';
  import { DIAS_VISIVEIS_AGENDA, DIAS_SALDO_VALIDO, DIAS_ENTRE_BACKUPS, MINIMO_PARA_BACKUP } from '../lib/config/app.js';
  import { carregarExemplo } from '../lib/db/exemplo.js';
  import { brl, num } from '../lib/formato.js';
  import { lerBanco, gravar } from '../estado.svelte.js';
  import { saldo, entrada as novaEntrada, novaConta, editarGasto, conta as abrirConta, transferir, modelos, novoGasto, reserva, relatorio } from '../folhas/abrir.js';
  import { alicerces } from '../lib/servicos/alicerces.js';
  import { iniciarTour } from '../tour.js';
  import Vazio from '../componentes/Vazio.svelte';
  import { pagarCartao, pagarItem, receber, ajustarQuantidade } from '../acoes.js';
  import Sapo from '../componentes/Sapo.svelte';
  import Avatar from '../componentes/Avatar.svelte';
  import Icone from '../componentes/Icone.svelte';
  import Contar from '../componentes/Contar.svelte';
  import VitoriaRegia from '../componentes/VitoriaRegia.svelte';

  const p = $derived(proximos(lerBanco()));
  const reservas = $derived(repo.reservas(lerBanco()));
  const cartoes = $derived(p.contas.filter(c => c.tipo === 'cartao').map(c => ({ c, r: repo.retratoLimite(lerBanco(), c.id) })));
  const gastoHoje = $derived(-soma(repo.movimentos(lerBanco()).filter(m => m.tipo === 'gasto' && m.data === p.hoje)));
  const entrada = $derived(p.eventos.find(e => e.tipo === 'entrada' && !e.atrasado));
  const saldoVelho = $derived(p.saldo && diasEntre(p.saldo.data, p.hoje) > DIAS_SALDO_VALIDO);

  let tudo = $state(false);
  const limite = $derived(somarDias(p.hoje, DIAS_VISIVEIS_AGENDA));
  const visiveis = $derived(tudo ? p.eventos : p.eventos.filter(e => e.data <= limite));
  const dias = $derived(Object.entries(Object.groupBy(visiveis, e => e.data)));

  const folga = $derived(p.folga);
  const porDia = $derived(folga?.seguro.porDia ?? 0);
  const quando = data => { const n = diasEntre(p.hoje, data); return n < 0 ? 'atrasado' : n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `em ${n} dias`; };
  const acaoDe = e => e.tipo === 'entrada' ? () => receber(e.id, e.mes) : e.tipo === 'cartao' ? () => pagarCartao(e.id, e.mes) : () => pagarItem(e.id, e.mes);

  const marcados = $derived(repo.marcados(lerBanco()));
  let verMarcados = $state(false);
  const desfazerMarca = m => gravar(db => repo.desmarcar(db, m));

  const vazioTotal = $derived(!repo.lancamentos(lerBanco()).length && !repo.meses(lerBanco()).some(m => repo.receitas(lerBanco(), m).length));

  const passos = $derived(alicerces(lerBanco()));
  const feitos = $derived(passos.filter(x => x.ok).length);
  let fechados = $state(localStorage.passosFechados === '1');
  const irPara = { saldo, entrada: () => novaEntrada(), fixos: () => novoGasto({ tipoInicial: 'fixo' }), limites: () => { app.tela = 'gastos'; }, reserva: () => reserva(), backup: transferir };

  /** Só o que muda uma decisão; sem nada disso, o bloco some. */
  const avisos = $derived.by(() => {
    const db = lerBanco(), lista = [];
    const atrasados = p.eventos.filter(e => e.atrasado && e.tipo !== 'entrada');
    if (atrasados.length) lista.push({ texto: `${atrasados.length} em atraso`, detalhe: brl(-soma(atrasados)) });
    const vermelho = p.eventos.find(e => e.saldo < 0);
    if (vermelho) lista.push({ texto: `Falta dinheiro em ${diaMes(vermelho.data)}`, detalhe: `saldo previsto ${brl(vermelho.saldo)}` });
    for (const c of p.contas) {
      const r = c.tipo === 'cartao' && repo.retratoLimite(db, c.id);
      if (r && r.limite_disponivel <= 0) lista.push({ texto: `${c.nome} sem limite`, detalhe: 'evite novas compras nele', acao: () => abrirConta(c.id) });
    }
    const ultimo = localStorage.ultimoBackup;
    if (repo.lancamentos(db).length >= MINIMO_PARA_BACKUP && (!ultimo || diasEntre(ultimo, p.hoje) > DIAS_ENTRE_BACKUPS))
      lista.push({ texto: 'Faça um backup', detalhe: 'seus dados só existem neste aparelho', acao: transferir });
    for (const l of repo.pendencias(db)) lista.push({ texto: l.descricao, detalhe: l.revisar, acao: () => editarGasto(l.id) });
    return lista;
  });
</script>

{#if vazioTotal}
  <section class="pedra boas entra-sobe">
    <Sapo acao="parado" tamanho={140} />
    <h2>Bem-vindo ao Frogu</h2>
    <p>Seu controle financeiro, com dados só neste aparelho.</p>
    <ol class="passos">
      <li><b>Saldo</b><span>quanto você tem agora</span></li>
      <li><b>Entradas</b><span>salário e outros ganhos</span></li>
      <li><b>Contas</b><span>cartões, parcelas e gastos fixos</span></li>
      <li><b>Resultado</b><span>quanto pode gastar por dia</span></li>
    </ol>
    <div class="chips-linha centro"><button class="botao prim" onclick={saldo}>Começar pelo saldo</button><button class="botao" onclick={() => novaEntrada()}>Adicionar entrada</button><button class="botao" onclick={novaConta}>Adicionar cartão</button></div>
    <div class="chips-linha centro"><button class="botao" onclick={modelos}>Começar com um modelo</button></div>
    <div class="chips-linha centro"><button class="ligacao" onclick={iniciarTour}>Fazer a visita guiada</button><button class="ligacao" onclick={transferir}>Trazer dados de outro aparelho</button><button class="ligacao" onclick={() => gravar(d => carregarExemplo(d))}>Ver com exemplo</button></div>
  </section>
{:else}
<div class="hoje">
  <section class="hero entra-sobe" style="--i:0">
    <VitoriaRegia>
      <span class="rotulo">Livre para gastar por dia</span>
      {#if folga}
        <strong class="valor"><Contar valor={porDia} /></strong>
        <p>
          {#if folga.depois && folga.agora.porDia <= folga.seguro.porDia}
            Depois que entrar dinheiro em {diaMes(folga.entrada)}, a média sobe para <b class="valor">{brl(folga.depois.porDia)}</b>.
          {:else if !folga.depois}Nenhuma entrada prevista depois disso.
          {:else}Nesse ritmo faltaria depois de {diaMes(folga.entrada)}.{/if}
        </p>
        {#if gastoHoje}
          <div class="trilho" class:estourou={gastoHoje > porDia}><i style="width:{Math.min(100, porDia ? gastoHoje / porDia * 100 : 100)}%"></i></div>
          <small class="valor">Hoje: {brl(gastoHoje)}{gastoHoje > porDia ? `, ${brl(gastoHoje - porDia)} acima` : `, restam ${brl(porDia - gastoHoje)}`}</small>
        {/if}
      {:else}
        <strong>R$ —</strong>
        <p>Informe quanto tem na conta para saber quanto pode gastar.</p>
        <button class="botao" onclick={saldo}>Informar saldo</button>
      {/if}
    </VitoriaRegia>
    <div class="sapo-lugar"><Sapo acao={folga && !porDia ? 'preocupado' : 'parado'} tamanho={150} /></div>
  </section>

  <section class="numeros entra-sobe" style="--i:1">
    <button class="pedra clicavel" onclick={saldo}>
      <span class="rotulo">Na conta</span>
      <b class="valor" class:alerta={p.saldo?.valor < 0}>{p.saldo ? brl(p.saldo.valor) : '—'}</b>
      {#if p.saldo}<small>em {diaMes(p.saldo.data)}{#if saldoVelho} · <em>toque para conferir</em>{/if}</small>{/if}
    </button>
    <div class="pedra">
      <span class="rotulo">{entrada ? `Entra ${diaMes(entrada.data)}` : 'Entradas'}</span>
      <b class="valor entra">{entrada ? brl(entrada.valor) : 'nenhuma'}</b>
    </div>
    {#each reservas as r}
      <div class="pedra">
        <span class="rotulo">{r.nome}</span>
        <b class="valor">{brl(r.valor)}</b>
        <small>guardado</small>
      </div>
    {/each}
  </section>

  <section class="agenda entra-sobe" style="--i:2">
    <h2 class="rotulo">Agenda</h2>
    {#if !p.eventos.length}
      <div class="pedra vazio"><Sapo acao="dormindo" tamanho={90} /><p>Nada pendente nos próximos meses.</p></div>
    {/if}
    {#each dias as [data, doDia]}
      <h3 class:atrasado={doDia[0].atrasado}>{diaSemana(data)}, {diaMes(data)} <small>{quando(data)}</small></h3>
      <ul class="pedra">
        {#each doDia as e}
          <li>
            <button class="check" onclick={acaoDe(e)} aria-label={e.tipo === 'entrada' ? 'Marcar como recebido' : 'Marcar como paga'}><Icone nome="ok" tamanho={16} /></button>
            {#if e.tipo === 'entrada'}<span class="avatar-moeda"><img src="/icons/objetos/cofrinho.webp" alt="" /></span>{:else}<Avatar nome={e.nome} categoria={e.item?.categoria} />{/if}
            <div class="texto">
              <span>{e.tipo === 'cartao' ? `Fatura ${e.nome}` : e.nome}</span>
              <small>
                {#if e.tipo === 'cartao'}{e.itens} {e.itens === 1 ? 'compra' : 'compras'}
                {:else if e.tipo === 'item'}{e.conta}{#if e.item.parcela} · {e.item.parcela}/{e.item.parc_total}{/if}
                {:else if e.liquido}líquido, sem os descontos em folha{/if}
              </small>
              {#if e.tipo === 'item' && e.item.qtd != null}
                <span class="contador">
                  <button onclick={() => ajustarQuantidade(e.id, e.mes, -1)} disabled={e.item.qtd <= 0} aria-label="Uma a menos">−</button>
                  <span>{e.item.qtd} × {brl(e.item.unitario)}</span>
                  <button onclick={() => ajustarQuantidade(e.id, e.mes, 1)} aria-label="Uma a mais">+</button>
                </span>
              {/if}
            </div>
            <div class="valores">
              <b class="valor" class:entra={e.tipo === 'entrada'}>{e.tipo === 'entrada' ? '+' : ''}{num(e.valor)}</b>
              {#if e.saldo != null}<small class="valor" class:alerta={e.saldo < 0}>fica {num(e.saldo)}</small>{/if}
            </div>
          </li>
        {/each}
      </ul>
    {/each}
    {#if p.eventos.length > visiveis.length || tudo}
      <button class="botao largo" onclick={() => (tudo = !tudo)}>{tudo ? 'Mostrar menos' : `Mostrar mais ${p.eventos.length - visiveis.length}`}</button>
    {/if}
    {#if marcados.length}
      <button class="ligacao" onclick={() => (verMarcados = !verMarcados)}>{verMarcados ? 'Esconder marcados' : `Ver o que já foi marcado (${marcados.length})`}</button>
      {#if verMarcados}
        <ul class="pedra marcados">
          {#each marcados as m (m.tipo + m.id + m.mes)}
            <li>
              <span class="texto"><span>{m.nome}</span><small>{m.tipo === 'entrada' ? 'recebido' : 'pago'} · {m.mes.slice(5)}/{m.mes.slice(2, 4)}{#if !m.valor} · já estava no saldo{/if}</small></span>
              <b class="valor">{m.valor ? num(m.valor) : ''}</b>
              <button class="botao" onclick={() => desfazerMarca(m)}>Desmarcar</button>
            </li>
          {/each}
        </ul>
      {/if}
    {/if}
  </section>

  {#if cartoes.length || avisos.length}
    <aside class="cartoes entra-sobe" style="--i:3">
      {#if !fechados && feitos < passos.length}
        <h2 class="rotulo">Primeiros passos · {feitos} de {passos.length}</h2>
        <div class="pedra avisos passos-lista">
          {#each passos as x}
            <button class="linha" class:feito={x.ok} onclick={irPara[x.id]}><span class="marca">{x.ok ? '✓' : ''}</span><span class="texto"><span class="nome">{x.titulo}</span></span></button>
          {/each}
          <div class="linha"><button class="ligacao" onclick={modelos}>Usar um modelo</button><button class="ligacao" onclick={() => { fechados = true; localStorage.passosFechados = '1'; }}>Dispensar</button></div>
        </div>
      {/if}
      {#if avisos.length}
        <h2 class="rotulo">Atenção</h2>
        <div class="pedra avisos">
          {#each avisos as a}
            <button class="linha" onclick={a.acao}><span class="texto"><span class="nome">{a.texto}</span><small>{a.detalhe}</small></span></button>
          {/each}
        </div>
      {/if}
      {#if cartoes.length}<h2 class="rotulo">Cartões</h2>{/if}
      {#each cartoes as { c, r }}
        {@const uso = r && c.limite_total ? 1 - r.limite_disponivel / c.limite_total : null}
        <button class="plastico pedra" onclick={() => fatura(c.id, p.hoje.slice(0, 7))}>
          <div class="quem"><Avatar nome={c.nome} /><b>{c.nome}</b></div>
          {#if uso != null}
            <div class="trilho" class:estourou={r.limite_disponivel <= 0}><i style="width:{Math.min(100, Math.max(0, uso * 100))}%"></i></div>
            <small class="valor">{r.limite_disponivel <= 0 ? 'Sem limite' : `${brl(r.limite_disponivel)} livres de ${brl(c.limite_total)}`}</small>
          {:else}<small>Limite não informado</small>{/if}
        </button>
      {/each}
    </aside>
  {/if}
</div>
{/if}

<style>
  .hoje { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: 1.4rem 2rem; align-items: start; }
  .hero { grid-column: 1 / -1; display: flex; align-items: flex-end; }
  /* o número principal mora numa vitória-régia */
  .hero :global(.rotulo), .hero :global(small), .hero :global(p) { color: #e8f6d2; }
  .hero :global(strong) { font-size: clamp(2.2rem, 9.4cqw, 5.2rem); font-weight: 800; line-height: 1.05; letter-spacing: -.035em; white-space: nowrap; }
  .hero :global(p) { font-size: clamp(.8rem, 2.6cqw, 1.05rem); max-width: 36ch; line-height: 1.35; }
  .hero :global(small) { font-size: clamp(.72rem, 2.1cqw, .85rem); }
  .sapo-lugar { margin: 0 0 14% -9rem; position: relative; z-index: 2; }
  .trilho { height: 9px; border-radius: 9px; background: #0004; overflow: hidden; margin-top: .4rem; }
  .trilho i { display: block; height: 100%; background: var(--lanterna); border-radius: inherit; transition: width .8s var(--curva); }
  .trilho.estourou i { background: var(--perigo); }

  .numeros { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1rem; }
  .numeros .pedra { padding: 1rem 1.2rem; display: grid; gap: .1rem; }
  .numeros b { font-size: 1.55rem; font-weight: 800; letter-spacing: -.02em; }
  small { color: var(--tinta2); }
  .alerta { color: var(--perigo); }
  .entra { color: var(--entra); }

  .agenda { display: grid; gap: .7rem; }
  h3 { font-size: 1rem; font-weight: 800; margin-top: .6rem; }
  h3 small { font-weight: 600; margin-left: .4rem; }
  h3.atrasado { color: var(--perigo); }
  ul { list-style: none; margin: 0; padding: .3rem 0; }
  li { display: flex; align-items: center; gap: .8rem; padding: .7rem 1rem; position: relative; z-index: 1; }
  li + li { border-top: 1px dashed var(--borda); }
  .texto { flex: 1; min-width: 0; display: grid; }
  .texto > span:first-child { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .valores { display: grid; justify-items: end; }
  .avatar-moeda { width: 40px; height: 40px; display: grid; place-items: center; background: var(--pedra-2); border-radius: 12px; flex: none; }
  .avatar-moeda img { width: 28px; height: 28px; }
  .check {
    width: 28px; height: 28px; border-radius: 50%; border: 2px solid var(--borda); background: none; color: transparent; display: grid; place-items: center; flex: none;
    transition: all .2s var(--curva);
  }
  .check:hover { border-color: var(--acento); color: var(--acento); transform: scale(1.12); }
  .contador { display: inline-flex; align-items: center; gap: .4rem; font-size: .8rem; margin-top: .2rem; }
  .contador button { width: 24px; height: 24px; border-radius: 50%; border: 1.5px solid var(--borda); background: var(--pedra-2); font-weight: 800; }
  .largo { width: 100%; }
  .marcados { list-style: none; margin: 0; padding: .4rem .8rem; display: grid; }
  .marcados li { display: flex; align-items: center; gap: .8rem; padding: .5rem 0; border-bottom: 1px dashed var(--borda); }
  .marcados li:last-child { border: 0; }
  .marcados .texto { flex: 1; display: grid; min-width: 0; }
  .marcados small { color: var(--tinta2); }
  .vazio { display: grid; justify-items: center; padding: 2rem; gap: .5rem; }

  .cartoes { display: grid; gap: .8rem; position: sticky; top: 1.4rem; }
  .plastico { padding: 1rem 1.2rem; display: grid; gap: .5rem; text-align: left; font: inherit; color: inherit; width: 100%; }
  .avisos { padding: .3rem 1rem; }
  .avisos .linha { text-align: left; font: inherit; color: inherit; }
  .clicavel { text-align: left; font: inherit; color: inherit; cursor: pointer; transition: transform .15s var(--curva), border-color .15s; }
  .clicavel:hover { border-color: var(--acento); transform: translateY(-2px); }
  .boas { display: grid; justify-items: center; text-align: center; gap: .8rem; padding: 3rem 1.5rem; max-width: 640px; margin: 2rem auto; }
  .boas p { color: var(--tinta2); max-width: 46ch; }
  .passos { list-style: none; padding: 0; margin: .4rem 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: .6rem; width: 100%; counter-reset: p; }
  .passos li { counter-increment: p; display: grid; gap: .15rem; padding: .7rem; background: var(--fundo); border-radius: 14px; text-align: left; font-size: .85rem; }
  .passos li::before { content: counter(p); color: var(--acento); font-weight: 800; }
  .passos span { color: var(--tinta2); }
  .centro { justify-content: center; }
  .passos-lista .marca { width: 22px; height: 22px; border-radius: 50%; border: 2px solid var(--borda); display: grid; place-items: center; font-size: .75rem; font-weight: 800; flex: none; }
  .passos-lista .feito .marca { background: var(--acento); border-color: transparent; color: var(--sobre-acento); }
  .passos-lista .feito .nome { color: var(--tinta2); text-decoration: line-through; }
  .passos-lista div.linha { justify-content: space-between; }
  .plastico .trilho { background: var(--borda); margin: 0; }
  .quem { display: flex; align-items: center; gap: .7rem; }

  @media (max-width: 900px) {
    .hoje { grid-template-columns: 1fr; }
    .hero { flex-direction: column-reverse; align-items: center; text-align: center; }
    .sapo-lugar { margin: 0 0 -3rem; }
    .cartoes { position: static; }
  }
</style>

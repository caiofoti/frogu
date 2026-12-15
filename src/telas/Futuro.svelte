<script>
  // Futuro: como os próximos meses se comportam, quando as parcelas acabam e se cabe uma compra.
  import * as repo from '../lib/db/repositorio.js';
  import { semFolha, soma, balanco, parcelasAbertas, planoObjetivo, simularCompra } from '../lib/dominio/calculos.js';
  import { nomeMes, mesCurto, mesDeHoje, deIndice, somarMeses } from '../lib/dominio/meses.js';
  import { sobras, proximos } from '../lib/servicos/projecao.js';
  import { caixaDoMes } from '../lib/servicos/sobra.js';
  import { MESES_RESERVA } from '../lib/config/app.js';
  import { brl, num, centavos } from '../lib/formato.js';
  import { app, lerBanco, gravar } from '../estado.svelte.js';
  import { editarGasto, objetivo, pivo } from '../folhas/abrir.js';
  import Cabecalho from '../componentes/Cabecalho.svelte';
  import Sapo from '../componentes/Sapo.svelte';
  import Pilhas from '../componentes/Pilhas.svelte';
  import Avatar from '../componentes/Avatar.svelte';
  import Trilho from '../componentes/Trilho.svelte';
  import Vazio from '../componentes/Vazio.svelte';
  import Escolha from '../componentes/Escolha.svelte';
  import Campo from '../componentes/Campo.svelte';

  const db = $derived(lerBanco());
  const todos = $derived(repo.meses(db));
  const lista = $derived(todos.filter(m => m >= mesDeHoje()).length ? todos.filter(m => m >= mesDeHoje()) : todos);

  /** O mês corrente mostra só o que falta: quanto há, o que ainda entra e o que ainda sai. */
  function linhaDoMes(mes) {
    const itens = repo.mensal(db, mes), b = balanco(itens, repo.receitas(db, mes)), s = repo.saldo(db);
    const base = { mes, itens, liquido: b.liquido, entra: b.liquido, sai: b.gastos, sobra: b.sobra, atual: false };
    if (mes !== mesDeHoje() || !s) return base;
    const p = caixaDoMes(db, mes, s.valor);
    return { ...base, entra: p.aReceber, sai: p.aPagar, sobra: p.previsto, atual: true };
  }
  const dados = $derived(lista.map(linhaDoMes));
  const vazio = $derived(!dados.some(d => d.liquido || d.itens.length));
  const pilhas = $derived(dados.slice(0, 12).map(d => ({ mes: d.mes, rotulo: mesCurto(d.mes), titulo: nomeMes(d.mes), entra: d.liquido, contas: soma(semFolha(d.itens)) })));
  const linhas = $derived.by(() => { let acc = 0; return dados.map(d => ({ ...d, acumulado: (acc = d.atual ? d.sobra : acc + d.sobra) })); });
  const pior = $derived(dados.filter(d => !d.atual).reduce((p, d) => (!p || d.sobra < p.sobra ? d : p), null));

  const abertas = $derived(parcelasAbertas(repo.lancamentos(db), mesDeHoje()));
  const grupos = $derived(Object.entries(Object.groupBy(abertas, l => deIndice(l.fim))));
  const fixos = $derived(semFolha(repo.mensal(db, mesDeHoje())).filter(i => i.tipo === 'Fixo'));
  const objetivos = $derived(repo.objetivos(db));

  // quantos meses de contas o caixa previsto pagaria se a renda parasse
  const folego = $derived.by(() => {
    const [atual, ...futuros] = dados, media = soma(futuros.slice(0, 3).map(d => ({ valor: soma(semFolha(d.itens)) }))) / Math.max(1, Math.min(3, futuros.length));
    return atual?.atual && media ? { meses: Math.max(0, atual.sobra / media), alvo: Math.round(media * MESES_RESERVA) } : null;
  });
  const criarReserva = () => gravar(d => repo.inserir(d, 'objetivo', { nome: 'Reserva', alvo: folego.alvo, guardado: 0, prazo: somarMeses(mesDeHoje(), 12) }));

  // "Posso comprar?"
  let totalSim = $state(''), parcelasSim = $state(1), inicioSim = $state('');
  const base = $derived(sobras(db, todos));
  const porDia = $derived(proximos(db).folga?.seguro.porDia);
  const sim = $derived.by(() => {
    const t = centavos(totalSim), n = Number(parcelasSim);
    if (!t || !Number.isInteger(n) || n < 1) return null;
    const r = simularCompra(base, t, n, inicioSim || lista[1] || lista[0]);
    return { ...r, n, t, dias: porDia ? Math.ceil(t / porDia) : 0 };
  });
</script>

<Cabecalho titulo="Próximos meses" />

{#if vazio}
  <section class="pedra bloco"><Vazio acao="pensando" texto="Lance o salário e as contas para ver os próximos meses." /></section>
{:else}
  <div class="futuro">
    <section class="pedra bloco entra-sobe">
      <h2><span>Quanto do que entra já tem destino</span></h2>
      <Pilhas meses={pilhas} aoEscolher={m => { app.mes = m; app.tela = 'mes'; }} />
    </section>

    <div class="alvenaria">
    <section class="pedra bloco entra-sobe" style="--i:1">
      <h2><span>Mês a mês</span><button class="botao pequeno" onclick={pivo}>Por categoria</button></h2>
      {#if pior}<p class="destaque-linha">Mês mais apertado pela frente: <b>{nomeMes(pior.mes)}</b>, sobra <b class="valor" class:alerta={pior.sobra < 0}>{brl(pior.sobra)}</b>.</p>{/if}
      <div class="rolar">
        <table class="tabela">
          <thead><tr><th>Mês</th><th class="n">Entra</th><th class="n">Sai</th><th class="n">Sobra</th><th class="n">{dados[0]?.atual ? 'Em caixa' : 'Somado'}</th></tr></thead>
          <tbody>
            {#each linhas as d}
              <tr class="clic" onclick={() => { app.mes = d.mes; app.tela = 'mes'; }}>
                <td><b>{nomeMes(d.mes)}</b>{#if d.atual}<br /><small>o que falta</small>{/if}</td>
                <td class="n valor">{num(d.entra)}</td><td class="n valor">{num(d.sai)}</td>
                <td class="n valor" class:alerta={d.sobra < 0}><b>{d.atual ? '·' : num(d.sobra)}</b></td>
                <td class="n valor" class:alerta={d.acumulado < 0}>{num(d.acumulado)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </section>

    <section class="pedra bloco entra-sobe" style="--i:2">
      <h2><span>Posso comprar?</span><Sapo acao="pensando" tamanho={56} /></h2>
      <div class="par"><Campo rotulo="Valor total" bind:valor={totalSim} inputmode="decimal" placeholder="0,00" /><Campo rotulo="Parcelas" bind:valor={parcelasSim} type="number" min="1" max="48" /></div>
      <Escolha rotulo="1º pagamento" bind:valor={inicioSim} opcoes={lista.map(m => [m, nomeMes(m)])} />
      {#if sim}
        <p class="veredito" class:nao={sim.negativos} aria-live="polite">
          <strong>{sim.negativos ? `Não cabe: ${sim.negativos} mês(es) no vermelho.` : 'Cabe.'}</strong>
          {sim.n}x de <b>{brl(sim.valor)}</b>. Pior mês: {nomeMes(sim.pior.mes)}, sobraria {brl(sim.pior.sobra)}.
          {#if sim.dias}Custa o mesmo que <b>{sim.dias} {sim.dias === 1 ? 'dia' : 'dias'}</b> do seu limite diário.{/if}
          {#if sim.foraDoPeriodo} {sim.foraDoPeriodo} parcela(s) ficam fora do período.{/if}
        </p>
      {/if}
    </section>

    <section class="pedra bloco entra-sobe" style="--i:3">
      <h2><span>Objetivos</span><button class="botao pequeno" onclick={() => objetivo()}>Novo</button></h2>
      {#if folego}
        <p class="destaque-linha">Se a renda parasse, o caixa pagaria <b class="valor">{folego.meses.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}</b> {folego.meses < 2 ? 'mês' : 'meses'} de contas.</p>
        {#if !objetivos.some(o => o.nome === 'Reserva')}<button class="botao pequeno" onclick={criarReserva}>Criar reserva de {MESES_RESERVA} meses</button>{/if}
      {/if}
      {#each objetivos as o}
        {@const p = planoObjetivo(o, mesDeHoje())}
        <button class="obj" onclick={() => objetivo(o.id)}>
          <span class="par-linha"><span>{o.nome}</span><b class="valor">{brl(o.guardado)} <small>de {brl(o.alvo)}</small></b></span>
          <Trilho proporcao={p.proporcao} critico={p.vencido} />
          <small class="valor">{!p.falta ? 'concluído' : p.vencido ? `prazo vencido, faltam ${brl(p.falta)}` : `${brl(p.porMes)} por mês até ${nomeMes(o.prazo)}`}</small>
        </button>
      {:else}<p class="nota">Uma reserva, uma viagem, uma compra à vista.</p>{/each}
    </section>

    <section class="pedra bloco entra-sobe" style="--i:4">
      <h2><span>Parcelas</span></h2>
      {#if !abertas.length}<Vazio acao="feliz" texto="Nenhum parcelamento em aberto." />
      {:else}
        <div class="numeros">
          <div><span class="rotulo">Falta pagar</span><b class="valor">{brl(abertas.reduce((t, l) => t + l.saldo, 0))}</b></div>
          <div><span class="rotulo">Por mês hoje</span><b class="valor">{brl(soma(abertas))}</b></div>
          <div><span class="rotulo">Última em</span><b>{nomeMes(deIndice(abertas.at(-1).fim))}</b></div>
        </div>
        {#each grupos as [fim, itens]}
          <h3><span>Acaba em {nomeMes(fim)}</span><small class="valor">libera {brl(soma(itens))}/mês</small></h3>
          <div class="lista">
            {#each itens as l}
              <button class="linha" onclick={() => editarGasto(l.id)}>
                <Avatar nome={l.descricao} categoria={l.categoria ?? 'Outros'} />
                <span class="texto"><span class="nome">{l.descricao}</span>
                  <small>{l.conta_tipo === 'folha' ? 'em folha · ' : ''}{l.pagas}/{l.parc_total} pagas · {num(l.valor)}/mês</small><Trilho proporcao={l.pagas / l.parc_total} /></span>
                <b class="valor">{num(l.saldo)}</b>
              </button>
            {/each}
          </div>
        {/each}
      {/if}
    </section>

    {#if fixos.length}
      <section class="pedra bloco entra-sobe" style="--i:5">
        <h2><span>Recorrentes</span><b class="valor">{brl(soma(fixos))}</b></h2>
        <div class="lista">
          {#each fixos as i}
            <button class="linha" onclick={() => editarGasto(i.id)}><Avatar nome={i.descricao} categoria={i.categoria} /><span class="texto"><span class="nome">{i.descricao}</span><small>{i.categoria}</small></span><b class="valor">{num(i.valor)}</b></button>
          {/each}
        </div>
        <p class="nota valor">{brl(soma(fixos) * 12)} por ano.</p>
      </section>
    {/if}
    </div>
  </div>
{/if}

<style>
  .futuro { display: grid; gap: 1.2rem; }
  .mini { width: 48px; margin: -.6rem 0; }
  .veredito { padding: .7rem .9rem; border-left: 3px solid var(--acento); background: var(--fundo); border-radius: 4px 12px 12px 4px; }
  .veredito.nao { border-color: var(--perigo); }
  .obj { display: grid; gap: .3rem; width: 100%; text-align: left; background: none; border: 0; padding: .4rem 0; }
  .par-linha { display: flex; justify-content: space-between; gap: .5rem; }
  h3 { display: flex; justify-content: space-between; font-size: .95rem; margin-top: .4rem; }
</style>

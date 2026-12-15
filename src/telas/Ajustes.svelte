<script>
  // Ajustes: contas, reservas, aparência, relatório e seus dados.
  import * as repo from '../lib/db/repositorio.js';
  import { apagarTudo } from '../lib/db/banco.js';
  import { TIPOS_CONTA } from '../lib/config/app.js';
  import { vencimentos, baixarLembretes, baixarPlanilha, baixarCsv } from '../lib/dados.js';
  import { ativo } from '../lib/cofre.js';
  import { brl } from '../lib/formato.js';
  import { app, lerBanco, avisar } from '../estado.svelte.js';
  import { tema, aplicarTema, PALETAS } from '../tema.svelte.js';
  import { iniciarTour } from '../tour.js';
  import { conta, novaConta, reserva, relatorio, saldo, transferir, senha, impostoRenda } from '../folhas/abrir.js';
  import Cabecalho from '../componentes/Cabecalho.svelte';
  import Avatar from '../componentes/Avatar.svelte';

  const db = $derived(lerBanco());
  const contas = $derived(repo.contas(db));
  const reservas = $derived(repo.reservas(db));
  const s = $derived(repo.saldo(db));

  const cofreAtivo = $derived((app.versao, ativo()));
  let instalar = $state(null);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; });

  function lembretes() {
    const lista = vencimentos(db);
    if (lista.length) baixarLembretes(lista); else avisar('Nenhum vencimento em aberto');
  }
  async function apagar() {
    if (!confirm('Apagar todos os lançamentos, contas e compras deste aparelho? Uma cópia fica guardada, mas o app começa vazio.')) return;
    await apagarTudo();
    location.reload();
  }
</script>

<Cabecalho titulo="Ajustes" />

<div class="alvenaria tres">
  <section class="pedra bloco entra-sobe">
    <h2><span>Contas e cartões</span></h2>
    <div class="lista">
      {#each contas as c}
        <button class="linha" onclick={() => conta(c.id)}>
          <Avatar nome={c.nome} /><span class="texto"><span class="nome">{c.nome}</span>
            <small>{TIPOS_CONTA[c.tipo]}{c.limite_total ? ` · limite ${brl(c.limite_total)}` : ''}{c.dia_fecha ? ` · fecha ${c.dia_fecha}` : ''}{c.dia_vence ? ` · vence ${c.dia_vence}` : ''}</small></span>
        </button>
      {/each}
    </div>
    <button class="botao largo" onclick={novaConta}>Adicionar cartão ou conta</button>
  </section>

  <section class="pedra bloco entra-sobe" style="--i:1">
    <h2><span>Dinheiro disponível</span></h2>
    <button class="linha" onclick={saldo}><span class="texto"><span class="nome">Saldo em conta</span><small>{s ? `informado em ${s.data.slice(8)}/${s.data.slice(5, 7)}` : 'ainda não informado'}</small></span><b class="valor">{s ? brl(s.valor) : '—'}</b></button>
    {#each reservas as r}
      <button class="linha" onclick={() => reserva(r.id)}><span class="texto"><span class="nome">{r.nome}</span><small>guardado</small></span><b class="valor">{brl(r.valor)}</b></button>
    {/each}
    <button class="botao largo" onclick={() => reserva()}>Adicionar poupança ou reserva</button>
  </section>

  <section class="pedra bloco entra-sobe" style="--i:2">
    <h2><span>Aparência</span></h2>
    <div class="chips-linha">
      {#each [['auto', 'Sistema'], ['escuro', 'Noite'], ['claro', 'Dia']] as [v, t]}
        <button class="botao pequeno" class:prim={tema.modo === v} onclick={() => aplicarTema(v)}>{t}</button>
      {/each}
    </div>
    <div class="chips-linha">
      {#each [['confortavel', 'Confortável'], ['compacta', 'Compacta']] as [v, t]}
        <button class="botao pequeno" class:prim={tema.densidade === v} onclick={() => aplicarTema(tema.modo, tema.paleta, v)}>{t}</button>
      {/each}
    </div>
    <div class="paletas">
      {#each PALETAS as [v, t]}
        <button class="paleta" data-paleta={v} aria-pressed={tema.paleta === v} onclick={() => aplicarTema(tema.modo, v)}><span class="cor"></span>{t}</button>
      {/each}
    </div>
  </section>

  <section class="pedra bloco entra-sobe" style="--i:3">
    <h2><span>Relatório e imposto de renda</span></h2>
    <div class="chips-linha"><button class="botao prim" onclick={relatorio}>Relatório do mês</button><button class="botao" onclick={impostoRenda}>Imposto de renda</button><button class="botao" onclick={lembretes}>Vencimentos no calendário</button></div>
  </section>

  <section class="pedra bloco entra-sobe" style="--i:4">
    <h2><span>Seus dados</span></h2>
    <div class="chips-linha">
      <button class="botao prim" onclick={transferir}>Levar para outro aparelho</button>
      <button class="botao" onclick={baixarPlanilha}>Planilha .xlsx</button>
      <button class="botao" onclick={baixarCsv}>Lançamentos .csv</button>
    </div>
    <button class="ligacao alerta" onclick={apagar}>Apagar tudo e começar de novo</button>
  </section>

  <section class="pedra bloco entra-sobe" style="--i:5">
    <h2><span>Proteção</span></h2>
    <p class="nota">{cofreAtivo ? 'Os dados guardados neste aparelho estão cifrados com a sua senha.' : 'Sem senha, quem abrir este navegador vê os dados.'}</p>
    <div class="chips-linha">
      <button class="botao" class:prim={!cofreAtivo} onclick={senha}>{cofreAtivo ? 'Remover senha' : 'Proteger com senha'}</button>
      {#if cofreAtivo}<button class="botao" onclick={() => location.reload()}>Trancar agora</button>{/if}
    </div>
  </section>

  <section class="pedra bloco entra-sobe" style="--i:6">
    <h2><span>Ajuda</span></h2>
    <div class="chips-linha">
      <button class="botao" onclick={iniciarTour}>Rever a visita guiada</button>
      {#if window.frogu}<button class="botao" onclick={() => window.frogu.alternarMini()}>Janelinha na tela</button>{/if}
    </div>
  </section>

  {#if instalar}
    <section class="pedra bloco entra-sobe" style="--i:7">
      <h2><span>Instalar</span></h2>
      <button class="botao prim" onclick={() => { instalar.prompt(); instalar = null; }}>Instalar o Frogu</button>
    </section>
  {/if}
</div>

<style>
  .paletas { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: .5rem; }
  .paleta { display: flex; align-items: center; gap: .5rem; padding: .45rem .6rem; border-radius: 12px; border: 1.5px solid var(--borda); background: var(--fundo); font-weight: 700; font-size: .85rem; }
  .paleta[aria-pressed='true'] { border-color: var(--acento); box-shadow: 0 0 0 2px color-mix(in srgb, var(--acento) 30%, transparent); }
  .paleta .cor { width: 22px; height: 22px; border-radius: 50%; border: 1.5px solid #0004; background: linear-gradient(135deg, var(--c1) 50%, var(--c2) 50%); }
  [data-paleta='pantano'] .cor { --c1: #0a110f; --c2: #b4e04a; }
  [data-paleta='oceano'] .cor { --c1: #08121a; --c2: #5cd0e8; }
  [data-paleta='entardecer'] .cor { --c1: #140d17; --c2: #ff8fb4; }
  [data-paleta='papel'] .cor { --c1: #f1ece1; --c2: #3a5a40; }
  [data-paleta='grafite'] .cor { --c1: #17181b; --c2: #9db4e0; }
</style>

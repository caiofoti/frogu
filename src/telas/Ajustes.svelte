<script>
  // Ajustes: contas, reservas, aparência, relatório e seus dados.
  import * as repo from '../lib/db/repositorio.js';
  import { apagarTudo } from '../lib/db/banco.js';
  import { TIPOS_CONTA } from '../lib/config/app.js';
  import { vencimentos, baixarLembretes, baixarBackup, baixarPlanilha, baixarCsv, importarArquivo } from '../lib/dados.js';
  import { brl } from '../lib/formato.js';
  import { lerBanco, avisar } from '../estado.svelte.js';
  import { tema, aplicarTema } from '../tema.svelte.js';
  import { conta, novaConta, reserva, relatorio, saldo } from '../folhas/abrir.js';
  import Cabecalho from '../componentes/Cabecalho.svelte';
  import Avatar from '../componentes/Avatar.svelte';

  const db = $derived(lerBanco());
  const contas = $derived(repo.contas(db));
  const reservas = $derived(repo.reservas(db));
  const s = $derived(repo.saldo(db));

  let instalar = $state(null);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; });

  function lembretes() {
    const lista = vencimentos(db);
    if (lista.length) baixarLembretes(lista); else avisar('Nenhum vencimento em aberto');
  }
  async function importar(e) {
    const arquivo = e.target.files[0];
    e.target.value = '';
    if (!arquivo) return;
    const texto = await importarArquivo(arquivo);
    if (texto) { avisar(texto); setTimeout(() => location.reload(), 900); }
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
  </section>

  <section class="pedra bloco entra-sobe" style="--i:3">
    <h2><span>Relatório e lembretes</span></h2>
    <p class="nota">O mês em PDF, por e-mail ou copiado, e os vencimentos no seu calendário.</p>
    <div class="chips-linha"><button class="botao prim" onclick={relatorio}>Relatório</button><button class="botao" onclick={lembretes}>Vencimentos no calendário</button></div>
  </section>

  <section class="pedra bloco entra-sobe" style="--i:4">
    <h2><span>Seus dados</span></h2>
    <p class="nota">Ficam só neste aparelho. Faça backup de vez em quando.</p>
    <div class="chips-linha">
      <button class="botao" onclick={baixarBackup}>Backup .sqlite</button>
      <button class="botao" onclick={baixarPlanilha}>Planilha .xlsx</button>
      <button class="botao" onclick={baixarCsv}>Lançamentos .csv</button>
      <label class="botao">Importar<input type="file" accept=".sqlite,.xlsx,.json" onchange={importar} hidden /></label>
    </div>
    <button class="ligacao alerta" onclick={apagar}>Apagar tudo e começar de novo</button>
  </section>

  {#if instalar}
    <section class="pedra bloco entra-sobe" style="--i:5">
      <h2><span>Instalar</span></h2>
      <p class="nota">Use o Frogu como aplicativo, com ícone próprio e funcionando sem internet.</p>
      <button class="botao prim" onclick={() => { instalar.prompt(); instalar = null; }}>Instalar o Frogu</button>
    </section>
  {/if}
</div>


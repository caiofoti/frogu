<script>
  import * as repo from '../lib/db/repositorio.js';
  import { banco } from '../lib/db/banco.js';
  import { CARTOES, semAcento } from '../lib/config/cartoes.js';
  import { CORES_SERIE, TIPOS_CONTA } from '../lib/config/app.js';
  import { gravar } from '../estado.svelte.js';
  import { fecharFolha } from '../folha.svelte.js';
  import { conta } from './abrir.js';
  import Avatar from '../componentes/Avatar.svelte';
  import Campo from '../componentes/Campo.svelte';
  import Escolha from '../componentes/Escolha.svelte';

  const corLivre = contas => Array.from({ length: CORES_SERIE }, (_, i) => i + 1).find(n => !contas.some(c => c.cor === n)) ?? 0;
  let busca = $state(''), nome = $state(''), tipo = $state('cartao'), erro = $state('');
  const tem = new Set(repo.contas(banco()).map(c => semAcento(c.nome)));
  const grupos = $derived(Object.entries(Object.groupBy(
    CARTOES.filter(c => semAcento([c.nome, ...c.apelidos].join(' ')).includes(semAcento(busca))), c => c.grupo)));

  async function criar(nomeConta, tipoConta) {
    let novo, repetida = false;
    await gravar(d => {
      const contas = repo.contas(d);
      repetida = contas.some(c => c.nome.toLowerCase() === nomeConta.toLowerCase());
      if (repetida) return;
      novo = repo.inserir(d, 'conta', { nome: nomeConta, tipo: tipoConta, cor: tipoConta === 'folha' ? 0 : corLivre(contas) });
    });
    if (repetida) return (erro = 'Já existe uma conta com esse nome.');
    fecharFolha();
    conta(novo); // já pede limite, fechamento e vencimento
  }
</script>

<input class="busca" type="search" placeholder="Buscar banco ou loja" bind:value={busca} aria-label="Buscar cartão" />
{#each grupos as [grupo, lista]}
  <section>
    <h3 class="rotulo">{grupo}</h3>
    <div class="catalogo">
      {#each lista as c}
        <button class="botao" disabled={tem.has(semAcento(c.nome))} onclick={() => criar(c.nome, 'cartao')}><Avatar nome={c.nome} />{c.nome}</button>
      {/each}
    </div>
  </section>
{/each}
<form class="grade-form" onsubmit={e => { e.preventDefault(); criar(nome.trim(), tipo); }}>
  <Campo rotulo="Não está na lista?" bind:valor={nome} required placeholder="Digite o nome" />
  <Escolha bind:valor={tipo} opcoes={Object.entries(TIPOS_CONTA)} />
  {#if erro}<p class="erro-form" role="alert">{erro}</p>{/if}
  <button class="botao prim largo">Criar</button>
</form>

<style>
  .busca { font: inherit; padding: .65rem .8rem; border-radius: 12px; border: 1.5px solid var(--borda); background: var(--fundo); color: var(--tinta); width: 100%; }
  .catalogo { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: .5rem; margin-top: .4rem; }
  .catalogo .botao { display: flex; align-items: center; gap: .5rem; padding: .4rem .6rem; text-align: left; font-size: .85rem; }
  .catalogo .botao:disabled { opacity: .4; cursor: default; }
</style>

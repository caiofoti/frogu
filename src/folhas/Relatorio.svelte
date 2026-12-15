<script>
  // Relatório do mês: PDF pela impressão, e-mail com o resumo ou texto copiado.
  import { banco } from '../lib/db/banco.js';
  import * as repo from '../lib/db/repositorio.js';
  import { SECOES, resumoTexto } from '../lib/relatorio.js';
  import { imprimir } from '../lib/imprimir.js';
  import { nomeMes } from '../lib/dominio/meses.js';
  import { app, avisar } from '../estado.svelte.js';
  import { fecharFolha } from '../folha.svelte.js';
  import Escolha from '../componentes/Escolha.svelte';
  import Campo from '../componentes/Campo.svelte';

  const meses = repo.meses(banco());
  let mes = $state(app.mes), formato = $state(localStorage.formatoRelatorio || 'celular');
  let marcadas = $state(Object.fromEntries(Object.keys(SECOES).map(id => [id, true])));
  let destino = $state(localStorage.emailRelatorio ?? '');

  const texto = () => resumoTexto(banco(), mes);
  async function pdf() {
    localStorage.formatoRelatorio = formato;
    fecharFolha();
    await imprimir(banco(), mes, formato, Object.keys(SECOES).filter(id => marcadas[id]));
  }
  function email() {
    localStorage.emailRelatorio = destino;
    // o corpo vai na própria ligação: abre o programa de e-mail do aparelho, sem servidor nenhum
    location.href = `mailto:${encodeURIComponent(destino)}?subject=${encodeURIComponent(`Frogu · ${nomeMes(mes)}`)}&body=${encodeURIComponent(texto())}`;
  }
  async function copiar() {
    await navigator.clipboard.writeText(texto());
    avisar('Resumo copiado');
  }
</script>

<div class="grade-form">
  <Escolha rotulo="Mês" bind:valor={mes} opcoes={meses.map(m => [m, nomeMes(m)])} />
  <Escolha rotulo="Formato do PDF" bind:valor={formato} forma="segmentos" opcoes={[['celular', 'Celular'], ['a4', 'Folha A4']]} />
  <fieldset>
    <legend class="rotulo">Incluir no PDF</legend>
    <div class="chips-linha">
      {#each Object.entries(SECOES) as [id, [nome]]}
        <label class="marca"><input type="checkbox" bind:checked={marcadas[id]} /><span>{nome}</span></label>
      {/each}
    </div>
  </fieldset>
  <button class="botao prim largo" onclick={pdf}>Gerar PDF</button>

  <hr />
  <Campo rotulo="Enviar resumo por e-mail para" bind:valor={destino} type="email" placeholder="voce@exemplo.com" />
  <div class="rodape-form">
    <button class="botao" onclick={email}>Abrir no e-mail</button>
    <button class="botao" onclick={copiar}>Copiar resumo</button>
  </div>
  <p class="nota">O e-mail abre no programa do seu aparelho já com o texto pronto. Nada é enviado por servidores do Frogu.</p>
</div>

<style>
  fieldset { border: 0; padding: 0; margin: 0; display: grid; gap: .4rem; }
  .marca input { position: absolute; opacity: 0; }
  .marca span { display: block; padding: .45rem .8rem; border: 1.5px solid var(--borda); border-radius: 999px; font-weight: 700; font-size: .85rem; cursor: pointer; }
  .marca input:checked + span { background: var(--acento); color: var(--sobre-acento); border-color: transparent; }
  hr { border: 0; border-top: 1.5px dashed var(--borda); width: 100%; }
</style>

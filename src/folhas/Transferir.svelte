<script>
  import { baixarFrogu, importarArquivo } from '../lib/dados.js';
  import { avisar } from '../estado.svelte.js';
  import Campo from '../componentes/Campo.svelte';

  let senha = $state('');

  async function importar(e) {
    const arquivo = e.target.files[0];
    e.target.value = '';
    if (!arquivo) return;
    const texto = await importarArquivo(arquivo);
    if (texto) { avisar(texto); setTimeout(() => location.reload(), 900); }
  }
</script>

<section class="grade-form">
  <h3>Enviar</h3>
  <Campo rotulo="Senha do arquivo (opcional)" bind:valor={senha} type="password" autocomplete="new-password" />
  <button class="botao prim largo" onclick={() => baixarFrogu(senha)}>Gerar arquivo .frogu</button>
</section>

<section class="grade-form">
  <h3>Receber</h3>
  <label class="botao largo centro">Escolher arquivo<input type="file" accept=".frogu,.sqlite,.xlsx,.json" onchange={importar} hidden /></label>
  <p class="nota">Substitui os dados deste aparelho. Uma cópia fica guardada.</p>
</section>

<style>
  section + section { margin-top: 1.6rem; padding-top: 1.4rem; border-top: 1px dashed var(--borda); }
  h3 { font-size: 1rem; font-weight: 800; }
  .centro { text-align: center; display: block; }
</style>

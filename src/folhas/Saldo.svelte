<script>
  import * as repo from '../lib/db/repositorio.js';
  import { banco } from '../lib/db/banco.js';
  import { num, centavos } from '../lib/formato.js';
  import { hojeIso } from '../lib/servicos/projecao.js';
  import { gravar } from '../estado.svelte.js';
  import { fecharFolha } from '../folha.svelte.js';
  import Valor from '../componentes/Valor.svelte';

  const atual = repo.saldo(banco());
  let valor = $state(atual ? num(atual.valor) : ''), erro = $state('');

  async function salvar(e) {
    e.preventDefault();
    const v = centavos(valor);
    if (v == null || Number.isNaN(v)) return (erro = 'Valor inválido.');
    await gravar(d => repo.informarSaldo(d, v, hojeIso()));
    fecharFolha();
  }
</script>

<form class="grade-form" onsubmit={salvar}>
  <Valor bind:valor rotulo="Quanto tem agora na conta" autofocus />
  <p class="nota">Daí em diante ele acompanha o que você marcar como pago ou recebido.</p>
  {#if erro}<p class="erro-form" role="alert">{erro}</p>{/if}
  <button class="botao prim largo">Salvar</button>
</form>

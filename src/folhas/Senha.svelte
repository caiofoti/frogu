<script>
  import { ativarSenha, desativarSenha } from '../lib/db/banco.js';
  import { ativo } from '../lib/cofre.js';
  import { avisar } from '../estado.svelte.js';
  import { fecharFolha } from '../folha.svelte.js';
  import Campo from '../componentes/Campo.svelte';

  const desligar = ativo();
  let senha = $state(''), confirmar = $state(''), erro = $state(''), ocupado = $state(false);

  async function enviar(e) {
    e.preventDefault();
    if (!desligar && senha.length < 8) return (erro = 'Use pelo menos 8 caracteres.');
    if (!desligar && senha !== confirmar) return (erro = 'As senhas são diferentes.');
    ocupado = true;
    try {
      await (desligar ? desativarSenha(senha) : ativarSenha(senha));
      fecharFolha();
      avisar(desligar ? 'Senha removida' : 'Dados protegidos com senha');
    } catch (x) { erro = x.message; }
    ocupado = false;
  }
</script>

<form class="grade-form" onsubmit={enviar}>
  <Campo rotulo={desligar ? 'Senha atual' : 'Nova senha'} bind:valor={senha} type="password" autocomplete={desligar ? 'current-password' : 'new-password'} required />
  {#if !desligar}
    <Campo rotulo="Repita a senha" bind:valor={confirmar} type="password" autocomplete="new-password" required />
    <p class="nota">Sem a senha não há como recuperar os dados. Guarde um arquivo .frogu de reserva.</p>
  {/if}
  {#if erro}<p class="erro-form" role="alert">{erro}</p>{/if}
  <button class="botao prim largo" disabled={ocupado}>{desligar ? 'Remover senha' : 'Proteger'}</button>
</form>

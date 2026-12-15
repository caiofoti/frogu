<script>
  import { MARCAS } from '../lib/config/marcas.js';
  import { doCatalogo, semAcento, SEM_LOGO } from '../lib/config/cartoes.js';
  import { corMarca } from '../lib/avatar.js';
  import { desenhoDe } from '../lib/config/categorias.js';

  let { nome, categoria = null } = $props();
  let falhou = $state(false);

  const cartao = $derived(doCatalogo(nome));
  const arquivo = $derived(MARCAS.find(([re]) => re.test(semAcento(nome)))?.[1] ?? (cartao && `${cartao.id}.jpg`));
  const logo = $derived(arquivo && !falhou && !(cartao && SEM_LOGO.has(cartao.id)));
  const inicial = $derived(String(nome).charAt(0).toUpperCase());
</script>

{#if logo}
  <img class="avatar" src="/icons/marcas/{arquivo}" alt="" onerror={() => (falhou = true)} />
{:else if arquivo || cartao || categoria == null}
  <span class="avatar" style="background:{corMarca(nome)};color:#fff">{inicial}</span>
{:else}
  <span class="avatar objeto"><img src="/icons/objetos/{desenhoDe(categoria)}.webp" alt="" /></span>
{/if}

<style>
  .avatar { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; font-weight: 700; flex: none; object-fit: cover; }
  .objeto { background: var(--realce); }
  .objeto img { width: 28px; height: 28px; }
</style>

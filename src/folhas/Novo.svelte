<script>
  // Tudo o que dá para cadastrar, num lugar só.
  import { fecharFolha } from '../folha.svelte.js';
  import { novoGasto, entrada, novaConta, reserva, objetivo, modelos } from './abrir.js';

  const itens = [
    ['Gasto', 'Compra, parcela ou conta fixa', () => novoGasto()],
    ['Entrada', 'Salário, 13º, venda, aluguel recebido', () => entrada()],
    ['Cartão ou conta', 'Banco, cartão, dinheiro', novaConta],
    ['Poupança ou investimento', 'Dinheiro guardado', () => reserva()],
    ['Dívida ou financiamento', 'Parcelas com fim', () => novoGasto({ tipoInicial: 'parcelado' })],
    ['Meta', 'Viagem, reserva, compra', () => objetivo()],
    ['Modelo de partida', 'Contas e limites prontos', modelos],
  ];
  const abrir = acao => { fecharFolha(); setTimeout(acao, 0); };
</script>

<div class="tiles">
  {#each itens as [titulo, detalhe, acao], n}
    <button class="tile" class:destaque={n === 0} onclick={() => abrir(acao)}><b>{titulo}</b><small>{detalhe}</small></button>
  {/each}
</div>

<style>
  .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: .6rem; }
  .tile { display: grid; gap: .2rem; text-align: left; padding: .9rem 1rem; background: var(--fundo); border: 1.5px solid var(--borda); border-radius: 16px; transition: border-color .15s, transform .15s var(--curva); }
  .tile:hover { border-color: var(--acento); transform: translateY(-2px); }
  .tile.destaque { grid-column: 1 / -1; background: var(--acento); color: var(--sobre-acento); border-color: transparent; }
  .tile.destaque small { color: inherit; opacity: .8; }
  small { color: var(--tinta2); }
</style>

// Primeiro uso: banco sem lançamentos nem entradas.
import { botao, coluna } from '../../ui/componentes.js';
import { mascote } from '../../ui/mascote.js';

export const boasVindas = () => coluna(`<section class="cartao-tela boas-vindas">${mascote('acenando', 'mascote grande')}
  <h2>Vamos organizar seu dinheiro</h2>
  <p>Comece com seus dados ou explore o app com um exemplo fictício.</p>
  <div class="acoes">${botao('novaEntrada', 'Lançar meu salário', { classe: 'prim' })}${botao('novaConta', 'Adicionar cartão')}${botao('novo', 'Lançar um gasto')}</div>
  ${botao('usarExemplo', 'Ver com dados de exemplo', { classe: 'ligacao' })}
</section>`);

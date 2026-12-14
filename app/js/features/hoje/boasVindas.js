// Primeiro uso: banco sem lançamentos nem entradas.
import * as repo from '../../db/repositorio.js';
import { gravar } from '../../db/banco.js';
import { botao, coluna } from '../../ui/componentes.js';
import { abrirCaixa, fecharCaixa, campo } from '../../ui/janela.js';
import { mascote } from '../../ui/mascote.js';
import { centavos } from '../../ui/formato.js';
import { hojeIso } from '../../servicos/projecao.js';

export const boasVindas = () => coluna(`<section class="cartao-tela boas-vindas">${mascote('acenando', 'mascote grande')}
  <h2>Vamos organizar seu dinheiro</h2>
  <p>Com o saldo e o salário o app já diz quanto dá para gastar por dia.</p>
  <div class="acoes">${botao('comecar', 'Começar', { classe: 'prim' })}${botao('novaConta', 'Adicionar cartão')}</div>
  ${botao('usarExemplo', 'Ver com dados de exemplo', { classe: 'ligacao' })}
</section>`);

export function primeirosPassos() {
  abrirCaixa('Primeiros passos', `<form data-form="primeirosPassos">
    ${campo('Quanto você tem na conta agora', 'saldo', '', 'required inputmode="decimal" placeholder="0,00"')}
    <div class="par">${campo('Quanto recebe por mês (líquido)', 'salario', '', 'required inputmode="decimal" placeholder="0,00"')}
      ${campo('Em que dia', 'dia', 5, 'type="number" min="1" max="31" required')}</div>
    <p class="nota">Cartões, aluguel e assinaturas você adiciona depois, em Novo gasto.</p>
    <div class="fixo"><button class="prim">Pronto</button></div></form>`);
}

export async function salvarPrimeirosPassos(_, v) {
  const saldo = centavos(v.saldo), salario = centavos(v.salario), dia = Number(v.dia), hoje = hojeIso();
  if (Number.isNaN(saldo) || !(salario > 0) || !(dia >= 1 && dia <= 31)) return 'Confira os valores.';
  await gravar(db => {
    repo.informarSaldo(db, saldo, hoje);
    const id = repo.inserir(db, 'receita', { descricao: 'Salário', valor: salario, inicio: hoje.slice(0, 7), recorrente: 1, dia });
    // o salário deste mês já entrou no saldo informado
    if (dia <= Number(hoje.slice(8))) repo.inserir(db, 'recebimento', { receita_id: id, mes: hoje.slice(0, 7), valor: 0 });
  });
  fecharCaixa();
}

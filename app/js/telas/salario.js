import { recado } from '../ui/mascote.js';
import * as repo from '../db/repositorio.js';
import { balanco, soma } from '../dominio/calculos.js';
import { nomeMes } from '../dominio/meses.js';
import { brl, num, esc } from '../ui/formato.js';
import { painel, destaque, linhaItem, lista } from '../ui/componentes.js';

export default {
  id: 'salario', extra: true, rotulo: 'Salário', titulo: 'Holerite', icone: 'salario',
  render({ db, mes }) {
    const proventos = repo.receitas(db, mes), itens = repo.mensal(db, mes);
    const descontos = itens.filter(i => i.conta_tipo === 'folha');
    const total = v => `<b class="valor-forte">${brl(v)}</b>`;

    return recado('contando', 'O que entra e o que já sai na folha.') + painel('', destaque(`Líquido de ${nomeMes(mes)}`, balanco(itens, proventos).liquido))
      + painel('Entradas', lista(proventos.map(r => `<div class="linha clicavel" role="button" tabindex="0" data-acao="editarProvento" data-id="${r.id}">
          <div class="texto"><span class="nome">${esc(r.descricao)}</span><small>${r.recorrente ? 'todo mês' : 'só este mês'}</small></div><b>${num(r.valor)}</b></div>`),
          'Nenhuma entrada neste mês.') + '<div class="acoes"><button data-acao="novaEntrada">Adicionar entrada</button></div>', total(soma(proventos)))
      + painel('Descontos em folha', lista(descontos.map(linhaItem), 'Nenhum desconto.'), total(soma(descontos)));
  },
};

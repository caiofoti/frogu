import { recado } from '../ui/mascote.js';
import * as repo from '../db/repositorio.js';
import { sobraDoMes } from '../db/sobra.js';
import { balanco, semFolha, soma } from '../dominio/calculos.js';
import { nomeMes } from '../dominio/meses.js';
import { num, brl } from '../ui/formato.js';
import { cor, painel, destaque } from '../ui/componentes.js';
import { colunasComLinha } from '../ui/graficos.js';

const calcular = (db, meses) => meses.map(m => {
  const itens = repo.mensal(db, m);
  return { mes: m, gastos: semFolha(itens), b: { ...balanco(itens, repo.receitas(db, m)), sobra: sobraDoMes(db, m) } };
});

export default {
  id: 'projecao', extra: true, rotulo: 'Projeção', titulo: 'Próximos meses', icone: 'projecao',
  render({ db, mes, meses }) {
    let acumulado = 0;
    const linhas = calcular(db, meses).map(({ mes: m, b }) => {
      acumulado += b.sobra;
      return `<tr data-acao="abrirMes" data-mes="${m}" class="clic ${m === mes ? 'sel' : ''}"><th>${nomeMes(m)}</th>
        <td class="n">${num(b.liquido)}</td><td class="n">${num(b.gastos)}</td>
        <td class="n ${b.sobra < 0 ? 'alerta' : ''}"><b>${num(b.sobra)}</b></td></tr>`;
    }).join('');

    return recado('mapa', 'O caminho dos próximos meses.') + painel('', destaque(`Sobra somada até ${nomeMes(meses.at(-1))}`, acumulado))
      + painel('Contas × salário líquido', '<div class="quadro"><canvas id="gProjecao" aria-label="Contas por mês comparadas ao salário líquido" role="img"></canvas></div>')
      + painel('Mês a mês', `<div class="rolar"><table><thead><tr><th>Mês</th><th class="n">Líquido</th><th class="n">Contas</th><th class="n">Sobra</th></tr></thead>
          <tbody>${linhas}</tbody></table></div>`);
  },
  depois(raiz, { db, meses }, despachar) {
    const dados = calcular(db, meses);
    colunasComLinha(raiz.querySelector('#gProjecao'), {
      rotulos: meses.map(nomeMes),
      series: repo.contas(db).filter(c => c.tipo !== 'folha').map(c => ({
        nome: c.nome, cor: cor(c.cor), valores: dados.map(d => soma(d.gastos.filter(i => i.conta_id === c.id))) })),
      linha: { nome: 'Líquido', valores: dados.map(d => d.b.liquido) },
      aoClicar: i => despachar('abrirMes', { mes: meses[i] }),
    });
  },
  acoes: {
    abrirMes(estado, { mes }) { estado.mes = mes; estado.aba = 'inicio'; },
  },
};

// Futuro: como os próximos meses se comportam, quando as parcelas acabam e se cabe uma compra.
import * as repo from '../../db/repositorio.js';
import { semFolha, soma, balanco } from '../../dominio/calculos.js';
import { nomeMes, mesCurto, mesDeHoje } from '../../dominio/meses.js';
import { sobras, proximos } from '../../servicos/projecao.js';
import { caixaDoMes } from '../../servicos/sobra.js';
import { brl, num } from '../../ui/formato.js';
import { coluna, secao, botao } from '../../ui/componentes.js';
import { pilhas } from '../../ui/graficos.js';
import { recado } from '../../ui/mascote.js';
import { parcelas } from './parcelas.js';
import { recorrentes } from './recorrentes.js';
import { simulador, ligarSimulador } from './simulador.js';
import { objetivos, acoesObjetivo, formulariosObjetivo } from './objetivos.js';
import { acoesTabela } from './tabela.js';

/** O mês corrente mostra só o que falta: quanto há, o que ainda entra e o que ainda sai. */
function linhaDoMes(db, mes) {
  const itens = repo.mensal(db, mes), receitas = repo.receitas(db, mes), b = balanco(itens, receitas), s = repo.saldo(db);
  const base = { mes, itens, liquido: b.liquido, entra: b.liquido, sai: b.gastos, sobra: b.sobra, atual: false };
  if (mes !== mesDeHoje() || !s) return base;
  const p = caixaDoMes(db, mes, s.valor);
  return { ...base, entra: p.aReceber, sai: p.aPagar, sobra: p.previsto, atual: true };
}

/** Uma medida só: quanto das entradas já está comprometido em cada mês. */
function grafico(dados) {
  return pilhas(dados.slice(0, 12).map(d => ({ mes: d.mes, rotulo: mesCurto(d.mes), titulo: nomeMes(d.mes), marca: d.liquido,
    partes: [{ nome: 'Contas', cor: 1, valor: soma(semFolha(d.itens)) }] })), [{ nome: 'Contas já assumidas', cor: 1 }]);
}

function tabela(dados) {
  // com saldo informado, o mês atual já é dinheiro em caixa e o acumulado continua dele
  const emCaixa = dados[0]?.atual;
  let acumulado = 0;
  return `<div class="rolar"><table><thead><tr><th>Mês</th><th class="n">Entra</th><th class="n">Sai</th><th class="n">Sobra</th><th class="n">${emCaixa ? 'Em caixa' : 'Somado'}</th></tr></thead><tbody>${
    dados.map(d => {
      acumulado = d.atual ? d.sobra : acumulado + d.sobra;
      return `<tr class="clic" data-acao="abrirMes" data-mes="${d.mes}" tabindex="0"><th>${nomeMes(d.mes)}${d.atual ? '<small>o que falta</small>' : ''}</th><td class="n">${num(d.entra)}</td><td class="n">${num(d.sai)}</td>
        <td class="n ${d.sobra < 0 ? 'alerta' : ''}"><b>${d.atual ? '·' : num(d.sobra)}</b></td><td class="n ${acumulado < 0 ? 'alerta' : ''}">${num(acumulado)}</td></tr>`;
    }).join('')}</tbody></table></div>`;
}

function apertado(dados) {
  const futuros = dados.filter(d => !d.atual);
  if (!futuros.length) return '';
  const pior = futuros.reduce((p, d) => (d.sobra < p.sobra ? d : p));
  return `<p class="destaque-linha">Mês mais apertado pela frente: <b>${nomeMes(pior.mes)}</b>, sobra <b class="valor ${pior.sobra < 0 ? 'alerta' : ''}">${brl(pior.sobra)}</b>.</p>`;
}

export default {
  id: 'futuro', rotulo: 'Futuro', titulo: 'Próximos meses', icone: 'projecao',
  render({ db, meses: todos }) {
    const frente = todos.filter(m => m >= mesDeHoje());
    const lista = frente.length ? frente : todos;
    const dados = lista.map(m => linhaDoMes(db, m));
    if (!dados.some(d => d.liquido || d.itens.length))
      return coluna(secao({ titulo: 'Próximos meses', corpo: recado('mapa', 'Lance o salário e as contas para ver os próximos meses.') }));
    return coluna(
      secao({ titulo: 'Quanto do que entra já tem destino', ordem: 1, corpo: grafico(dados) }),
      secao({ titulo: 'Mês a mês', ordem: 4, cresce: true,
        extra: botao('tabelaDinamica', 'Por categoria', { classe: 'pequeno' }), corpo: apertado(dados) + tabela(dados) }),
    ) + coluna(simulador(lista), objetivos(db, dados)) + coluna(parcelas(db), recorrentes(db));
  },
  depois(raiz, { db, meses: todos }) {
    ligarSimulador(raiz, sobras(db, todos), proximos(db).folga?.seguro.porDia);
  },
  acoes: { ...acoesObjetivo, ...acoesTabela },
  formularios: { ...formulariosObjetivo },
};

import { recado } from '../ui/mascote.js';
import * as repo from '../db/repositorio.js';
import { soma, semFolha, agrupar, balanco, parcelamento, simularCompra } from '../dominio/calculos.js';
import { nomeMes, somarMeses, deIndice, mesDeHoje } from '../dominio/meses.js';
import { sobraDoMes } from '../db/sobra.js';
import { brl, num, esc, centavos } from '../ui/formato.js';
import { cor, painel, indicador, escolha, escolhaMes } from '../ui/componentes.js';
import { rosca } from '../ui/graficos.js';
import { CORES_SERIE } from '../config.js';

const LINHAS = [['categoria', 'Categoria'], ['descricao', 'Descrição'], ['conta', 'Conta'], ['tipo', 'Tipo']];

/** Maiores categorias com cor própria; o restante vira "Outras". */
function fatias(db, mes) {
  const ord = Object.entries(agrupar(semFolha(repo.mensal(db, mes)), 'categoria')).sort((a, b) => b[1] - a[1]);
  const topo = ord.slice(0, CORES_SERIE).map(([nome, valor], i) => ({ nome, valor, cor: cor(i + 1) }));
  const resto = ord.slice(CORES_SERIE).reduce((t, [, v]) => t + v, 0);
  return resto ? [...topo, { nome: 'Outras', valor: resto, cor: cor(0) }] : topo;
}

function pivo(db, { mes, meses, linha, coluna }) {
  const porMes = coluna === 'mes';
  const base = semFolha(porMes ? repo.mensalTodos(db) : repo.mensal(db, mes));
  const colunas = porMes ? meses : repo.contas(db).filter(c => c.tipo !== 'folha').map(c => c.nome);
  const grupos = {};
  for (const i of base) {
    const g = grupos[i[linha]] ||= {};
    g[i[coluna]] = (g[i[coluna]] || 0) + i.valor;
  }
  const total = o => Object.values(o).reduce((a, b) => a + b, 0);
  return `<div class="rolar"><table class="pivo"><thead><tr><th></th>${colunas.map(c => `<th class="n">${esc(porMes ? nomeMes(c) : c)}</th>`).join('')}<th class="n">Total</th></tr></thead>
    <tbody>${Object.entries(grupos).sort((a, b) => total(b[1]) - total(a[1])).map(([k, g]) =>
      `<tr><th>${esc(k)}</th>${colunas.map(c => `<td class="n">${g[c] ? num(g[c]) : '·'}</td>`).join('')}<td class="n"><b>${num(total(g))}</b></td></tr>`).join('')}</tbody>
    <tfoot><tr><th>Total</th>${colunas.map(c => `<td class="n">${num(soma(base.filter(i => i[coluna] === c)))}</td>`).join('')}<td class="n">${num(soma(base))}</td></tr></tfoot></table></div>`;
}

const pct = (a, b) => b ? `${Math.round(a / b * 100)}%` : '—';
const sobras = (db, meses) => meses.map(m => ({ mes: m, sobra: sobraDoMes(db, m) }));
const diasRestantes = m => m === mesDeHoje() ? diasNoMes(m) - new Date().getDate() + 1 : diasNoMes(m);
const diasNoMes = m => new Date(Number(m.slice(0, 4)), Number(m.slice(5)), 0).getDate();

function indicadores(db, mes) {
  const itens = repo.mensal(db, mes), gastos = semFolha(itens), b = balanco(itens, repo.receitas(db, mes));
  const parcelas = soma(gastos.filter(i => i.tipo === 'Parcelado'));
  const antes = soma(semFolha(repo.mensal(db, somarMeses(mes, -1))));
  const dif = b.gastos - antes;
  const sobra = sobraDoMes(db, mes);
  return `<div class="indicadores">
    ${indicador('Comprometido', pct(b.gastos, b.liquido), 'do líquido', b.gastos > b.liquido * .7)}
    ${indicador('Em parcelas', pct(parcelas, b.liquido), brl(parcelas))}
    ${indicador('Por dia', brl(Math.max(0, sobra) / diasRestantes(mes)), 'da sobra', sobra <= 0)}
    ${indicador('Contra mês anterior', antes ? `${dif > 0 ? '+' : '−'}${brl(Math.abs(dif))}` : '—', antes ? `antes: ${brl(antes)}` : 'sem mês anterior', dif > 0 && antes > 0)}
  </div>`;
}

/** Frases curtas sobre o que merece atenção, calculadas dos dados. */
function leituras(db, mes, meses) {
  const frente = sobras(db, meses).filter(s => s.mes >= mes);
  const pior = frente.reduce((p, s) => (s.sobra < p.sobra ? s : p));
  const parcelas = repo.lancamentos(db).filter(l => l.parc_total).map(l => ({ ...l, ...parcelamento(l, mes) })).filter(l => l.restantes > 0);
  const terminam = parcelas.filter(l => deIndice(l.fim) === mes);
  const ultima = parcelas.length ? Math.max(...parcelas.map(l => l.fim)) : null;
  return [
    `Mês mais apertado daqui pra frente: <b>${nomeMes(pior.mes)}</b>, sobra ${brl(pior.sobra)}.`,
    terminam.length && `Terminam neste mês: ${terminam.map(l => esc(l.descricao)).join(', ')}. Liberam ${brl(soma(terminam))} por mês.`,
    ultima != null && `Sem novas compras, a última parcela sai em <b>${nomeMes(deIndice(ultima))}</b>.`,
  ].filter(Boolean).map(t => `<li class="valor">${t}</li>`).join('');
}

export default {
  id: 'analise', rotulo: 'Análise', titulo: 'Para onde vai', icone: 'analise',
  render(ctx) {
    const f = fatias(ctx.db, ctx.mes), total = soma(f);
    const categorias = f.length ? `<div class="quadro rosca"><canvas id="gRosca" role="img" aria-label="Gastos por categoria"></canvas></div>
      <div class="lista">${f.map(x => `<div class="linha"><i style="background:${x.cor}"></i><div class="texto">${esc(x.nome)}</div>
        <small>${pct(x.valor, total)}</small><b>${brl(x.valor)}</b></div>`).join('')}</div>` : '<p class="nota">Nada neste mês.</p>';

    return `<div class="larga">${indicadores(ctx.db, ctx.mes)}</div>`
      + painel('Leitura do mês', `<ul class="leituras">${leituras(ctx.db, ctx.mes, ctx.meses)}</ul>`)
      + painel('Posso comprar?', `${recado('vitrine', 'Pense antes de levar.')}<form id="simulador">
          <div class="par"><label class="campo">Valor total<input name="total" inputmode="decimal" placeholder="0,00"></label>
          <label class="campo">Parcelas<input name="parcelas" type="number" min="1" max="48" value="1"></label></div>
          <fieldset><legend>1º pagamento</legend>${escolhaMes('inicio', ctx.meses, ctx.mes)}</fieldset>
        </form><p class="nota" id="resultado"></p>`)
      + painel(`Categorias em ${nomeMes(ctx.mes)}`, categorias, `<b class="valor-forte">${brl(total)}</b>`)
      + painel('Tabela dinâmica', `<form class="controles">
          ${escolha('linha', LINHAS, ctx.linha, 'segmentos', 'data-estado="linha"')}
          ${escolha('coluna', [['mes', 'Por mês'], ['conta', `Por conta em ${nomeMes(ctx.mes)}`]], ctx.coluna, 'segmentos', 'data-estado="coluna"')}
        </form>${pivo(ctx.db, ctx)}`);
  },
  depois(raiz, { db, mes, meses }) {
    const canvas = raiz.querySelector('#gRosca'), f = fatias(db, mes);
    if (canvas) rosca(canvas, { rotulos: f.map(x => x.nome), valores: f.map(x => x.valor), cores: f.map(x => x.cor) });

    const form = raiz.querySelector('#simulador'), saida = raiz.querySelector('#resultado'), base = sobras(db, meses);
    // o conteúdo do simulador não passa pelo despacho global: só recalcula aqui
    form.addEventListener('input', () => {
      const total = centavos(form.elements.total.value), n = Number(form.elements.parcelas.value);
      if (!total || !Number.isInteger(n) || n < 1) { saida.textContent = ''; return; }
      const r = simularCompra(base, total, n, form.elements.inicio.value);
      saida.innerHTML = `<span class="${r.negativos ? 'alerta' : ''}">${r.negativos ? `Não cabe: ${r.negativos} mês(es) no vermelho.` : 'Cabe.'}</span>
        ${n}x de <b>${brl(r.valor)}</b>. Pior mês: ${nomeMes(r.pior.mes)}, sobraria ${brl(r.pior.sobra)}.
        ${r.foraDoPeriodo ? ` ${r.foraDoPeriodo} parcela(s) ficam fora do período.` : ''}`;
    });
  },
};

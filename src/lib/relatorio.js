// Monta o relatório de um mês em HTML (PDF) e em texto (e-mail). Primeiro as conclusões em frases, depois os números.
import * as repo from './db/repositorio.js';
import { balanco, soma, gastosDoMes, parcelasAbertas, planoObjetivo } from './dominio/calculos.js';
import { nomeMes, deIndice, somarMeses, diaMes } from './dominio/meses.js';
import { brl, num, esc } from './formato.js';
import { proximos, hojeIso, sobras } from './servicos/projecao.js';

const MESES_A_FRENTE = 6;

const tabela = (cabecalho, linhas) => `<table><thead><tr>${cabecalho.map(c => `<th>${c}</th>`).join('')}</tr></thead>
  <tbody>${linhas.map(l => `<tr>${l.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const bloco = (titulo, corpo) => `<section><h2>${titulo}</h2>${corpo}</section>`;
const barraImpressa = proporcao => `<span class="barra"><span style="width:${Math.round(Math.min(1, proporcao) * 100)}%"></span></span>`;

function dados(db, mes) {
  const hoje = hojeIso(), movimentos = repo.movimentos(db);
  const itens = repo.mensal(db, mes), receitas = repo.receitas(db, mes);
  return { db, mes, hoje, itens, receitas, b: balanco(itens, receitas),
    gastos: gastosDoMes(movimentos, mes, hoje), antes: gastosDoMes(movimentos, somarMeses(mes, -1), hoje) };
}

/** O que a pessoa precisa saber se ler só o começo. */
function frases({ db, mes, b, gastos, antes, hoje }) {
  const f = [`Entram <b>${brl(b.liquido)}</b> e saem <b>${brl(b.gastos)}</b>: ${b.sobra < 0 ? 'faltam' : 'sobram'} <b>${brl(Math.abs(b.sobra))}</b>.`];
  if (b.liquido) f.push(`${Math.round(b.gastos / b.liquido * 100)}% do que entra já tem destino.`);
  if (gastos.categorias.length) {
    const [nome, valor] = gastos.categorias[0], passado = Object.fromEntries(antes.categorias)[nome];
    f.push(`Onde mais foi: <b>${esc(nome)}</b>, ${brl(valor)}${passado ? ` (${brl(Math.abs(valor - passado))} ${valor > passado ? 'a mais' : 'a menos'} que no mês anterior)` : ''}.`);
  }
  if (mes === hoje.slice(0, 7)) {
    const { folga } = proximos(db);
    if (folga) f.push(`Livre para gastar por dia: <b>${brl(folga.seguro.porDia)}</b>.`);
  }
  const abertas = parcelasAbertas(repo.lancamentos(db), mes);
  if (abertas.length) f.push(`Parcelas: faltam <b>${brl(abertas.reduce((t, l) => t + l.saldo, 0))}</b>, a última em ${nomeMes(deIndice(abertas.at(-1).fim))}.`);
  return f;
}
const conclusoes = d => `<ul class="conclusoes">${frases(d).map(f => `<li>${f}</li>`).join('')}</ul>`;

export const SECOES = {
  agenda: ['Agenda', ({ db }) => {
    const { eventos, saldo } = proximos(db);
    if (!saldo || !eventos.length) return '';
    return bloco(`Agenda (na conta: ${brl(saldo.valor)})`, tabela(['Data e lançamento', 'Valor', 'Fica'], eventos.map(e => [
      `${diaMes(e.data)} ${esc(e.nome)}`, `${e.valor > 0 ? '+' : ''}${num(e.valor)}`, `<b class="${e.saldo < 0 ? 'neg' : ''}">${num(e.saldo)}</b>`])));
  }],
  contas: ['Contas do mês', ({ db, mes, itens, receitas }) => {
    const pagas = repo.contasPagas(db, mes), pagos = repo.itensPagos(db, mes), recebidos = repo.recebidos(db, mes);
    const porConta = repo.contas(db).filter(c => c.tipo !== 'folha').sort((a, b) => (a.dia_vence || 99) - (b.dia_vence || 99)).map(c => {
      const doMes = itens.filter(i => i.conta_id === c.id);
      return doMes.length ? `<h3><span>${esc(c.nome)}${c.dia_vence ? ` · dia ${c.dia_vence}` : ''}${pagas.has(c.id) ? ' · paga' : ''}</span><b>${brl(soma(doMes))}</b></h3>
        ${tabela(['Item', 'Valor'], doMes.map(i => [`${pagas.has(c.id) || pagos.has(i.id) ? '✓ ' : ''}${esc(i.descricao)}${i.parcela ? ` <small>${i.parcela}/${i.parc_total}</small>` : ''}`, brl(i.valor)]))}` : '';
    }).join('');
    return bloco('O que pagar', porConta || '<p>Nada lançado.</p>')
      + bloco('O que entra', receitas.length ? tabela(['Entrada', 'Valor'], receitas.map(r => [`${recebidos.has(r.id) ? '✓ ' : ''}${esc(r.descricao)}`, brl(r.valor)])) : '<p>Nada previsto.</p>');
  }],
  gastos: ['Para onde foi', ({ gastos, antes }) => {
    if (!gastos.itens.length) return '';
    const passado = Object.fromEntries(antes.categorias), maior = gastos.categorias[0][1];
    return bloco(`Compras: ${brl(gastos.total)}, ${brl(gastos.porDia)} por dia`,
      tabela(['Categoria', 'Valor', 'Mês anterior'], gastos.categorias.map(([n, v]) => [`${esc(n)}${barraImpressa(v / maior)}`, brl(v), passado[n] ? brl(passado[n]) : '·']))
      + tabela(['Maiores destinos', 'Valor'], gastos.lugares.slice(0, 8).map(([n, v]) => [esc(n), brl(v)])));
  }],
  futuro: ['Próximos meses', ({ db, mes }) => {
    const lista = repo.meses(db).filter(m => m >= mes).slice(0, MESES_A_FRENTE);
    return bloco('Próximos meses', tabela(['Mês', 'Entra', 'Contas', 'Sobra'], sobras(db, lista).map(({ mes: m, sobra }) => {
      const b = balanco(repo.mensal(db, m), repo.receitas(db, m));
      return [nomeMes(m), num(b.liquido), num(b.gastos), `<b class="${sobra < 0 ? 'neg' : ''}">${num(sobra)}</b>`];
    })));
  }],
  parcelas: ['Parcelas e objetivos', ({ db, mes }) => {
    const abertas = parcelasAbertas(repo.lancamentos(db), mes), objetivos = repo.objetivos(db);
    return (abertas.length ? bloco('Parcelas em aberto', tabela(['Compra', 'Falta'], abertas.map(l => [
      `${esc(l.descricao)}<br><small>${l.pagas}/${l.parc_total} · ${brl(l.valor)}/mês · até ${nomeMes(deIndice(l.fim))}</small>`, brl(l.saldo)]))) : '')
      + (objetivos.length ? bloco('Objetivos', tabela(['Objetivo', 'Guardado'], objetivos.map(o => {
        const p = planoObjetivo(o, mes);
        return [`${esc(o.nome)}${barraImpressa(p.proporcao)}<small>${p.falta ? `${brl(p.porMes)} por mês até ${nomeMes(o.prazo)}` : 'concluído'}</small>`, `${brl(o.guardado)} de ${brl(o.alvo)}`];
      }))) : '');
  }],
};

export function relatorio(db, mes, escolhidas = Object.keys(SECOES)) {
  const d = dados(db, mes);
  const pendencias = repo.pendencias(db);
  return `<header><img src="/icons/mascote/mapa.webp" alt=""><div><h1>${nomeMes(mes)}</h1><p>Frogu · gerado em ${new Date().toLocaleDateString('pt-BR')}</p></div></header>
    ${conclusoes(d)}
    ${escolhidas.map(id => SECOES[id][1](d)).join('')}
    ${pendencias.length ? bloco('A confirmar', `<ul>${pendencias.map(p => `<li><b>${esc(p.descricao)}</b>: ${esc(p.revisar)}</li>`).join('')}</ul>`) : ''}`;
}

const semTags = t => t.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

/** Versão em texto puro: serve de corpo de e-mail e para copiar. */
export function resumoTexto(db, mes) {
  const d = dados(db, mes), linhas = [`Frogu · ${nomeMes(mes)}`, '', ...frases(d).map(f => `• ${semTags(f)}`)];
  const { eventos, saldo } = proximos(db);
  if (saldo && eventos.length) {
    linhas.push('', `Agenda (na conta: ${brl(saldo.valor)})`);
    for (const e of eventos.slice(0, 10)) linhas.push(`${diaMes(e.data)}  ${e.nome}  ${e.valor > 0 ? '+' : '−'}${num(Math.abs(e.valor))}  fica ${num(e.saldo)}`);
  }
  if (d.gastos.categorias.length) {
    linhas.push('', 'Para onde foi');
    for (const [nome, valor] of d.gastos.categorias.slice(0, 6)) linhas.push(`${nome}: ${brl(valor)}`);
  }
  const reservas = repo.reservas(db);
  if (reservas.length) linhas.push('', 'Guardado', ...reservas.map(r => `${r.nome}: ${brl(r.valor)}`));
  return linhas.join('\n');
}

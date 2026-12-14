// Relatório para levar no celular: vira PDF pela impressão do navegador (css/relatorio.css).
import * as repo from '../db/repositorio.js';
import { balanco, semFolha, soma, parcelamento, resumoGastos, previsaoCaixa } from '../dominio/calculos.js';
import { nomeMes, deIndice, mesDeHoje } from '../dominio/meses.js';
import { brl, num, esc } from './formato.js';
import { proximos } from '../telas/inicio.js';
import { mascote } from './mascote.js';

const MESES_DETALHADOS = 3;
const hoje = () => new Date().toLocaleDateString('pt-BR');
const tabela = (cabecalho, linhas) => `<table><thead><tr>${cabecalho.map(c => `<th>${c}</th>`).join('')}</tr></thead>
  <tbody>${linhas.map(l => `<tr>${l.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const bloco = (titulo, corpo) => `<section><h2>${titulo}</h2>${corpo}</section>`;

function mesDetalhado(db, contas, mes) {
  const itens = repo.mensal(db, mes), pagas = repo.contasPagas(db, mes), pagos = repo.itensPagos(db, mes);
  const recebidos = repo.recebidos(db, mes);
  const porConta = contas.filter(c => c.tipo !== 'folha')
    .sort((a, b) => (a.dia_vence || 99) - (b.dia_vence || 99))
    .map(c => {
      const doMes = itens.filter(i => i.conta_id === c.id);
      if (!doMes.length) return '';
      return `<h3><span>${esc(c.nome)}${c.dia_vence ? ` · dia ${c.dia_vence}` : ''}${pagas.has(c.id) ? ' · paga' : ''}</span><b>${brl(soma(doMes))}</b></h3>
        ${tabela(['Item', 'Valor'], doMes.map(i => [
          `${pagas.has(c.id) || pagos.has(i.id) ? '✓ ' : ''}${esc(i.descricao)}${i.parcela ? ` <small>${i.parcela}/${i.parc_total}</small>` : ''}`,
          brl(i.valor)]))}`;
    }).join('');
  const entradas = repo.receitas(db, mes);
  return bloco(`${nomeMes(mes)}: o que pagar`, porConta || '<p>Nada lançado.</p>')
    + bloco(`${nomeMes(mes)}: o que entra`, entradas.length
      ? tabela(['Entrada', 'Valor'], entradas.map(r => [`${recebidos.has(r.id) ? '✓ ' : ''}${esc(r.descricao)}`, brl(r.valor)])) : '<p>Nada previsto.</p>');
}

export function relatorio(db, meses) {
  const atual = meses.includes(mesDeHoje()) ? mesDeHoje() : meses[0];
  const futuros = meses.filter(m => m >= atual);
  const contas = repo.contas(db), saldo = repo.saldo(db), pendencias = repo.pendencias(db);

  const previsto = saldo && previsaoCaixa({ saldo: saldo.valor, proventos: repo.receitas(db, atual), recebidos: repo.recebidos(db, atual),
    itens: repo.mensal(db, atual), pagas: repo.contasPagas(db, atual), itensPagos: repo.itensPagos(db, atual) });

  const panorama = futuros.map(m => {
    const b = balanco(repo.mensal(db, m), repo.receitas(db, m));
    // no mês corrente vale o caixa previsto, o mesmo número de "Hoje"
    const sobra = m === atual && previsto ? previsto.previsto : b.sobra;
    return [nomeMes(m), brl(b.liquido), brl(b.gastos), `<b class="${sobra < 0 ? 'neg' : ''}">${brl(sobra)}</b>`];
  });

  const cartoes = contas.filter(c => c.tipo === 'cartao').map(c => {
    const r = repo.retratoLimite(db, c.id);
    const faturas = futuros.slice(0, MESES_DETALHADOS)
      .map(m => `${nomeMes(m)} ${brl(soma(repo.mensal(db, m).filter(i => i.conta_id === c.id)))}`).join('<br>');
    const dados = [c.dia_fecha && `fecha ${c.dia_fecha}`, c.dia_vence && `vence ${c.dia_vence}`,
      c.limite_total && `limite ${brl(c.limite_total)}`, r && `livre ${brl(r.limite_disponivel)}`].filter(Boolean).join('<br>');
    return [`<b>${esc(c.nome)}</b><br><small>${dados}</small>`, faturas];
  });

  const parcelas = repo.lancamentos(db).filter(l => l.parc_total).map(l => ({ ...l, ...parcelamento(l, atual) }))
    .filter(l => l.restantes > 0).sort((a, b) => a.fim - b.fim);

  const movimentos = repo.movimentos(db), real = movimentos.length && resumoGastos(movimentos);

  return `<header>${mascote('mapa', '')}<div><h1>Frogu</h1><p>Retrato de ${hoje()}</p></div></header>
    ${saldo ? bloco(`Na conta hoje: ${brl(saldo.valor)}`, tabela(['Data', 'Valor', 'Fica'], proximos(db).eventos.map(e => [
      `${e.data.slice(8)}/${e.data.slice(5, 7)} ${esc(e.nome)}`, `${e.valor > 0 ? '+' : ''}${num(e.valor)}`,
      `<b class="${e.saldo < 0 ? 'neg' : ''}">${num(e.saldo)}</b>`]))) : ''}
    ${bloco('Próximos meses', tabela(['Mês', 'Líquido', 'Contas', 'Sobra'], panorama))}
    ${futuros.slice(0, MESES_DETALHADOS).map(m => mesDetalhado(db, contas, m)).join('')}
    ${cartoes.length ? bloco('Cartões', tabela(['Cartão', 'Faturas'], cartoes)) : ''}
    ${parcelas.length ? bloco('Parcelamentos em aberto', tabela(['Compra', 'Falta'], parcelas.map(l => [
      `${esc(l.descricao)}<br><small>${l.pagas}/${l.parc_total} · ${brl(l.valor)}/mês · até ${nomeMes(deIndice(l.fim))}</small>`, brl(l.saldo)]))
      + `<p class="total">Total: <b>${brl(parcelas.reduce((t, l) => t + l.saldo, 0))}</b></p>`) : ''}
    ${real ? bloco(`Para onde foi (${real.dias} dias, ${brl(real.porDia)} por dia)`,
      tabela(['Categoria', 'Valor'], real.categorias.map(([n, v]) => [esc(n), brl(v)]))
      + tabela(['Onde mais pesou', 'Valor'], real.lugares.slice(0, 8).map(([n, v]) => [esc(n), brl(v)]))) : ''}
    ${pendencias.length ? bloco('A confirmar', `<ul>${pendencias.map(p => `<li><b>${esc(p.descricao)}</b>: ${esc(p.revisar)}</li>`).join('')}</ul>`) : ''}
    ${semFolha(repo.mensal(db, atual)).length ? '' : '<p>Sem contas no mês atual.</p>'}`;
}

/** Monta o relatório e abre a impressão; em "Destino" é só escolher "Salvar como PDF". */
export async function imprimirRelatorio(db, meses) {
  const area = document.querySelector('#relatorio') ?? document.body.appendChild(Object.assign(document.createElement('article'), { id: 'relatorio' }));
  area.innerHTML = relatorio(db, meses);
  await Promise.all([...area.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
  const titulo = document.title;
  document.title = `frogu-${new Date().toLocaleDateString('sv')}`; // nome sugerido do arquivo
  addEventListener('afterprint', () => { document.title = titulo; area.remove(); }, { once: true });
  print();
}

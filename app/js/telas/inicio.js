// Início olha para a frente a partir de hoje: datas, e não o mês escolhido.
import * as repo from '../db/repositorio.js';
import { banco, gravar } from '../db/banco.js';
import { soma, resumoGastos } from '../dominio/calculos.js';
import { agenda, folga, diasEntre } from '../dominio/agenda.js';
import { nomeMes, somarMeses, mesDeHoje } from '../dominio/meses.js';
import { brl, num, esc, centavos } from '../ui/formato.js';
import { lista, linhaAbrir } from '../ui/componentes.js';
import { avatar, corMarca, objeto } from '../ui/marcas.js';
import { mascote, recado, festejar } from '../ui/mascote.js';
import { icone } from '../ui/icones.js';
import { avisar } from '../ui/aviso.js';
import { abrirCaixa, fecharEditor, campoValor } from '../ui/editor.js';
import { blocosOrcamento } from './planejar.js';
import { formCartao } from './ajustes.js';
import { abrirFatura } from '../ui/fatura.js';

export const hojeIso = () => new Date().toLocaleDateString('sv');
const MESES_A_FRENTE = 2;
const curta = d => `${d.slice(8)}/${d.slice(5, 7)}`;
const semana = d => new Date(`${d}T12:00`).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');

function quando(d, hoje) {
  const n = diasEntre(hoje, d);
  return n < 0 ? 'atrasado' : n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `em ${n} dias`;
}

/** Monta a agenda do banco: desde o mês do último saldo informado até alguns meses à frente. */
export function proximos(db, hoje = hojeIso()) {
  const atual = hoje.slice(0, 7), s = repo.saldo(db);
  const inicio = [s?.data.slice(0, 7) ?? atual, atual].sort()[0];
  const fim = somarMeses(atual, MESES_A_FRENTE);
  const meses = repo.meses(db).filter(m => m >= inicio && m <= fim).map(mes => ({
    mes, itens: repo.mensal(db, mes), receitas: repo.receitas(db, mes), pagas: repo.contasPagas(db, mes),
    itensPagos: repo.itensPagos(db, mes), recebidos: repo.recebidos(db, mes),
  }));
  return { hoje, saldo: s, contas: repo.contas(db), meses, eventos: agenda({ hoje, saldo: s?.valor ?? null, contas: repo.contas(db), meses }) };
}

const ACOES = { entrada: 'receber', cartao: 'pagar', item: 'pagarItem' };
const botaoCheck = (acao, id, mes, marcado, titulo) =>
  `<button class="check" data-acao="${acao}" data-id="${id}" data-mes="${mes}" aria-pressed="${marcado}" title="${titulo}">${icone('ok')}</button>`;

/** Ajusta quantas vezes houve no mês, para o que se paga por vez. */
function contador(i, mes) {
  const passo = (d, sinal, rotulo) => `<button class="passo" data-acao="quantos" data-id="${i.id}" data-mes="${mes}" data-d="${d}" aria-label="${rotulo}" ${i.qtd + d < 0 ? 'disabled' : ''}>${sinal}</button>`;
  return `<span class="contador">${passo(-1, '−', 'Uma a menos')}<span>${i.qtd} × ${brl(i.unitario)}</span>${passo(1, '+', 'Uma a mais')}</span>`;
}

function linhaEvento(e) {
  const entrada = e.tipo === 'entrada';
  const detalhe = e.tipo === 'cartao' ? `<button class="ligacao" data-acao="verFatura" data-id="${e.id}" data-mes="${e.mes}">ver ${e.itens} ${e.itens === 1 ? 'compra' : 'compras'}</button>`
    : e.tipo === 'item' ? [e.conta, e.item.parcela && `${e.item.parcela}/${e.item.parc_total}`].filter(Boolean).map(esc).join(' · ') : 'entrada';
  return `<div class="linha">
    ${botaoCheck(ACOES[e.tipo], e.id, e.mes, false, entrada ? 'Marcar como recebido' : 'Marcar como paga')}
    ${entrada ? objeto('cofrinho') : avatar(e.nome, e.item?.categoria)}
    <div class="texto"><span class="nome">${esc(e.nome)}</span><small>${detalhe}</small>${e.item?.qtd == null ? '' : contador(e.item, e.mes)}</div>
    <div class="valores"><b class="${entrada ? 'entra' : ''}">${entrada ? '+' : ''}${num(e.valor)}</b>
      ${e.saldo == null ? '' : `<small class="valor ${e.saldo < 0 ? 'alerta' : ''}">fica ${num(e.saldo)}</small>`}</div></div>`;
}

function linhaDoTempo({ eventos, hoje }) {
  if (!eventos.length) return recado('dormindo', 'Nada pendente nos próximos meses.');
  const dias = Object.entries(Object.groupBy(eventos, e => e.data));
  return dias.map(([d, doDia]) => `<h3 class="dia ${doDia[0].atrasado ? 'alerta' : ''}"><span>${semana(d)}, ${curta(d)}</span><small>${quando(d, hoje)}</small></h3>
    <div class="lista">${doDia.map(linhaEvento).join('')}</div>`).join('');
}

/** O que já foi marcado no mês corrente, para conferir ou desfazer. */
function feitos({ meses, contas, hoje }) {
  const m = meses.find(x => x.mes === hoje.slice(0, 7));
  if (!m) return '';
  const linha = (acao, id, nome, valor, antes) => `<div class="linha paga">${botaoCheck(acao, id, m.mes, true, 'Desmarcar')}${antes}
    <div class="texto"><span class="nome">${esc(nome)}</span></div><b>${num(valor)}</b></div>`;
  const linhas = [
    ...contas.filter(c => c.tipo === 'cartao' && m.pagas.has(c.id)).map(c => linha('pagar', c.id, c.nome, soma(m.itens.filter(i => i.conta_id === c.id)), avatar(c.nome))),
    ...m.itens.filter(i => m.itensPagos.has(i.id)).map(i => linha('pagarItem', i.id, i.descricao, i.valor, avatar(i.descricao, i.categoria))),
    ...m.receitas.filter(r => m.recebidos.has(r.id)).map(r => linha('receber', r.id, r.descricao, r.valor, objeto('cofrinho'))),
  ];
  return linhas.length ? `<details class="feitos"><summary>Já resolvido em ${nomeMes(m.mes)} (${linhas.length})</summary><div class="lista">${linhas.join('')}</div></details>` : '';
}

const numeros = pares => `<div class="numeros">${pares.map(([r, v, alerta]) =>
  `<div><span>${r}</span><b class="valor ${alerta ? 'alerta' : ''}">${v}</b></div>`).join('')}</div>`;
const atalho = (acao, nome, rotulo) => `<button data-acao="${acao}"><i>${icone(nome)}</i>${rotulo}</button>`;

function topo({ eventos, hoje, saldo }) {
  const f = saldo && folga(eventos, hoje, saldo.valor);
  const entra = soma(eventos.filter(e => e.tipo === 'entrada'));
  const sai = -soma(eventos.filter(e => e.tipo !== 'entrada'));
  const ate = eventos.at(-1)?.data;
  return `<section class="topo">${mascote(f && !f.agora.porDia ? 'chuva' : 'acenando', 'heroi')}<span>Na conta hoje, ${curta(hoje)}</span>
    <strong class="valor ${saldo?.valor < 0 ? 'alerta' : ''}">${saldo ? brl(saldo.valor) : 'informe o saldo'}</strong>
    ${f ? `<p class="hoje-da">Dá <b class="valor">${brl(f.agora.porDia)}</b> por dia até ${f.entrada ? curta(f.entrada) : curta(ate)}${f.depois ? `. Contando o que entra depois, a média vai a <b class="valor">${brl(f.depois.porDia)}</b>` : ''}.</p>` : ''}
    ${ate ? numeros([[`Entra até ${curta(ate)}`, brl(entra)], [`Sai até ${curta(ate)}`, brl(sai)],
      [`Fica em ${curta(ate)}`, brl((saldo?.valor ?? 0) + entra - sai), (saldo?.valor ?? 0) + entra - sai < 0]]) : ''}
    <div class="atalhos">${atalho('novo', 'mais', 'Gasto')}${atalho('novaEntrada', 'salario', 'Entrada')}
      ${atalho('corrigirSaldo', 'saldo', 'Saldo')}${atalho('irImportar', 'importar', 'Importar')}</div></section>`;
}

function cartoes(db, contas, hoje) {
  const todos = repo.mensalTodos(db), atual = hoje.slice(0, 7);
  const blocos = contas.filter(c => c.tipo === 'cartao').map(c => {
    const doCartao = todos.filter(i => i.conta_id === c.id);
    const ref = doCartao.map(i => i.mes).filter(m => m >= atual && !repo.contasPagas(db, m).has(c.id)).sort()[0] ?? atual;
    const r = repo.retratoLimite(db, c.id);
    const uso = r && c.limite_total ? 1 - r.limite_disponivel / c.limite_total : null;
    return `<button class="cartao" style="--marca:${corMarca(c.nome)}" data-acao="verFatura" data-id="${c.id}" data-mes="${ref}">
      <span class="quem">${avatar(c.nome)}${esc(c.nome)}</span>
      <span class="rotulo">${c.dia_vence ? `Vence ${String(c.dia_vence).padStart(2, '0')}/${ref.slice(5)}` : `Fatura de ${nomeMes(ref)}`}</span>
      <b class="valor">${brl(soma(doCartao.filter(i => i.mes === ref)))}</b>
      ${uso == null ? '' : `<span class="trilho"><span style="width:${Math.min(1, uso) * 100}%"></span></span>
        <span class="rotulo valor">${r.limite_disponivel <= 0 ? 'Limite estourado' : `${brl(r.limite_disponivel)} livres`}</span>`}
    </button>`;
  });
  return blocos.length ? `<section class="z-cartoes"><h2>Cartões</h2><div class="cartoes">${blocos.join('')}</div></section>` : '';
}

const secao = (zona, titulo, corpo, extra = '') => `<section class="z-${zona}"><h2>${titulo}${extra}</h2>${corpo}</section>`;
/** Na tela larga vira coluna; no celular se dissolve e vale a ordem das zonas. */
const coluna = partes => `<div class="coluna">${partes.join('')}</div>`;

const CENAS = { PC: 'montando', 'Eletrônicos': 'montando', Viagem: 'ferias', 'Saúde': 'diva', 'Empréstimo': 'corrente' };

/** Marca e, se descontou do saldo, oferece manter o saldo como estava. */
async function marcar(tipo, id, mes, alternar, valor, cena = 'pulando') {
  await gravar(db => alternar(db, id, mes, valor));
  const marcado = (tipo === 'item' ? repo.itensPagos : repo.contasPagas)(banco(), mes).has(id);
  if (marcado) festejar(cena);
  if (marcado && repo.saldo(banco())) avisar(`Saldo −${brl(valor)}`, async () => {
    await gravar(db => repo.jaEstavaNoSaldo(db, tipo, id, mes));
    document.querySelector('nav [data-aba=inicio]').click();
  }, 'Já estava no saldo');
}

export default {
  id: 'inicio', rotulo: 'Início', titulo: 'Início', icone: 'inicio',
  render({ db }) {
    const p = proximos(db);
    const movs = repo.movimentos(db), real = movs.length && resumoGastos(movs);
    const pend = repo.pendencias(db), tetos = blocosOrcamento(db, mesDeHoje());
    return coluna([topo(p), secao('pagar', 'Daqui pra frente', linhaDoTempo(p) + feitos(p))])
      + coluna([
        cartoes(db, p.contas, p.hoje),
        real ? secao('gasto', 'Gasto real', linhaAbrir('verGastos', 0, objeto('feira'),
          `${brl(real.porDia)} por dia`, `<b class="valor">${brl(real.total)}</b>`)) : '',
        tetos.length ? secao('orcamento', 'Orçamento', lista(tetos)) : '',
        pend.length ? secao('pendencias', 'Pendências', linhaAbrir('verPendencias', 0, objeto('sino'), `${pend.length} itens a confirmar`)) : '',
      ]);
  },
  formularios: {
    async saldo(_, v) {
      const valor = centavos(v.saldo);
      if (valor == null || Number.isNaN(valor)) return 'Valor inválido.';
      await gravar(db => repo.informarSaldo(db, valor, hojeIso()));
      fecharEditor();
    },
  },
  acoes: {
    corrigirSaldo() {
      abrirCaixa('Saldo em conta', `<form data-form="saldo">${campoValor('saldo', repo.saldo(banco())?.valor, 'Quanto tem agora')}
        <p class="nota">Daí em diante ele acompanha o que você marcar como pago ou recebido.</p>
        <div class="fixo"><button class="prim">Salvar</button></div></form>`);
      return false;
    },
    verPendencias() {
      abrirCaixa('A confirmar', repo.pendencias(banco()).map(p => `<div class="pend"><b>${esc(p.descricao)}</b><p>${esc(p.revisar)}</p>
        <div class="acoes"><button data-acao="editar" data-id="${p.id}">Editar</button><button class="prim" data-acao="confirmar" data-id="${p.id}">Está certo</button></div></div>`).join(''));
      return false;
    },
    verGastos(estado) { estado.aba = 'gastos'; },
    verFatura(_, { id, mes }) { abrirFatura(banco(), Number(id), mes); return false; },
    editarCartao(estado, { id }) { formCartao(banco(), Number(id), estado); return false; },
    irImportar() { document.querySelector('nav [data-aba=lancamentos]').click(); document.querySelector('[data-acao=importarCsv]').click(); return false; },
    async pagar(_, { id, mes }) {
      await marcar('conta', Number(id), mes, repo.alternarPago,
        soma(repo.mensal(banco(), mes).filter(i => i.conta_id === Number(id))));
    },
    async quantos(_, { id, d, mes }) {
      const item = repo.mensal(banco(), mes).find(i => i.id === Number(id));
      await gravar(db => repo.definirQuantidade(db, item.id, mes, item.qtd + Number(d)));
    },
    async pagarItem(_, { id, mes }) {
      const item = repo.mensal(banco(), mes).find(i => i.id === Number(id));
      await marcar('item', item.id, mes, repo.alternarItemPago, item.valor,
        item.parcela && item.parcela === item.parc_total ? 'corrente' : CENAS[item.categoria]);
    },
    async receber(_, { id, mes }) {
      const r = repo.receitas(banco(), mes).find(x => x.id === Number(id));
      await gravar(db => {
        // o salário (provento fixo) entra líquido dos descontos em folha
        const descontos = r.recorrente ? soma(repo.mensal(db, mes).filter(i => i.conta_tipo === 'folha')) : 0;
        repo.alternarRecebido(db, r.id, mes, r.valor - descontos);
      });
      if (repo.recebidos(banco(), mes).has(r.id)) festejar(/13|d[ée]cimo/i.test(r.descricao) ? 'presente' : 'moedas');
    },
  },
};

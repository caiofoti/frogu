// Criar, editar e excluir contas; catálogo de cartões conhecidos.
import * as repo from '../../db/repositorio.js';
import { banco, gravar } from '../../db/banco.js';
import { num, esc, centavos } from '../../ui/formato.js';
import { avatar } from '../../ui/avatar.js';
import { escolha, escolhaMes, botao } from '../../ui/componentes.js';
import { abrirCaixa, fecharCaixa, campo } from '../../ui/janela.js';
import { recado } from '../../ui/mascote.js';
import { CARTOES, semAcento } from '../../config/cartoes.js';
import { CORES_SERIE, TIPOS_CONTA } from '../../config/app.js';

const valor = v => v != null ? num(v) : '';
const DIA = 'type="number" min="1" max="31"';

/** Primeira cor de gráfico ainda livre; 0 (cinza) quando acabam. */
const corLivre = contas => Array.from({ length: CORES_SERIE }, (_, i) => i + 1).find(n => !contas.some(c => c.cor === n)) ?? 0;

export function formConta(db, id, { mes, meses }) {
  const c = repo.registro(db, 'conta', id);
  const retrato = repo.retratoLimite(db, c.id);
  const m = retrato?.mes ?? mes, f = repo.fatura(db, c.id, m);
  const cartao = c.tipo === 'cartao';
  abrirCaixa(esc(c.nome), `<form data-form="cartao" data-id="${c.id}">
    ${retrato?.limite_disponivel <= 0 ? recado('tesoura', 'Sem limite. Hora de segurar.') : ''}
    ${cartao ? `<div class="par">${campo('Fatura informada', 'valor_informado', valor(f?.valor_informado))}${campo('Limite livre', 'limite_disponivel', valor(f?.limite_disponivel))}</div>
    <div class="par">${campo('Limite total', 'limite_total', valor(c.limite_total))}${campo('Fecha no dia', 'dia_fecha', c.dia_fecha, DIA)}</div>` : ''}
    ${c.tipo === 'folha' ? '<p class="nota">Descontos em folha saem junto com o salário.</p>' : campo('Vence no dia', 'dia_vence', c.dia_vence, DIA)}
    ${cartao ? `<fieldset><legend>Mês desta fatura</legend>${escolhaMes('mes', meses, m)}</fieldset>` : ''}
    ${repo.contaEmUso(db, c.id) ? '' : botao('excluirConta', 'Excluir (sem lançamentos)', { classe: 'alerta', dados: { id: c.id } })}
    <div class="fixo"><button class="prim">Salvar</button></div></form>`);
}

function catalogo(db) {
  const tem = new Set(repo.contas(db).map(c => semAcento(c.nome)));
  return Object.entries(Object.groupBy(CARTOES, c => c.grupo)).map(([grupo, lista]) => `<section><h3>${grupo}</h3><div>
    ${lista.map(c => `<button type="button" data-acao="addCartao" data-id="${c.id}" data-busca="${esc(semAcento([c.nome, ...c.apelidos].join(' ')))}"
      ${tem.has(semAcento(c.nome)) ? 'disabled' : ''}>${avatar(c.nome)}${esc(c.nome)}</button>`).join('')}</div></section>`).join('');
}

function buscarNoCatalogo(campoBusca) {
  const termo = semAcento(campoBusca.value);
  for (const g of document.querySelectorAll('.catalogo section')) {
    for (const b of g.querySelectorAll('button')) b.hidden = !b.dataset.busca.includes(termo);
    g.hidden = !g.querySelector('button:not([hidden])');
  }
}

export const acoesCartao = {
  abrirConta(estado, { id }) { formConta(banco(), Number(id), estado); return false; },
  editarCartao(estado, { id }) { formConta(banco(), Number(id), estado); return false; },
  novaConta() {
    abrirCaixa('Novo cartão ou conta', `<input type="search" placeholder="Buscar banco ou loja" data-filtra aria-label="Buscar cartão">
      <div class="catalogo">${catalogo(banco())}</div>
      <form data-form="conta"><input class="grande" name="nome" required placeholder="Não está na lista? Digite o nome">
      ${escolha('tipo', Object.entries(TIPOS_CONTA), 'cartao')}<div class="fixo"><button class="prim">Criar</button></div></form>`);
    document.querySelector('[data-filtra]').addEventListener('input', e => buscarNoCatalogo(e.target));
    return false;
  },
  async addCartao(estado, { id }) {
    const { nome } = CARTOES.find(c => c.id === id);
    let novo;
    await gravar(db => { novo = repo.inserir(db, 'conta', { nome, tipo: 'cartao', cor: corLivre(repo.contas(db)) }); });
    formConta(banco(), novo, estado); // já pede limite, fechamento e vencimento
  },
  async excluirConta(_, { id }) {
    if (!confirm('Excluir esta conta?')) return false;
    await gravar(db => repo.excluir(db, 'conta', Number(id)));
    fecharCaixa();
  },
};

export const formulariosCartao = {
  async cartao(_, v, form) {
    const conta = repo.registro(banco(), 'conta', Number(form.dataset.id));
    const n = Object.fromEntries(['valor_informado', 'limite_disponivel', 'limite_total'].map(k => [k, centavos(v[k] ?? '')]));
    if (Object.values(n).some(Number.isNaN)) return 'Valor inválido.';
    await gravar(db => {
      const campos = { dia_vence: Number(v.dia_vence) || null };
      if (conta.tipo === 'cartao') {
        Object.assign(campos, { limite_total: n.limite_total, dia_fecha: Number(v.dia_fecha) || null });
        repo.salvarFatura(db, { conta_id: conta.id, mes: v.mes, valor_informado: n.valor_informado, limite_disponivel: n.limite_disponivel });
      }
      repo.atualizar(db, 'conta', conta.id, campos);
    });
    fecharCaixa();
  },
  async conta(_, v) {
    const nome = v.nome.trim();
    let repetida = false;
    await gravar(db => {
      const contas = repo.contas(db);
      repetida = contas.some(c => c.nome.toLowerCase() === nome.toLowerCase());
      if (repetida || !nome) return;
      repo.inserir(db, 'conta', { nome, tipo: v.tipo, cor: v.tipo === 'folha' ? 0 : corLivre(contas) });
    });
    if (repetida) return 'Já existe uma conta com esse nome.';
    fecharCaixa();
  },
};

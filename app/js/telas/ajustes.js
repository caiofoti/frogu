import * as repo from '../db/repositorio.js';
import { banco, gravar, exportar, importar, importarPacote } from '../db/banco.js';
import { avisar } from '../ui/aviso.js';
import { baixar } from '../ui/baixar.js';
import { num, esc, centavos } from '../ui/formato.js';
import { avatar } from '../ui/marcas.js';
import { escolha, escolhaMes, linhaAbrir } from '../ui/componentes.js';
import { abrirCaixa, fecharEditor } from '../ui/editor.js';
import { icone } from '../ui/icones.js';
import { PALETAS } from '../config.js';
import { aplicarPaleta, paletaAtual } from '../ui/tema.js';
import { CORES_SERIE, TIPOS_CONTA } from '../config.js';
import { CARTOES, semAcento } from '../catalogo.js';
import { recado } from '../ui/mascote.js';
import { imprimirRelatorio } from '../ui/relatorio.js';

const valor = v => v != null ? num(v) : '';
const campo = (rotulo, nome, v, extra = 'inputmode="decimal"') =>
  `<label class="campo">${rotulo}<input name="${nome}" ${extra} value="${v ?? ''}"></label>`;
const dia = 'type="number" min="1" max="31"';

/** Primeira cor de gráfico ainda livre; 0 (cinza) quando acabam. */
const corLivre = contas => Array.from({ length: CORES_SERIE }, (_, i) => i + 1).find(n => !contas.some(c => c.cor === n)) ?? 0;

function catalogo(db) {
  const tem = new Set(repo.contas(db).map(c => semAcento(c.nome)));
  return Object.entries(Object.groupBy(CARTOES, c => c.grupo)).map(([grupo, lista]) => `<section><h3>${grupo}</h3><div>
    ${lista.map(c => `<button type="button" data-acao="addCartao" data-id="${c.id}" data-busca="${esc(semAcento([c.nome, ...c.apelidos].join(' ')))}"
      ${tem.has(semAcento(c.nome)) ? 'disabled' : ''}>${avatar(c.nome)}${esc(c.nome)}</button>`).join('')}</div></section>`).join('');
}

export function formCartao(db, id, { mes, meses }) {
  const c = repo.registro(db, 'conta', id);
  const m = repo.retratoLimite(db, c.id)?.mes ?? mes;
  const f = repo.fatura(db, c.id, m);
  abrirCaixa(esc(c.nome), `<form data-form="cartao" data-id="${c.id}">
    ${repo.retratoLimite(db, c.id)?.limite_disponivel <= 0 ? recado('tesoura', 'Sem limite. Hora de segurar.') : ''}
    <div class="par">${campo('Fatura informada', 'valor_informado', valor(f?.valor_informado))}${campo('Limite livre', 'limite_disponivel', valor(f?.limite_disponivel))}</div>
    <div class="par">${campo('Limite total', 'limite_total', valor(c.limite_total))}${campo('Fecha no dia', 'dia_fecha', c.dia_fecha, dia)}</div>
    <div class="par">${campo('Vence no dia', 'dia_vence', c.dia_vence, dia)}</div>
    <fieldset><legend>Mês desta fatura</legend>${escolhaMes('mes', meses, m)}</fieldset>
    ${repo.contaEmUso(db, c.id) ? '' : `<button type="button" data-acao="excluirConta" data-id="${c.id}">Excluir cartão sem lançamentos</button>`}
    <div class="fixo"><button class="prim">Salvar</button></div></form>`);
}

export default {
  id: 'ajustes', extra: true, rotulo: 'Ajustes', titulo: 'Ajustes', icone: 'ajustes',
  render({ db }) {
    const cfg = repo.config(db);
    return `<section><h2>Aparência</h2><div class="paletas">${PALETAS.map(p => `<button data-acao="paleta" data-id="${p.id}" aria-pressed="${p.id === paletaAtual()}">
        <span>${p.amostra.map(c => `<i style="background:${c}"></i>`).join('')}</span>${p.nome}</button>`).join('')}</div></section>
      <section><h2>Cartões</h2><div class="lista">${repo.contas(db).filter(c => c.tipo === 'cartao')
        .map(c => linhaAbrir('abrirCartao', c.id, avatar(c.nome), c.nome)).join('')}
        ${linhaAbrir('novaConta', 0, `<span class="avatar">${icone('mais')}</span>`, 'Nova conta')}</div></section>
      <section><h2>Período</h2><form data-form="periodo"><div class="par">
          ${campo('De', 'mes_inicial', cfg.mes_inicial, 'type="month" required')}
          ${campo('Até', 'mes_final', cfg.mes_final, 'type="month" required')}</div>
          <button>Salvar período</button></form></section>
      <section><h2>Levar no celular</h2><p class="nota">Contas, faturas, parcelas e gastos em um PDF no formato de celular.</p>
          <div class="acoes"><button data-acao="relatorio">Exportar PDF</button></div></section>
      <section><h2>Backup</h2>${recado('arquivo', 'Os dados ficam só neste aparelho.')}
          <div class="acoes"><button data-acao="exportar">Exportar .sqlite</button><button data-acao="exportarCsv">Planilha .csv</button><label class="botao">Importar<input data-arquivo="importar" type="file" hidden></label></div></section>`;
  },
  acoes: {
    paleta(_, { id }) { aplicarPaleta(id); },
    abrirCartao(estado, { id }) { formCartao(banco(), Number(id), estado); return false; },
    novaConta() {
      abrirCaixa('Novo cartão ou conta', `<input type="search" placeholder="Buscar banco ou loja" data-filtra aria-label="Buscar cartão">
        <div class="catalogo">${catalogo(banco())}</div>
        <form data-form="conta"><input class="grande" name="nome" required placeholder="Não está na lista? Digite o nome">
        ${escolha('tipo', Object.entries(TIPOS_CONTA), 'cartao')}<div class="fixo"><button class="prim">Criar</button></div></form>`);
      return false;
    },
    async addCartao(estado, { id }) {
      const { nome } = CARTOES.find(c => c.id === id);
      let novo;
      await gravar(db => { novo = repo.inserir(db, 'conta', { nome, tipo: 'cartao', cor: corLivre(repo.contas(db)) }); });
      formCartao(banco(), novo, estado); // já pede limite, fechamento e vencimento
    },
    async excluirConta(_, { id }) {
      if (!confirm('Excluir este cartão?')) return false;
      await gravar(db => repo.excluir(db, 'conta', Number(id)));
      fecharEditor();
    },
    async relatorio({ meses }) {
      await imprimirRelatorio(banco(), meses);
      return false;
    },
    exportar() {
      baixar(exportar(), `frogu-${new Date().toLocaleDateString('sv')}.sqlite`, 'application/octet-stream');
      return false;
    },
    exportarCsv() {
      // apóstrofo impede a planilha de tratar texto como fórmula
      const celula = t => `"${String(t).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
      const linhas = repo.mensalTodos(banco()).map(i => [i.mes, i.conta, i.categoria, i.descricao, i.tipo,
        i.parcela ? `${i.parcela}/${i.parc_total}` : '', num(i.valor)].map(celula).join(';'));
      baixar('\uFEFF' + ['Mês;Conta;Categoria;Descrição;Tipo;Parcela;Valor', ...linhas].join('\r\n'), 'frogu.csv', 'text/csv');
      return false;
    },
    async importar(_, __, arquivo) {
      const bytes = new Uint8Array(await arquivo.arrayBuffer());
      const eJson = bytes[0] === 123 || arquivo.name.endsWith('.json'); // "{"
      if (!confirm(eJson ? 'Aplicar este pacote de dados? Uma cópia do banco atual é guardada antes.'
        : 'Substituir todos os dados atuais pelo backup?')) return;
      try {
        if (!eJson) return await importar(bytes);
        const r = await importarPacote(JSON.parse(new TextDecoder().decode(bytes)));
        avisar(`${r.novos} novos, ${r.atualizados} ajustados, ${r.removidos} removidos, ${r.movimentos} movimentações`);
      } catch (e) { alert(eJson ? e.message : 'Arquivo não é um backup deste app.'); }
    },
  },
  formularios: {
    async cartao(_, v, form) {
      const n = Object.fromEntries(['valor_informado', 'limite_disponivel', 'limite_total'].map(k => [k, centavos(v[k])]));
      if (Object.values(n).some(Number.isNaN)) return 'Valor inválido.';
      const id = Number(form.dataset.id);
      await gravar(db => {
        repo.atualizar(db, 'conta', id, { limite_total: n.limite_total,
          dia_fecha: Number(v.dia_fecha) || null, dia_vence: Number(v.dia_vence) || null });
        repo.salvarFatura(db, { conta_id: id, mes: v.mes, valor_informado: n.valor_informado, limite_disponivel: n.limite_disponivel });
      });
      fecharEditor();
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
      fecharEditor();
    },
    async periodo(_, v) {
      if (!v.mes_inicial || !v.mes_final || v.mes_final < v.mes_inicial) return 'Período inválido.';
      await gravar(db => ['mes_inicial', 'mes_final'].forEach(k => repo.salvarConfig(db, k, v[k])));
    },
  },
};

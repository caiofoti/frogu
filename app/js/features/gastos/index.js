// Gastos: o ritmo do mês, para onde foi e cada compra. Um só período na tela inteira.
import * as repo from '../../db/repositorio.js';
import { banco, gravar } from '../../db/banco.js';
import { gastosDoMes } from '../../dominio/calculos.js';
import { mesDeHoje, somarMeses, nomeMes, diaMes } from '../../dominio/meses.js';
import { proximos, hojeIso } from '../../servicos/projecao.js';
import { brl, num, esc, centavos } from '../../ui/formato.js';
import { coluna, secao, lista, linha, estatisticas, botao } from '../../ui/componentes.js';
import { avatar } from '../../ui/avatar.js';
import { abrirCaixa, fecharCaixa, campo } from '../../ui/janela.js';
import { colunas } from '../../ui/graficos.js';
import { mascote, recado } from '../../ui/mascote.js';
import { categorias } from './categorias.js';
import { movimentos as listaMovimentos } from './movimentos.js';

/** Frase que compara com o limite (mês atual) ou com o mês anterior. */
function leitura(db, mes, atual, anterior) {
  const pode = mes === mesDeHoje() ? proximos(db).folga?.seguro.porDia : null;
  if (pode != null) return { alerta: atual.porDia > pode, frase: `${atual.porDia > pode ? 'Acima' : 'Dentro'} dos <b class="valor">${brl(pode)}</b> livres por dia (linha tracejada).` };
  if (!anterior.total) return { frase: `Média de ${atual.dias} dias.` };
  const dif = atual.porDia - anterior.porDia;
  return { alerta: dif > 0, frase: `<b class="valor">${brl(Math.abs(dif))}</b> por dia a ${dif > 0 ? 'mais' : 'menos'} que o mês anterior.` };
}

function ritmo(db, mes, atual, anterior) {
  const { alerta, frase } = leitura(db, mes, atual, anterior);
  const pode = mes === mesDeHoje() ? proximos(db).folga?.seguro.porDia : undefined;
  const serie = atual.serie.map(d => ({ rotulo: diaMes(d.data), valor: d.valor, dica: `${diaMes(d.data)}: ${brl(d.valor)}` }));
  return `<section class="cartao-tela topo" style="--ordem:0">${mascote('lupa', 'heroi')}
    <span>Gasto por dia em ${nomeMes(mes)}</span><strong class="valor ${alerta ? 'alerta' : ''}" data-contar="${atual.porDia}">${brl(atual.porDia)}</strong>
    <p class="sub">${frase}</p>
    ${colunas(serie, pode)}
    ${estatisticas([['Total', brl(atual.total)], ['Miudezas até R$ 20', brl(atual.miudezas)]])}
  </section>`;
}

export default {
  id: 'gastos', rotulo: 'Gastos', titulo: 'Gastos', icone: 'carrinho', usaMes: true,
  render({ db, mes, tudo }) {
    const todos = repo.movimentos(db), hoje = hojeIso();
    const atual = gastosDoMes(todos, mes, hoje), anterior = gastosDoMes(todos, somarMeses(mes, -1), hoje);
    if (!atual.itens.length)
      return coluna(secao({ titulo: `Gastos em ${nomeMes(mes)}`, corpo: recado('vazio', 'Nenhuma compra neste mês. Cada gasto lançado aparece aqui.')
        + botao('novo', 'Novo gasto', { classe: 'prim largo' }) }));
    const lugares = atual.lugares.slice(0, 5).map(([nome, v]) => linha({ antes: avatar(nome), titulo: esc(nome), depois: `<b>${num(v)}</b>` }));
    return coluna(
      ritmo(db, mes, atual, anterior),
      secao({ titulo: 'Maiores destinos', corpo: lista(lugares), ordem: 2 }),
    ) + coluna(categorias(db, atual, anterior)) + coluna(listaMovimentos(atual.itens, tudo));
  },
  acoes: {
    irGastos(estado) { estado.aba = 'gastos'; estado.mes = mesDeHoje(); },
    categorizar(_, { id }) {
      const m = repo.movimentos(banco()).find(x => x.id === Number(id));
      abrirCaixa(esc(m.descricao), `<form data-form="categorizar" data-id="${m.id}">
        <div class="chips quebra">${repo.categorias(banco()).map(c => `<button type="button" data-preenche="categoria">${esc(c)}</button>`).join('')}</div>
        ${campo('Categoria', 'categoria', m.categoria, 'required')}
        <p class="nota">Vale para todas as compras com este nome.</p><div class="fixo"><button class="prim">Salvar</button></div></form>
        ${m.lancamento_id ? `<div class="rodape">${botao('editar', 'Editar valor ou excluir', { dados: { id: m.lancamento_id } })}</div>` : ''}`);
      return false;
    },
    editarTeto(_, { categoria }) {
      const teto = repo.orcamentos(banco()).find(o => o.categoria === categoria);
      abrirCaixa(esc(categoria), `<form data-form="orcamento" data-categoria="${esc(categoria)}">
        ${campo('Limite por mês (vazio remove)', 'limite', teto ? num(teto.limite) : '')}
        <div class="fixo"><button class="prim">Salvar</button></div></form>`);
      return false;
    },
  },
  formularios: {
    async categorizar(_, v, form) {
      const m = repo.movimentos(banco()).find(x => x.id === Number(form.dataset.id));
      await gravar(db => repo.recategorizar(db, m.descricao, v.categoria.trim()));
      fecharCaixa();
    },
    async orcamento(_, v, form) {
      const vazio = !v.limite.trim(), limite = centavos(v.limite);
      if (!vazio && !(limite > 0)) return 'Valor inválido.';
      await gravar(db => vazio
        ? repo.excluirOrcamento(db, repo.idCategoria(db, form.dataset.categoria))
        : repo.salvarOrcamento(db, form.dataset.categoria, limite));
      fecharCaixa();
    },
  },
};

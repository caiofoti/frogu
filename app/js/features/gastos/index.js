// Gastos: o ritmo do que sai de verdade, para onde foi e o que se repete todo mês.
import * as repo from '../../db/repositorio.js';
import { banco, gravar } from '../../db/banco.js';
import { resumoGastos, gastosPorDia, semFolha, soma } from '../../dominio/calculos.js';
import { mesDeHoje, diaMes } from '../../dominio/meses.js';
import { proximos } from '../../servicos/projecao.js';
import { brl, num, esc, centavos } from '../../ui/formato.js';
import { coluna, secao, lista, linha, total, estatisticas } from '../../ui/componentes.js';
import { avatar } from '../../ui/avatar.js';
import { abrirCaixa, fecharCaixa, campo } from '../../ui/janela.js';
import { colunas } from '../../ui/graficos.js';
import { mascote, recado } from '../../ui/mascote.js';
import { categorias } from './categorias.js';
import { movimentos as listaMovimentos } from './movimentos.js';
import { linhaItem } from '../mes/contas.js';

function ritmo(db, movimentos, real) {
  const pode = proximos(db).folga?.seguro.porDia;
  const dias = gastosPorDia(movimentos).map(d => ({ rotulo: diaMes(d.data), valor: d.valor, dica: `${diaMes(d.data)}: ${brl(d.valor)}` }));
  return `<section class="cartao-tela topo" style="--ordem:0">${mascote('lupa', 'heroi')}
    <span>Você gasta por dia, em média</span><strong class="valor ${pode != null && real.porDia > pode ? 'alerta' : ''}" data-contar="${real.porDia}">${brl(real.porDia)}</strong>
    <p class="sub">${pode == null ? `Nos últimos ${real.dias} dias com movimento.` : real.porDia > pode
      ? `Acima dos <b class="valor">${brl(pode)}</b> que cabem hoje.` : `Dentro dos <b class="valor">${brl(pode)}</b> que cabem hoje.`}</p>
    ${colunas(dias, pode)}
    ${estatisticas([[`Total em ${real.dias} dias`, brl(real.total)], ['Compras', String(real.itens.length)],
      ['Até R$ 20', brl(-soma(real.itens.filter(m => -m.valor < 2000)))]])}
  </section>`;
}

export default {
  id: 'gastos', rotulo: 'Gastos', titulo: 'Gastos', icone: 'carrinho',
  render({ db, tudo }) {
    const movimentos = repo.movimentos(db);
    const real = movimentos.length ? resumoGastos(movimentos) : null;
    const fixos = semFolha(repo.mensal(db, mesDeHoje())).filter(i => i.tipo === 'Fixo');
    const lugares = real?.lugares.slice(0, 5).map(([nome, v]) => linha({ antes: avatar(nome), titulo: esc(nome), depois: `<b>${num(v)}</b>` }));

    return coluna(
      real ? ritmo(db, movimentos, real)
        : secao({ titulo: 'Ritmo de gastos', corpo: recado('vazio', 'Importe um extrato ou pacote de dados em Ajustes para ver para onde o dinheiro vai.') }),
      real ? secao({ titulo: 'Onde mais pesou', corpo: lista(lugares), ordem: 3 }) : '',
    ) + coluna(
      categorias(db, real),
      secao({ titulo: 'Todo mês', extra: total(soma(fixos)), ordem: 2,
        corpo: lista(fixos.map(linhaItem), 'Nada fixo neste mês.') + (fixos.length ? `<p class="nota valor">${brl(soma(fixos) * 12)} por ano</p>` : '') }),
    ) + (real ? coluna(listaMovimentos(real.itens, tudo)) : '');
  },
  acoes: {
    irGastos(estado) { estado.aba = 'gastos'; },
    categorizar(_, { id }) {
      const m = repo.movimentos(banco()).find(x => x.id === Number(id));
      abrirCaixa(esc(m.descricao), `<form data-form="categorizar" data-id="${m.id}">
        <div class="chips quebra">${repo.categorias(banco()).map(c => `<button type="button" data-preenche="categoria">${esc(c)}</button>`).join('')}</div>
        ${campo('Categoria', 'categoria', m.categoria, 'required')}
        <p class="nota">Vale para todas as movimentações com este nome.</p><div class="fixo"><button class="prim">Salvar</button></div></form>`);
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

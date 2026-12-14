import { mascote, recado } from '../ui/mascote.js';
import * as repo from '../db/repositorio.js';
import { banco, gravar } from '../db/banco.js';
import { resumoGastos } from '../dominio/calculos.js';
import { brl, num, esc } from '../ui/formato.js';
import { lista, trilho } from '../ui/componentes.js';
import { avatar, objetoDaCategoria } from '../ui/marcas.js';
import { abrirCaixa, fecharEditor } from '../ui/editor.js';

const quando = d => new Date(`${d}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });

const linha = m => `<div class="linha clicavel" role="button" tabindex="0" data-acao="categorizar" data-id="${m.id}">
  ${avatar(m.descricao, m.categoria)}<div class="texto"><span class="nome">${esc(m.descricao)}</span>
  <small>${esc(m.categoria)} · ${esc(m.origem)}</small></div><b>${num(-m.valor)}</b></div>`;

export default {
  id: 'gastos', extra: true, rotulo: 'Gastos', titulo: 'Gastos reais', icone: 'carrinho',
  render({ db }) {
    const movimentos = repo.movimentos(db);
    if (!movimentos.length) return recado('vazio', 'Nada importado ainda. Importe um pacote de dados em Ajustes.');
    const r = resumoGastos(movimentos);
    const dias = Object.entries(Object.groupBy(r.itens, m => m.data)).sort((a, b) => b[0].localeCompare(a[0]));
    return `<div class="coluna"><section class="topo">${mascote('lupa', 'heroi')}<span>Gasto em ${r.dias} dias, fora as contas planejadas</span><strong class="valor">${brl(r.total)}</strong>
        <div class="numeros"><div><span>Por dia</span><b class="valor">${brl(r.porDia)}</b></div>
          <div><span>Sem categoria certa</span><b class="valor">${brl(r.categorias.find(([n]) => n === 'A confirmar')?.[1] ?? 0)}</b></div></div></section>
      <section><h2>Onde mais pesou</h2>${lista(r.lugares.slice(0, 5).map(([nome, v]) => `<div class="linha">${avatar(nome)}<div class="texto"><span class="nome">${esc(nome)}</span></div><b>${num(v)}</b></div>`))}</section></div>
      <section class="onde"><h2>Para onde foi</h2>${r.categorias.map(([nome, v]) => `<div class="bloco"><div><span>${objetoDaCategoria(nome)}${esc(nome)}</span><b class="valor">${brl(v)}</b></div>${trilho(v / r.categorias[0][1])}</div>`).join('')}</section>
      <div class="coluna">${dias.map(([d, itens]) => `<section><h2>${quando(d)}<small class="valor">${brl(-itens.reduce((t, m) => t + m.valor, 0))}</small></h2>${lista(itens.map(linha))}</section>`).join('')}</div>`;
  },
  acoes: {
    categorizar(_, { id }) {
      const m = repo.movimentos(banco()).find(x => x.id === Number(id));
      abrirCaixa(esc(m.descricao), `<form data-form="categorizar" data-id="${m.id}">
        <div class="chips quebra">${repo.categorias(banco()).map(c => `<button type="button" data-preenche="categoria">${esc(c)}</button>`).join('')}</div>
        <label class="campo">Categoria<input name="categoria" required value="${esc(m.categoria)}"></label>
        <p class="nota">Vale para todos com este nome.</p><div class="fixo"><button class="prim">Salvar</button></div></form>`);
      return false;
    },
  },
  formularios: {
    async categorizar(_, v, form) {
      const m = repo.movimentos(banco()).find(x => x.id === Number(form.dataset.id));
      await gravar(db => repo.recategorizar(db, m.descricao, v.categoria.trim()));
      fecharEditor();
    },
  },
};

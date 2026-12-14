import { mascote, recado } from '../ui/mascote.js';
import * as repo from '../db/repositorio.js';
import { banco, gravar } from '../db/banco.js';
import { semFolha, soma, agrupar, planoObjetivo, emAberto } from '../dominio/calculos.js';
import { gerarIcs } from '../dominio/ics.js';
import { nomeMes, mesDeHoje } from '../dominio/meses.js';
import { brl, num, esc, centavos } from '../ui/formato.js';
import { painel, trilho, lista, linhaItem } from '../ui/componentes.js';
import { abrirCaixa, fecharEditor } from '../ui/editor.js';
import { avisar } from '../ui/aviso.js';
import { baixar } from '../ui/baixar.js';

const botao = (acao, rotulo) => `<div class="acoes"><button data-acao="${acao}">${rotulo}</button></div>`;
const bloco = (acao, id, titulo, direita, barra, detalhe) => `<div class="bloco clicavel" role="button" tabindex="0" data-acao="${acao}" data-id="${id}">
  <div><span>${esc(titulo)}</span><b class="valor">${direita}</b></div>${barra}<small class="valor">${detalhe}</small></div>`;

export function blocosOrcamento(db, mes) {
  const gasto = agrupar(semFolha(repo.mensal(db, mes)), 'categoria');
  return repo.orcamentos(db).map(o => {
    const v = gasto[o.categoria] ?? 0, p = v / o.limite;
    return bloco('editarOrcamento', o.id, o.categoria, `${brl(v)} <small>de ${brl(o.limite)}</small>`, trilho(p, p > 1),
      p > 1 ? `passou ${brl(v - o.limite)}` : `resta ${brl(o.limite - v)}`);
  });
}

function eventos(db, meses) {
  const contas = repo.contas(db).filter(c => c.tipo !== 'folha' && c.dia_vence);
  const hoje = new Date().toLocaleDateString('sv');
  return meses.flatMap(mes => {
    const pagas = repo.contasPagas(db, mes), itens = emAberto(repo.mensal(db, mes), pagas, repo.itensPagos(db, mes));
    return contas.flatMap(c => {
      const total = soma(itens.filter(i => i.conta_id === c.id));
      const ultimo = new Date(Number(mes.slice(0, 4)), Number(mes.slice(5)), 0).getDate();
      const data = `${mes}-${String(Math.min(c.dia_vence, ultimo)).padStart(2, '0')}`;
      return total && data >= hoje ? [{ id: `${c.id}-${mes}`, data, titulo: `Vence ${c.nome}: ${brl(total)}` }] : [];
    });
  });
}

function formOrcamento(db, o) {
  abrirCaixa(o ? 'Editar orçamento' : 'Novo orçamento', `<form data-form="orcamento">
    <label class="campo">Categoria<input name="categoria" required list="cats" value="${esc(o?.categoria)}" ${o ? 'readonly' : ''}></label>
    <datalist id="cats">${repo.categorias(db).map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    <label class="campo">Limite por mês<input name="limite" required inputmode="decimal" value="${o ? num(o.limite) : ''}"></label>
    <button class="prim c2">Salvar</button></form>
    ${o ? `<div class="rodape"><button data-acao="excluirOrcamento" data-id="${o.id}" class="alerta">Excluir</button></div>` : ''}`);
}

function formObjetivo(o) {
  abrirCaixa(o ? 'Editar objetivo' : 'Novo objetivo', `<form data-form="objetivo" data-id="${o?.id ?? ''}">
    <label class="campo c2">Nome<input name="nome" required value="${esc(o?.nome)}" placeholder="Reserva, viagem..."></label>
    <label class="campo">Quanto quer juntar<input name="alvo" required inputmode="decimal" value="${o ? num(o.alvo) : ''}"></label>
    <label class="campo">Já guardado<input name="guardado" inputmode="decimal" value="${o ? num(o.guardado) : ''}"></label>
    <label class="campo c2">Até quando<input name="prazo" type="month" required value="${o?.prazo ?? ''}"></label>
    <button class="prim c2">Salvar</button></form>
    ${o ? `<div class="rodape"><button data-acao="excluirObjetivo" data-id="${o.id}" class="alerta">Excluir</button></div>` : ''}`);
}

export default {
  id: 'planejar', extra: true, rotulo: 'Planejar', titulo: 'Planejamento', icone: 'planejar',
  render({ db, mes }) {
    const fixos = semFolha(repo.mensal(db, mes)).filter(i => i.tipo === 'Fixo');
    const objetivos = repo.objetivos(db).map(o => {
      const p = planoObjetivo(o, mesDeHoje());
      return bloco('editarObjetivo', o.id, o.nome, `${brl(o.guardado)} <small>de ${brl(o.alvo)}</small>`, trilho(p.proporcao, p.vencido),
        !p.falta ? 'concluído' : p.vencido ? `prazo vencido, faltam ${brl(p.falta)}` : `${brl(p.porMes)}/mês até ${nomeMes(o.prazo)}`);
    });

    return painel(`Orçamento de ${nomeMes(mes)}`, (blocosOrcamento(db, mes).length ? recado('regando', 'Orçamento cuidado cresce.') : '') + lista(blocosOrcamento(db, mes), 'Defina um teto por categoria.') + botao('novoOrcamento', 'Novo orçamento'))
      + painel('Objetivos', (objetivos.length ? lista(objetivos) : recado('guardando', 'Qual vai ser o primeiro pote?'))
        + (repo.objetivos(db).some(o => o.guardado >= o.alvo) ? recado('rico', 'Objetivo alcançado!') : '') + botao('novoObjetivo', 'Novo objetivo'))
      + painel('Fixos e assinaturas', lista(fixos.map(linhaItem), 'Nenhum neste mês.')
          + (fixos.length ? `<p class="nota valor">${brl(soma(fixos) * 12)} por ano</p>` : ''), `<b class="valor-forte">${brl(soma(fixos))}</b>`)
      + painel('Lembretes', '<p class="nota">Alerta dois dias antes de cada vencimento.</p>' + botao('lembretes', 'Adicionar ao calendário (.ics)'));
  },
  acoes: {
    novoOrcamento() { formOrcamento(banco()); return false; },
    editarOrcamento(_, { id }) { formOrcamento(banco(), repo.orcamentos(banco()).find(o => o.id === Number(id))); return false; },
    async excluirOrcamento(_, { id }) { await gravar(db => repo.excluirOrcamento(db, Number(id))); fecharEditor(); },
    novoObjetivo() { formObjetivo(); return false; },
    editarObjetivo(_, { id }) { formObjetivo(repo.registro(banco(), 'objetivo', Number(id))); return false; },
    async excluirObjetivo(_, { id }) {
      const linha = repo.registro(banco(), 'objetivo', Number(id));
      await gravar(db => repo.excluir(db, 'objetivo', linha.id));
      fecharEditor();
      avisar('Objetivo excluído', () => gravar(db => repo.inserir(db, 'objetivo', linha)).then(() => document.querySelector('nav [data-aba=planejar]').click()));
    },
    lembretes(estado) {
      const lista = eventos(banco(), estado.meses);
      if (!lista.length) avisar('Nenhum vencimento em aberto');
      else baixar(gerarIcs(lista), 'vencimentos.ics', 'text/calendar');
      return false;
    },
  },
  formularios: {
    async orcamento(_, v) {
      const limite = centavos(v.limite);
      if (!limite || !v.categoria.trim()) return 'Preencha categoria e limite.';
      await gravar(db => repo.salvarOrcamento(db, v.categoria.trim(), limite));
      fecharEditor();
    },
    async objetivo(_, v, form) {
      const alvo = centavos(v.alvo), guardado = v.guardado.trim() ? centavos(v.guardado) : 0, id = Number(form.dataset.id);
      if (!alvo || !Number.isFinite(guardado)) return 'Valor inválido.';
      const linha = { nome: v.nome.trim(), alvo, guardado, prazo: v.prazo };
      await gravar(db => id ? repo.atualizar(db, 'objetivo', id, linha) : repo.inserir(db, 'objetivo', linha));
      fecharEditor();
    },
  },
};

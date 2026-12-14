// Objetivos de economia: quanto guardar por mês até o prazo.
import * as repo from '../../db/repositorio.js';
import { banco, gravar } from '../../db/banco.js';
import { planoObjetivo } from '../../dominio/calculos.js';
import { nomeMes, mesDeHoje } from '../../dominio/meses.js';
import { brl, num, esc, centavos } from '../../ui/formato.js';
import { secao, barra, botao } from '../../ui/componentes.js';
import { abrirCaixa, fecharCaixa, campo } from '../../ui/janela.js';
import { recado } from '../../ui/mascote.js';
import { avisar } from '../../ui/aviso.js';

export function objetivos(db) {
  const corpo = repo.objetivos(db).map(o => {
    const p = planoObjetivo(o, mesDeHoje());
    return `<div class="bloco clicavel" role="button" tabindex="0" data-acao="editarObjetivo" data-id="${o.id}">
      <div class="par-linha"><span>${esc(o.nome)}</span><b class="valor">${brl(o.guardado)} <small>de ${brl(o.alvo)}</small></b></div>${barra(p.proporcao, p.vencido)}
      <small class="valor">${!p.falta ? 'concluído' : p.vencido ? `prazo vencido, faltam ${brl(p.falta)}` : `${brl(p.porMes)} por mês até ${nomeMes(o.prazo)}`}</small></div>`;
  }).join('');
  return secao({ titulo: 'Objetivos', ordem: 5, extra: botao('novoObjetivo', 'Novo', { classe: 'pequeno' }),
    corpo: (repo.objetivos(db).some(o => o.guardado >= o.alvo) ? recado('rico', 'Objetivo alcançado!') : '')
      + (corpo || '<p class="nota">Uma reserva, uma viagem, uma compra à vista.</p>') });
}

function formulario(o) {
  abrirCaixa(o ? 'Editar objetivo' : 'Novo objetivo', `<form data-form="objetivo" data-id="${o?.id ?? ''}">
    ${campo('Nome', 'nome', o?.nome, 'required placeholder="Reserva, viagem..."')}
    <div class="par">${campo('Quanto quer juntar', 'alvo', o && num(o.alvo), 'required inputmode="decimal"')}${campo('Já guardado', 'guardado', o && num(o.guardado))}</div>
    ${campo('Até quando', 'prazo', o?.prazo, 'type="month" required')}
    <div class="fixo"><button class="prim">Salvar</button></div></form>
    ${o ? `<div class="rodape">${botao('excluirObjetivo', 'Excluir', { classe: 'alerta', dados: { id: o.id } })}</div>` : ''}`);
}

export const acoesObjetivo = {
  novoObjetivo() { formulario(); return false; },
  editarObjetivo(_, { id }) { formulario(repo.registro(banco(), 'objetivo', Number(id))); return false; },
  async excluirObjetivo(_, { id }) {
    const linha = repo.registro(banco(), 'objetivo', Number(id));
    await gravar(db => repo.excluir(db, 'objetivo', linha.id));
    fecharCaixa();
    avisar('Objetivo excluído', () => gravar(db => repo.inserir(db, 'objetivo', linha)));
  },
};
export const formulariosObjetivo = {
  async objetivo(_, v, form) {
    const alvo = centavos(v.alvo), guardado = v.guardado.trim() ? centavos(v.guardado) : 0, id = Number(form.dataset.id);
    if (!alvo || !Number.isFinite(guardado)) return 'Valor inválido.';
    const linha = { nome: v.nome.trim(), alvo, guardado, prazo: v.prazo };
    await gravar(db => id ? repo.atualizar(db, 'objetivo', id, linha) : repo.inserir(db, 'objetivo', linha));
    fecharCaixa();
  },
};

// Objetivos de economia: quanto guardar por mês até o prazo.
import * as repo from '../../db/repositorio.js';
import { banco, gravar } from '../../db/banco.js';
import { planoObjetivo, semFolha, soma } from '../../dominio/calculos.js';
import { nomeMes, mesDeHoje, somarMeses } from '../../dominio/meses.js';
import { brl, num, esc, centavos } from '../../ui/formato.js';
import { secao, barra, botao } from '../../ui/componentes.js';
import { abrirCaixa, fecharCaixa, campo } from '../../ui/janela.js';
import { recado } from '../../ui/mascote.js';
import { MESES_RESERVA } from '../../config/app.js';
import { avisar } from '../../ui/aviso.js';

const NOME_RESERVA = 'Reserva';

/** Quantos meses de contas o caixa previsto para o fim deste mês pagaria se a renda parasse. */
function folego(db, dados) {
  const [atual, ...futuros] = dados;
  const media = soma(futuros.slice(0, 3).map(d => ({ valor: soma(semFolha(d.itens)) }))) / Math.min(3, futuros.length);
  if (!atual?.atual || !media) return '';
  const meses = Math.max(0, atual.sobra / media), tem = repo.objetivos(db).some(o => o.nome === NOME_RESERVA);
  return `<p class="destaque-linha">Se a renda parasse, o caixa pagaria <b class="valor">${meses.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}</b> ${meses < 2 ? 'mês' : 'meses'} de contas.</p>`
    + (tem ? '' : botao('criarReserva', `Criar reserva de ${MESES_RESERVA} meses`, { classe: 'pequeno', dados: { alvo: Math.round(media * MESES_RESERVA) } }));
}

export function objetivos(db, dados) {
  const corpo = repo.objetivos(db).map(o => {
    const p = planoObjetivo(o, mesDeHoje());
    return `<div class="bloco clicavel" role="button" tabindex="0" data-acao="editarObjetivo" data-id="${o.id}">
      <div class="par-linha"><span>${esc(o.nome)}</span><b class="valor">${brl(o.guardado)} <small>de ${brl(o.alvo)}</small></b></div>${barra(p.proporcao, p.vencido)}
      <small class="valor">${!p.falta ? 'concluído' : p.vencido ? `prazo vencido, faltam ${brl(p.falta)}` : `${brl(p.porMes)} por mês até ${nomeMes(o.prazo)}`}</small></div>`;
  }).join('');
  return secao({ titulo: 'Objetivos', ordem: 5, extra: botao('novoObjetivo', 'Novo', { classe: 'pequeno' }),
    corpo: folego(db, dados) + (repo.objetivos(db).some(o => o.guardado >= o.alvo) ? recado('rico', 'Objetivo alcançado!') : '')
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
  async criarReserva(_, { alvo }) {
    await gravar(db => repo.inserir(db, 'objetivo', { nome: NOME_RESERVA, alvo: Number(alvo), guardado: 0, prazo: somarMeses(mesDeHoje(), 12) }));
  },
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

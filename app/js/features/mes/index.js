// Mês: para onde vai o que entra, conta por conta, e os descontos em folha.
import * as repo from '../../db/repositorio.js';
import { caixaDoMes } from '../../servicos/sobra.js';
import { banco } from '../../db/banco.js';
import { estado } from '../../core/estado.js';
import { balanco, soma, semFolha } from '../../dominio/calculos.js';
import { nomeMes, mesDeHoje } from '../../dominio/meses.js';
import { brl, esc } from '../../ui/formato.js';
import { coluna, secao, total, linha, lista, botao } from '../../ui/componentes.js';
import { objeto } from '../../ui/avatar.js';
import { icone } from '../../ui/icones.js';
import { abrirImportacao, revisar, confirmar } from '../importar/csv.js';
import { fluxo } from './fluxo.js';
import { contas, linhaItem, filtrar } from './contas.js';

export default {
  id: 'mes', rotulo: 'Mês', titulo: 'Mês', icone: 'lancamentos', usaMes: true,
  render({ db, mes, contaAberta, busca }) {
    const itens = repo.mensal(db, mes), receitas = repo.receitas(db, mes);
    const folha = itens.filter(i => i.conta_tipo === 'folha');
    const entradas = receitas.map(r => linha({ antes: objeto('cofrinho'), titulo: esc(r.descricao),
      detalhe: [r.dia && `dia ${r.dia}`, r.recorrente ? 'todo mês' : 'só neste mês'].filter(Boolean).join(' · '),
      depois: `<b>${brl(r.valor)}</b>`, acao: 'editarProvento', dados: { id: r.id } }));

    // no mês corrente interessa o que ainda não aconteceu
    const falta = mes === mesDeHoje() && caixaDoMes(db, mes, 0);
    const ferramentas = `<div class="ferramentas"><label class="busca">${icone('busca')}<input type="search" placeholder="Buscar por nome ou categoria" data-busca aria-label="Buscar" value="${esc(busca)}"></label>
      ${botao('importarCsv', 'Importar CSV')}</div>`;

    return coluna(
      fluxo(nomeMes(mes), balanco(itens, receitas), semFolha(itens), falta, botao('relatorio', 'Relatório em PDF', { classe: 'no-topo' })),
      secao({ titulo: 'Entradas', extra: total(soma(receitas)), ordem: 2,
        corpo: lista(entradas, 'Nenhuma entrada neste mês.') + botao('novaEntrada', 'Adicionar entrada', { classe: 'largo' }) }),
      folha.length ? secao({ ordem: 3, corpo: `<details class="recolhido"><summary><h2><span>Descontos em folha</span>${total(soma(folha))}</h2></summary>${lista(folha.map(linhaItem))}</details>` }) : '',
    ) + coluna(
      secao({ titulo: 'Contas do mês', extra: total(soma(semFolha(itens))), ordem: 1, cresce: true, corpo: ferramentas + contas(db, mes, itens, contaAberta) }),
    );
  },
  depois(raiz) {
    const campo = raiz.querySelector('[data-busca]');
    // a busca continua valendo depois de editar um item
    campo.addEventListener('input', () => { estado.busca = campo.value; filtrar(raiz, campo.value); });
    if (campo.value) filtrar(raiz, campo.value);
    raiz.querySelectorAll('details[data-conta]').forEach(d => d.addEventListener('toggle', () => {
      d.firstElementChild.dataset.aberta = d.open;
    }));
  },
  acoes: {
    importarCsv(estado) { abrirImportacao(banco(), estado); return false; },
    async lerCsv(_, __, arquivo) { await revisar(arquivo, document.querySelector('#destino')); return false; },
    // lembra a gaveta aberta para ela continuar assim depois de salvar algo
    lembrarConta(estado, { id, aberta }) { estado.contaAberta = aberta === 'true' ? -1 : Number(id); return false; },
  },
  formularios: { importarCsv: confirmar },
};

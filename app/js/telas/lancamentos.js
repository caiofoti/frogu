import * as repo from '../db/repositorio.js';
import { banco } from '../db/banco.js';
import { abrirImportacao, revisar, confirmar } from '../ui/importar.js';
import { soma } from '../dominio/calculos.js';
import { brl, esc } from '../ui/formato.js';
import { painel, lista, linhaItem } from '../ui/componentes.js';
import { icone } from '../ui/icones.js';
import { avatar } from '../ui/marcas.js';

/** Esconde o que não bate com a busca, sem redesenhar (mantém o foco no campo). */
function filtrar(raiz, termo) {
  const t = termo.trim().toLowerCase();
  let achou = false;
  for (const grupo of raiz.querySelectorAll('[data-grupo]')) {
    let visiveis = 0;
    for (const linha of grupo.querySelectorAll('[data-texto]')) {
      linha.hidden = !linha.dataset.texto.includes(t);
      if (!linha.hidden) visiveis++;
    }
    grupo.hidden = !visiveis;
    achou ||= visiveis > 0;
  }
  raiz.querySelector('#semResultado').hidden = achou;
}

export default {
  id: 'lancamentos', rotulo: 'Extrato', titulo: 'Lançamentos', icone: 'lancamentos',
  render({ db, mes, filtroConta }) {
    const itens = repo.mensal(db, mes);
    const contas = repo.contas(db).filter(c => itens.some(i => i.conta_id === c.id));
    const atual = contas.some(c => c.id === filtroConta) ? filtroConta : 0;
    const chip = (id, nome) => `<button data-acao="filtrarConta" data-id="${id}" aria-pressed="${id === atual}">${esc(nome)}</button>`;

    return `<div class="larga"><label class="busca">${icone('busca')}<input type="search" placeholder="Buscar por nome ou categoria" data-busca></label>
      <div class="chips"><button data-acao="importarCsv">Importar CSV</button>${chip(0, 'Todas')}${contas.map(c => chip(c.id, c.nome)).join('')}</div></div>
      ${contas.filter(c => !atual || c.id === atual).map(c => {
        const l = itens.filter(i => i.conta_id === c.id);
        return `<div data-grupo>${painel(`${avatar(c.nome)}${esc(c.nome)}`, lista(l.map(linhaItem)), `<b class="valor-forte">${brl(soma(l))}</b>`)}</div>`;
      }).join('')}
      <p class="nota" id="semResultado" ${itens.length ? 'hidden' : ''}>Nenhum lançamento encontrado.</p>`;
  },
  depois(raiz) {
    raiz.querySelector('[data-busca]').addEventListener('input', e => filtrar(raiz, e.target.value));
  },
  formularios: { importarCsv: confirmar },
  acoes: {
    importarCsv(estado) { abrirImportacao(banco(), estado); return false; },
    async lerCsv(_, __, arquivo) { await revisar(arquivo, document.querySelector('#destino')); return false; },
    filtrarConta(estado, { id }) { estado.filtroConta = Number(id); },
  },
};

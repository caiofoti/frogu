// Menu, cabeçalho e controles fixos.
import { icone } from '../ui/icones.js';
import { opcoesMes } from '../ui/componentes.js';

const $ = s => document.querySelector(s);

export function montarCasca(telas) {
  const botao = t => `<button data-aba="${t.id}" title="${t.titulo}">${icone(t.icone)}<span>${t.rotulo}</span></button>`;
  const principais = telas.filter(t => !t.utilitaria), extras = telas.filter(t => t.utilitaria);
  $('nav').innerHTML = `<div class="marca-app"><img src="icons/frogu-192.png" alt="">${document.title}</div>`
    + principais.slice(0, 2).map(botao).join('')
    + `<button class="novo" data-acao="novo" title="Novo gasto (N)" aria-label="Novo gasto"><i>${icone('mais')}</i><span>Novo gasto</span></button>`
    + principais.slice(2).map(botao).join('')
    + `<span class="folga"></span>` + extras.map(botao).join('');
  $('#ant').innerHTML = icone('anterior');
  $('#prox').innerHTML = icone('proximo');
  $('#tema').innerHTML = icone('tema');
  $('#privado').innerHTML = icone('olho');
  $('#engrenagem').innerHTML = icone('ajustes');
  $('#pdf').innerHTML = icone('relatorio');
}

export function atualizarCasca(tela, estado) {
  for (const b of $('nav').querySelectorAll('[data-aba]')) b.setAttribute('aria-current', b.dataset.aba === tela.id);
  $('#titulo').textContent = tela.titulo;
  $('.mes').hidden = !tela.usaMes;
  $('#mes').innerHTML = opcoesMes(estado.meses, estado.mes);
  document.body.dataset.telaAtual = tela.id;
}

export function privacidade() {
  const ativo = document.body.classList.toggle('privado');
  $('#privado').innerHTML = icone(ativo ? 'olhoFechado' : 'olho');
  $('#privado').setAttribute('aria-pressed', ativo);
}

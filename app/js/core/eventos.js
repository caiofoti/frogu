// Delegação global: cliques, formulários e atalhos de teclado.
import { banco } from '../db/banco.js';
import * as repo from '../db/repositorio.js';
import { estado } from './estado.js';
import { render, despachar, enviar, irPara, listarTelas } from './app.js';
import { privacidade } from './casca.js';
import { alternarTema } from '../ui/tema.js';
import { avisar } from '../ui/aviso.js';

const $ = s => document.querySelector(s);

function andar(d) {
  const tela = listarTelas().find(t => t.id === estado.aba);
  const m = estado.meses[estado.meses.indexOf(estado.mes) + d];
  if (tela.usaMes && m) { estado.mes = m; render(); }
}

export function ligarEventos() {
  $('#mes').onchange = e => { estado.mes = e.target.value; render(); };
  $('#ant').onclick = () => andar(-1);
  $('#prox').onclick = () => andar(1);
  $('#tema').onclick = () => { alternarTema(); render(); };
  $('#privado').onclick = privacidade;
  $('#engrenagem').onclick = () => irPara('ajustes');
  $('#pdf').onclick = () => despachar('relatorio');

  addEventListener('keydown', e => {
    if (e.target.closest?.('input,select,textarea,dialog') || e.ctrlKey || e.altKey || e.metaKey) return;
    const atalho = listarTelas()[Number(e.key) - 1];
    if (e.key === 'H') privacidade();
    else if (e.key === 'n') { e.preventDefault(); despachar('novo'); }
    else if (e.key === 'r') despachar('relatorio');
    else if (e.key === 'ArrowLeft') andar(-1);
    else if (e.key === 'ArrowRight') andar(1);
    else if (atalho) irPara(atalho.id);
  });

  const b = document.body;
  b.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button], tr[data-acao]')) { e.preventDefault(); e.target.click(); }
  });
  b.addEventListener('click', e => {
    const chip = e.target.closest('[data-preenche]');
    if (chip) return void (chip.closest('form').elements[chip.dataset.preenche].value = chip.textContent);
    const aba = e.target.closest('button[data-aba]');
    if (aba) return irPara(aba.dataset.aba);
    const el = e.target.closest('[data-acao]');
    if (el) despachar(el.dataset.acao, el.dataset);
  });
  b.addEventListener('change', e => {
    const t = e.target, d = t.dataset;
    if ('alterna' in d) for (const el of t.form.querySelectorAll('[data-so]')) el.hidden = el.dataset.so !== t.value;
    else if (d.arquivo && t.files[0]) despachar(d.arquivo, d, t.files[0]);
    else if ('sugerir' in d) {
      const cat = t.form.elements.categoria;
      if (!cat.value) cat.value = repo.categoriaSugerida(banco(), t.value) ?? '';
    }
  });
  b.addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target;
    if (!f.dataset.form) return;
    try {
      const erro = await enviar(f.dataset.form, Object.fromEntries(new FormData(f)), f);
      if (erro === 'silencio') return;
      if (erro) return alert(erro);
    } catch (err) { return alert('Não foi possível salvar: ' + err.message); }
    render();
    avisar('Salvo');
  });
}

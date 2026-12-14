// Estado, navegação e despacho de eventos. Não conhece nenhuma tela em particular.
import { abrir, banco, gravar } from './db/banco.js';
import * as repo from './db/repositorio.js';
import { mesDeHoje } from './dominio/meses.js';
import { opcoesMes } from './ui/componentes.js';
import { descartar } from './ui/graficos.js';
import { abrirEditor, abrirMenu, abrirProvento, fecharEditor, salvarLancamento, salvarProvento, previaParcelas } from './ui/editor.js';
import { somarMeses } from './dominio/meses.js';
import { avisar } from './ui/aviso.js';
import { festejar } from './ui/mascote.js';
import { icone } from './ui/icones.js';
import { TELAS } from './telas/index.js';
import { aplicarPaleta } from './ui/tema.js';
import { aplicarPendentes } from './db/entrada.js';
import { JANELA } from './config.js';
import { semAcento } from './catalogo.js';

const $ = s => document.querySelector(s);
const nav = $('nav'), main = $('#main'), selMes = $('#mes'), botaoPrivado = $('#privado');
const estado = { aba: TELAS[0].id, mes: mesDeHoje(), meses: [], linha: 'categoria', coluna: 'mes', filtroConta: 0 };

// ações usadas por mais de uma tela
const comuns = {
  novo() { abrirEditor(banco(), estado); },
  editar(e, { id }) { abrirEditor(banco(), e, Number(id)); },
  fechar() { fecharEditor(); },
  irPara(e, { aba }) { fecharEditor(); e.aba = aba; main.scrollTop = 0; },
  async confirmar(_, { id }) { await gravar(db => repo.atualizar(db, 'lancamento', Number(id), { revisar: null })); fecharEditor(); },
  novaEntrada(e) { abrirProvento(banco(), e); },
  editarProvento(e, { id }) { abrirProvento(banco(), e, Number(id)); },
  duplicar(e, { id }) {
    fecharEditor();
    abrirEditor(banco(), e, Number(id));
    const form = document.querySelector('[data-form=lancamento]');
    form.dataset.id = '';
    form.querySelector('.prim').textContent = 'Adicionar cópia';
    form.parentElement.querySelector('.rodape').remove();
    form.querySelector('.marcar')?.remove();
    return false;
  },
  async encerrar(e, { id }) {
    const antes = repo.registro(banco(), 'lancamento', Number(id)).fim;
    const trocar = fim => gravar(db => repo.atualizar(db, 'lancamento', Number(id), { fim }));
    await trocar(somarMeses(e.mes, -1));
    fecharEditor();
    avisar('Encerrado', async () => { await trocar(antes); render(); });
  },
  excluir: (_, { id }) => apagar('lancamento', Number(id), 'Lançamento excluído'),
  excluirProvento: (_, { id }) => apagar('receita', Number(id), 'Entrada excluída'),
};
/** Exclui sem perguntar, mas com "Desfazer". */
async function apagar(tabela, id, texto) {
  const linha = repo.registro(banco(), tabela, id);
  await gravar(db => repo.excluir(db, tabela, id));
  fecharEditor();
  avisar(texto, async () => { await gravar(db => repo.inserir(db, tabela, linha)); render(); });
}
// uma ação que devolve false não redesenha a tela
const acoes = Object.assign({}, comuns, ...TELAS.map(t => t.acoes));
const formularios = Object.assign({ lancamento: salvarLancamento, provento: salvarProvento }, ...TELAS.map(t => t.formularios));

function render() {
  const db = banco();
  estado.meses = repo.meses(db);
  if (!estado.meses.includes(estado.mes)) estado.mes = estado.meses[0];
  const tela = TELAS.find(t => t.id === estado.aba);
  for (const b of nav.children) b.setAttribute('aria-current', b.dataset.aba === estado.aba || (b.dataset.aba === 'mais' && !!tela.extra));
  $('#titulo').textContent = tela.titulo;
  selMes.innerHTML = opcoesMes(estado.meses, estado.mes);
  descartar();
  document.body.dataset.aba = tela.id;
  const ctx = { ...estado, db };
  main.innerHTML = `<div class="grade" data-tela="${tela.id}">${tela.render(ctx)}</div>`;
  tela.depois?.(main, ctx, despachar);
}

async function despachar(acao, dados, arquivo) {
  if (await acoes[acao](estado, dados, arquivo) !== false) render();
}

const andar = d => {
  const m = estado.meses[estado.meses.indexOf(estado.mes) + d];
  if (m) { estado.mes = m; render(); }
};

function privacidade() {
  const ativo = document.body.classList.toggle('privado');
  botaoPrivado.innerHTML = icone(ativo ? 'olhoFechado' : 'olho');
}

function alternarTema() {
  const escuro = document.documentElement.dataset.tema
    ? document.documentElement.dataset.tema === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  localStorage.tema = document.documentElement.dataset.tema = escuro ? 'light' : 'dark';
  aplicarPaleta();
  render(); // gráficos releem as cores
}

// casca
if (localStorage.tema) document.documentElement.dataset.tema = localStorage.tema;
aplicarPaleta();
const extras = TELAS.filter(t => t.extra);
const botaoAba = t => `<button data-aba="${t.id}" class="${t.extra ? 'extra' : ''}" title="${t.titulo}">${icone(t.icone)}${t.rotulo}</button>`;
const principais = TELAS.filter(t => !t.extra);
nav.innerHTML = principais.slice(0, 2).map(botaoAba).join('')
  + `<button class="novo" data-acao="novo" title="Novo gasto (N)" aria-label="Novo gasto"><i>${icone('mais')}</i></button>`
  + principais.slice(2).map(botaoAba).join('') + extras.map(botaoAba).join('')
  + `<button data-aba="mais">${icone('menu')}Mais</button>`;
nav.insertAdjacentHTML('afterbegin', `<div class="marca-app"><img src="icons/frogu-192.png" alt="">${document.title}</div>`);
$('#ant').innerHTML = icone('anterior');
$('#prox').innerHTML = icone('proximo');
$('#tema').innerHTML = icone('tema');
botaoPrivado.innerHTML = icone('olho');

nav.onclick = e => {
  const b = e.target.closest('button');
  if (!b?.dataset.aba) return; // o "+" é tratado como ação
  if (b.dataset.aba === 'mais') return abrirMenu(extras);
  estado.aba = b.dataset.aba; render(); main.scrollTop = 0;
};
selMes.onchange = () => { estado.mes = selMes.value; render(); };
$('#ant').onclick = () => andar(-1);
$('#prox').onclick = () => andar(1);
$('#tema').onclick = alternarTema;
botaoPrivado.onclick = privacidade;
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', render);
addEventListener('keydown', e => {
  if (e.target.closest('input,select,textarea,dialog') || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.key === 'H') privacidade();
  else if (e.key === 'n') { e.preventDefault(); despachar('novo'); }
  else if (e.key === 'ArrowLeft') andar(-1);
  else if (e.key === 'ArrowRight') andar(1);
});

// eventos das telas e do editor
document.body.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button]')) { e.preventDefault(); e.target.click(); }
});
document.body.addEventListener('click', e => {
  const chip = e.target.closest('[data-preenche]');
  if (chip) { chip.closest('form').elements[chip.dataset.preenche].value = chip.textContent; return; }
  const el = e.target.closest('[data-acao]');
  if (el) despachar(el.dataset.acao, el.dataset);
});
document.body.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.estado) { estado[d.estado] = t.value; render(); }
  else if ('alterna' in d) for (const el of t.form.querySelectorAll('[data-so]')) el.hidden = el.dataset.so !== t.value;
  else if (d.arquivo && t.files[0]) despachar(d.arquivo, d, t.files[0]);
  else if ('sugerir' in d) {
    const cat = t.form.elements.categoria;
    if (!cat.value) cat.value = repo.categoriaSugerida(banco(), t.value) ?? '';
  }
});
document.body.addEventListener('input', e => {
  const t = e.target;
  if (t.form?.dataset.form === 'lancamento') previaParcelas(t.form);
  if ('filtra' in t.dataset) { // busca dentro de uma janela
    const termo = semAcento(t.value);
    for (const g of document.querySelectorAll('.catalogo section')) {
      for (const b of g.querySelectorAll('button')) b.hidden = !b.dataset.busca.includes(termo);
      g.hidden = !g.querySelector('button:not([hidden])');
    }
  }
});
document.body.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target;
  if (!f.dataset.form) return;
  try {
    const erro = await formularios[f.dataset.form](estado, Object.fromEntries(new FormData(f)), f);
    if (erro) return alert(erro);
  } catch (err) { return alert('Não foi possível salvar: ' + err.message); }
  render();
  avisar('Salvo');
});

// janela compacta só na primeira vez: depois vale o tamanho que o usuário escolher
if (!localStorage.janela && matchMedia('(display-mode: standalone)').matches) {
  localStorage.janela = 'ajustada';
  resizeTo(JANELA.largura, JANELA.altura);
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
navigator.storage?.persist?.();

Promise.all([abrir(), document.fonts.load('14px Montserrat')]).then(async () => {
  render();
  try {
    const [r] = await aplicarPendentes();
    if (!r) return;
    render();
    avisar(`Dados atualizados: ${r.novos} novos, ${r.removidos} removidos, ${r.movimentos} movimentações`);
  } catch (e) { festejar('cabo'); avisar('Pacote de dados não aplicado: ' + e.message); }
}).catch(err => { main.textContent = 'Erro ao abrir o banco: ' + err.message; });

// logo ausente (ex.: repositório público): troca pela inicial
document.addEventListener('error', e => {
  const img = e.target;
  if (!img.matches?.('img.avatar')) return;
  const s = Object.assign(document.createElement('span'), { className: 'avatar', textContent: img.dataset.inicial });
  if (img.dataset.cor) Object.assign(s.style, { background: img.dataset.cor, color: '#fff' });
  img.replaceWith(s);
}, true);

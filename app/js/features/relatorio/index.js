// Janela do relatório e geração do PDF pela impressão do navegador (css/relatorio.css).
import { banco } from '../../db/banco.js';
import { escolha, escolhaMes } from '../../ui/componentes.js';
import { abrirCaixa, fecharCaixa } from '../../ui/janela.js';
import { relatorio, SECOES } from './conteudo.js';

const FORMATOS = { celular: '100mm 200mm', a4: 'A4' };

export function abrirRelatorio(db, { mes, meses }) {
  const preferido = localStorage.formatoRelatorio || 'celular';
  abrirCaixa('Relatório em PDF', `<form data-form="relatorio">
    <fieldset><legend>Mês</legend>${escolhaMes('mes', meses, mes)}</fieldset>
    <fieldset><legend>Formato</legend>${escolha('formato', [['celular', 'Celular'], ['a4', 'Folha A4']], preferido)}</fieldset>
    <fieldset><legend>Incluir</legend><div class="chips quebra">${Object.entries(SECOES).map(([id, [nome]]) =>
      `<label><input type="checkbox" name="${id}" checked><span>${nome}</span></label>`).join('')}</div></fieldset>
    <p class="nota">Na janela de impressão, escolha "Salvar como PDF".</p>
    <div class="fixo"><button class="prim">Gerar PDF</button></div></form>`);
  document.querySelector('[name=mes]:checked')?.parentElement.scrollIntoView({ block: 'nearest', inline: 'center' });
}

export async function imprimir(db, { mes, formato, ...marcadas }) {
  localStorage.formatoRelatorio = formato;
  const area = document.querySelector('#relatorio') ?? document.body.appendChild(Object.assign(document.createElement('article'), { id: 'relatorio' }));
  area.innerHTML = `<style>@page { size: ${FORMATOS[formato]}; margin: ${formato === 'a4' ? '14mm' : '7mm 6mm'}; }</style>` + relatorio(db, mes, Object.keys(SECOES).filter(id => marcadas[id]));
  area.className = formato;
  await Promise.all([...area.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
  const titulo = document.title;
  document.title = `frogu-${mes}`; // nome sugerido do arquivo
  addEventListener('afterprint', () => { document.title = titulo; area.remove(); }, { once: true });
  print();
}

export const acoesRelatorio = {
  relatorio(estado) { abrirRelatorio(banco(), estado); return false; },
};
export const formulariosRelatorio = {
  async relatorio(_, v) { fecharCaixa(); await imprimir(banco(), v); return 'silencio'; },
};

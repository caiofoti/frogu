// Gera o PDF pela impressão do navegador (estilos/relatorio.css); o @page vem daqui.
import { relatorio } from './relatorio.js';

const FORMATOS = { celular: '100mm 200mm', a4: 'A4' };

export async function imprimir(db, mes, formato, secoes) {
  const area = document.querySelector('#relatorio') ?? document.body.appendChild(Object.assign(document.createElement('article'), { id: 'relatorio' }));
  area.innerHTML = `<style>@page { size: ${FORMATOS[formato]}; margin: ${formato === 'a4' ? '14mm' : '7mm 6mm'}; }</style>${relatorio(db, mes, secoes)}`;
  area.className = formato;
  await Promise.all([...area.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
  const titulo = document.title;
  document.title = `frogu-${mes}`; // nome sugerido do arquivo
  addEventListener('afterprint', () => { document.title = titulo; area.remove(); }, { once: true });
  print();
}

// A única janela (dialog) do app e os campos de formulário.
import { esc, num } from './formato.js';
import { icone } from './icones.js';

const caixa = () => document.querySelector('#editor');
export const fecharCaixa = () => caixa().close();

export function abrirCaixa(titulo, corpo) {
  caixa().className = '';
  caixa().innerHTML = `<h2><span>${titulo}</span><button type="button" class="icone" data-acao="fechar" aria-label="Fechar">${icone('fechar')}</button></h2>${corpo}`;
  if (!caixa().open) caixa().showModal();
  caixa().scrollTop = 0;
}

export const campo = (rotulo, nome, valor, extra = 'inputmode="decimal"') =>
  `<label class="campo">${rotulo}<input name="${nome}" ${extra} value="${esc(valor ?? '')}"></label>`;

export const campoValor = (nome, valor, rotulo) => `<label class="valorzao"><span>${rotulo}</span>
  <div>R$<input name="${nome}" required inputmode="decimal" autocomplete="off" placeholder="0,00" value="${valor != null ? num(valor) : ''}"></div></label>`;

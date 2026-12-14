// Janelas (folhas) de criação e edição, disponíveis em qualquer tela.
import * as repo from '../../db/repositorio.js';
import { banco, gravar } from '../../db/banco.js';
import { nomeMes, somarMeses } from '../../dominio/meses.js';
import { mesDoPagamento } from '../../dominio/calculos.js';
import { hojeIso } from '../../servicos/projecao.js';
import { esc, brl, centavos } from '../../ui/formato.js';
import { escolha, escolhaMes } from '../../ui/componentes.js';
import { avatarConta } from '../../ui/avatar.js';
import { avisar } from '../../ui/aviso.js';
import { abrirCaixa, fecharCaixa, campoValor, campo } from '../../ui/janela.js';

const caixa = () => document.querySelector('#editor');

export function abrirEditor(db, { mes, meses }, id = null) {
  const e = id ? repo.lancamento(db, id) : null;
  const tipo = !e ? 'avulso' : e.recorrente ? 'fixo' : e.parc_total ? 'parcelado' : 'avulso';
  const contas = repo.contas(db);
  if (!contas.length) return alert('Crie uma conta em Ajustes para começar.');
  const emAndamento = e && tipo !== 'avulso' && mes > e.inicio && (!e.fim || mes <= e.fim);
  const hoje = hojeIso(), conta = contas.find(c => c.id === e?.conta_id) ?? contas[0];
  const inicio = e?.inicio ?? mesDoPagamento(hoje, conta);

  abrirCaixa(e ? 'Editar gasto' : 'Novo gasto', `
    <form data-form="lancamento" data-id="${e?.id ?? ''}" data-mes="${mes}">
      ${campoValor('valor', e?.valor, 'Valor')}
      <input class="grande" name="descricao" required value="${esc(e?.descricao)}" placeholder="O que foi?" data-sugerir ${e ? '' : 'autofocus'}>

      <fieldset><legend>Pagou com</legend>${escolha('conta_id', contas.map(c => [c.id, c.nome, avatarConta(c)]), conta.id, 'chips', 'data-conta')}</fieldset>

      <fieldset><legend>Categoria</legend>
        <div class="chips">${repo.categorias(db).map(c => `<button type="button" data-preenche="categoria">${esc(c)}</button>`).join('')}</div>
        <input name="categoria" required value="${esc(e?.categoria)}" placeholder="Toque acima ou escreva outra"></fieldset>

      ${escolha('tipo', [['avulso', 'Uma vez'], ['parcelado', 'Parcelado'], ['fixo', 'Todo mês']], tipo, 'segmentos', 'data-alterna')}

      <div class="parc" data-so="fixo" ${tipo === 'fixo' ? '' : 'hidden'}>
        <label class="campo">Paga por vez? Quantas no mês (sessões, aulas)
          <input name="qtd" type="number" inputmode="numeric" min="1" value="${e?.qtd ?? ''}" placeholder="vazio = valor único por mês"></label>
        <p class="previa" id="previa-vezes"></p>
      </div>

      <div class="parc" data-so="parcelado" ${tipo === 'parcelado' ? '' : 'hidden'}>
        ${e ? '' : escolha('valorDe', [['total', 'Digitei o total'], ['parcela', 'Digitei a parcela']], 'total')}
        <div class="par">
          <label class="campo">Nº de parcelas<input name="parc_total" type="number" inputmode="numeric" min="1" value="${e?.parc_total ?? 2}"></label>
          <label class="campo">Começa na parcela<input name="parc_ini" type="number" inputmode="numeric" min="1" value="${e?.parc_ini ?? 1}"></label>
        </div>
        <p class="previa" id="previa"></p>
      </div>

      ${e ? '' : `<div class="parc" data-so="avulso">${campo('Quando foi', 'data', hoje, 'type="date" required')}
        <label class="marcar" data-pago ${conta.tipo === 'outro' ? '' : 'hidden'}><input type="checkbox" name="paguei" ${conta.tipo === 'outro' ? 'checked' : ''}> Já saiu da minha conta</label></div>`}
      <details class="quando" ${e ? 'open' : ''}><summary>Paga em <b data-paga>${nomeMes(inicio)}</b></summary>${escolhaMes('inicio', meses, inicio)}</details>
      ${emAndamento && e.recorrente ? `<label class="marcar"><input type="checkbox" name="daqui"> Mudar só de ${nomeMes(mes)} em diante</label>` : ''}
      <div class="fixo"><button class="prim">${e ? 'Salvar' : 'Adicionar'}</button></div>
    </form>
    ${e ? `<div class="rodape">
      <button data-acao="duplicar" data-id="${e.id}">Duplicar</button>
      ${emAndamento ? `<button data-acao="encerrar" data-id="${e.id}">Encerrar em ${nomeMes(somarMeses(mes, -1))}</button>` : ''}
      <button data-acao="excluir" data-id="${e.id}" class="alerta">Excluir</button></div>` : ''}`);
  caixa().querySelector('.quando').ontoggle = () => caixa().querySelector('[name=inicio]:checked')?.parentElement.scrollIntoView({ block: 'nearest', inline: 'center' });
  caixa().scrollTop = 0;
}

/** Conta ou data mudou: sugere o mês em que isso será pago. */
export function sugerirMes(form) {
  if (form.dataset.id || !form.elements.data) return;
  const conta = repo.registro(banco(), 'conta', Number(form.elements.conta_id.value));
  const alvo = form.querySelector(`[name=inicio][value="${mesDoPagamento(form.elements.data.value || hojeIso(), conta)}"]`);
  if (alvo) { alvo.checked = true; mostrarMes(form); }
  form.querySelector('[data-pago]').hidden = conta.tipo !== 'outro';
  form.elements.paguei.checked = conta.tipo === 'outro';
}

export function mostrarMes(form) {
  const rotulo = form.querySelector('[data-paga]');
  if (rotulo) rotulo.textContent = nomeMes(form.elements.inicio.value);
}

/** Valor de cada parcela conforme o que foi digitado. */
function valorMensal(v) {
  const valor = centavos(v.valor), total = Number(v.parc_total);
  return v.tipo === 'parcelado' && v.valorDe === 'total' && total > 0 ? Math.round(valor / total) : valor;
}

/** Atualiza a prévia "10x de R$ ..." enquanto digita. */
export function previaParcelas(form) {
  const saida = form.querySelector('#previa');
  if (!saida) return;
  const v = Object.fromEntries(new FormData(form)), valor = valorMensal(v), n = Number(v.parc_total), vezes = Number(v.qtd);
  form.querySelector('#previa-vezes').textContent = valor && vezes > 0 ? `${vezes} × ${brl(valor)} = ${brl(valor * vezes)} por mês` : '';
  saida.textContent = valor && n > 0 ? `${n}x de ${brl(valor)} · total ${brl(valor * n)}` : '';
}

export async function salvarLancamento(estado, v, form) {
  const valor = valorMensal(v), parcelado = v.tipo === 'parcelado', id = Number(form.dataset.id);
  const ini = Number(v.parc_ini), total = Number(v.parc_total), mes = form.dataset.mes;
  if (!valor) return 'Informe o valor.';
  if (!v.descricao.trim() || !v.categoria.trim()) return 'Preencha a descrição e a categoria.';
  if (parcelado && !(Number.isInteger(ini) && Number.isInteger(total) && ini >= 1 && ini <= total)) return 'Parcelas inválidas.';
  await gravar(db => {
    const linha = {
      conta_id: Number(v.conta_id), categoria_id: repo.idCategoria(db, v.categoria.trim()),
      descricao: v.descricao.trim(), valor, inicio: v.inicio,
      parc_ini: parcelado ? ini : null, parc_total: parcelado ? total : null, recorrente: v.tipo === 'fixo' ? 1 : 0,
      qtd: v.tipo === 'fixo' && Number(v.qtd) > 0 ? Math.trunc(Number(v.qtd)) : null,
    };
    const compra = !id && v.tipo === 'avulso' && v.data;
    if (v.daqui) { // preserva o passado: encerra o antigo e cria um novo a partir do mês
      const antigo = repo.registro(db, 'lancamento', id);
      repo.atualizar(db, 'lancamento', id, { fim: somarMeses(mes, -1), revisar: null });
      repo.inserir(db, 'lancamento', { ...linha, inicio: mes, fim: antigo.fim });
    } else if (id) {
      repo.atualizar(db, 'lancamento', id, { ...linha, revisar: null });
      repo.sincronizarCompra(db, id);
    } else {
      const novo = repo.inserir(db, 'lancamento', linha);
      if (!compra) return;
      const conta = repo.registro(db, 'conta', linha.conta_id);
      repo.inserir(db, 'movimento', { data: v.data, origem: conta.nome, descricao: linha.descricao, categoria_id: linha.categoria_id, tipo: 'gasto', valor: -valor, lancamento_id: novo });
      if (v.paguei && conta.tipo === 'outro') repo.alternarItemPago(db, novo, linha.inicio, valor);
    }
  });
  // só a tela de pagamentos acompanha o mês do que foi lançado
  if (!v.daqui && estado.aba === 'mes') estado.mes = v.inicio;
  fecharCaixa();
  if (id || v.inicio === hojeIso().slice(0, 7)) return;
  // fora do mês atual, dizer onde a conta foi parar
  avisar(`Adicionado. Paga em ${nomeMes(v.inicio)}`);
  return 'silencio';
}

export function abrirProvento(db, { mes, meses }, id = null) {
  const r = id ? repo.registro(db, 'receita', id) : null;
  abrirCaixa(r ? 'Editar entrada' : 'Nova entrada', `
    <form data-form="provento" data-id="${r?.id ?? ''}">
      ${campoValor('valor', r?.valor, 'Valor')}
      <input class="grande" name="descricao" required value="${esc(r?.descricao)}" placeholder="13º, férias, venda...">
      ${escolha('recorrente', [[0, 'Só uma vez'], [1, 'Todo mês']], r?.recorrente ?? 0)}
      <fieldset><legend>Quando entra</legend>${escolhaMes('inicio', meses, r?.inicio ?? mes)}</fieldset>
      <label class="campo">Dia do mês<input name="dia" type="number" min="1" max="31" value="${r?.dia ?? ''}"></label>
      <div class="fixo"><button class="prim">${r ? 'Salvar' : 'Adicionar'}</button></div>
    </form>
    ${r ? `<div class="rodape"><button data-acao="excluirProvento" data-id="${r.id}" class="alerta">Excluir</button></div>` : ''}`);
}

export async function salvarProvento(_, v, form) {
  const valor = centavos(v.valor), id = Number(form.dataset.id);
  if (!valor) return 'Informe o valor.';
  const linha = { descricao: v.descricao.trim(), valor, inicio: v.inicio, recorrente: Number(v.recorrente), dia: Number(v.dia) || null };
  await gravar(db => id ? repo.atualizar(db, 'receita', id, linha) : repo.inserir(db, 'receita', linha));
  fecharCaixa();
}

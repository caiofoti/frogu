// Ações usadas por mais de uma tela: lançamentos, entradas, pagar e receber.
import { banco, gravar } from '../db/banco.js';
import * as repo from '../db/repositorio.js';
import { soma } from '../dominio/calculos.js';
import { somarMeses } from '../dominio/meses.js';
import { brl } from '../ui/formato.js';
import { avisar } from '../ui/aviso.js';
import { festejar } from '../ui/mascote.js';
import { fecharCaixa } from '../ui/janela.js';
import { festaDe, E_DECIMO } from '../config/categorias.js';
import { abrirEditor, abrirProvento, salvarLancamento, salvarProvento, previaParcelas, sugerirMes, mostrarMes } from '../features/lancamento/editor.js';
import { abrirFatura } from '../features/fatura/index.js';
import { acoesRelatorio, formulariosRelatorio } from '../features/relatorio/index.js';
import { render, irPara } from './app.js';

/** Exclui sem perguntar, mas com "Desfazer". */
async function apagar(tabela, id, texto) {
  const linha = repo.registro(banco(), tabela, id);
  await gravar(db => repo.excluir(db, tabela, id));
  fecharCaixa();
  avisar(texto, async () => { await gravar(db => repo.inserir(db, tabela, linha)); render(); });
}

/** Marca como pago e, se saiu do saldo, oferece manter o saldo como estava. */
async function marcar(tipo, id, mes, valor, festa) {
  const [alternar, marcados] = tipo === 'item' ? [repo.alternarItemPago, repo.itensPagos] : [repo.alternarPago, repo.contasPagas];
  await gravar(db => alternar(db, id, mes, valor));
  if (!marcados(banco(), mes).has(id)) return;
  festejar(festa);
  if (repo.saldo(banco())) avisar(`Saldo −${brl(valor)}`, async () => {
    await gravar(db => repo.jaEstavaNoSaldo(db, tipo, id, mes));
    render();
  }, 'Já estava no saldo');
}

export const comuns = {
  acoes: {
    ...acoesRelatorio,
    verTudo(estado) { estado.tudo = !estado.tudo; },
    novo(estado) { abrirEditor(banco(), estado); return false; },
    editar(estado, { id }) { abrirEditor(banco(), estado, Number(id)); return false; },
    fechar() { fecharCaixa(); return false; },
    abrirMes(estado, { mes }) { irPara('mes', mes); return false; },
    verFatura(_, { id, mes }) { abrirFatura(banco(), Number(id), mes); return false; },
    novaEntrada(estado) { abrirProvento(banco(), estado); return false; },
    editarProvento(estado, { id }) { abrirProvento(banco(), estado, Number(id)); return false; },
    async confirmar(_, { id }) { await gravar(db => repo.atualizar(db, 'lancamento', Number(id), { revisar: null })); fecharCaixa(); },
    duplicar(estado, { id }) {
      abrirEditor(banco(), estado, Number(id));
      const form = document.querySelector('[data-form=lancamento]');
      form.dataset.id = '';
      form.querySelector('.prim').textContent = 'Adicionar cópia';
      form.parentElement.querySelector('.rodape').remove();
      form.querySelector('.marcar')?.remove();
      return false;
    },
    async encerrar(estado, { id }) {
      const antes = repo.registro(banco(), 'lancamento', Number(id)).fim;
      const trocar = fim => gravar(db => repo.atualizar(db, 'lancamento', Number(id), { fim }));
      await trocar(somarMeses(estado.mes, -1));
      fecharCaixa();
      avisar('Encerrado', async () => { await trocar(antes); render(); });
    },
    async excluir(_, { id }) {
      let copia;
      await gravar(db => { copia = repo.removerLancamento(db, Number(id)); });
      fecharCaixa();
      avisar('Lançamento excluído', async () => { await gravar(db => repo.restaurarLancamento(db, copia)); render(); });
    },
    async excluirProvento(_, { id }) { await apagar('receita', Number(id), 'Entrada excluída'); },
    async pagar(_, { id, mes }) {
      const valor = soma(repo.mensal(banco(), mes).filter(i => i.conta_id === Number(id)));
      await marcar('conta', Number(id), mes, valor, 'pulando');
    },
    async pagarItem(_, { id, mes }) {
      const item = repo.mensal(banco(), mes).find(i => i.id === Number(id));
      const ultima = item.parcela && item.parcela === item.parc_total;
      await marcar('item', item.id, mes, item.valor, ultima ? 'corrente' : festaDe(item.categoria));
    },
    async quantos(_, { id, d, mes }) {
      const item = repo.mensal(banco(), mes).find(i => i.id === Number(id));
      await gravar(db => repo.definirQuantidade(db, item.id, mes, item.qtd + Number(d)));
    },
    async receber(_, { id, mes }) {
      const r = repo.receitas(banco(), mes).find(x => x.id === Number(id));
      await gravar(db => {
        // o salário (provento fixo) entra líquido dos descontos em folha
        const descontos = r.recorrente ? soma(repo.mensal(db, mes).filter(i => i.conta_tipo === 'folha')) : 0;
        repo.alternarRecebido(db, r.id, mes, r.valor - descontos);
      });
      if (repo.recebidos(banco(), mes).has(r.id)) festejar(E_DECIMO.test(r.descricao) ? 'presente' : 'moedas');
    },
  },
  formularios: { lancamento: salvarLancamento, provento: salvarProvento, ...formulariosRelatorio },
};

document.addEventListener('input', e => { if (e.target.form?.dataset.form === 'lancamento') previaParcelas(e.target.form); });
document.addEventListener('change', e => {
  if (e.target.form?.dataset.form !== 'lancamento') return;
  if (['conta_id', 'data'].includes(e.target.name)) sugerirMes(e.target.form);
  if (e.target.name === 'inicio') mostrarMes(e.target.form);
});

// Hoje: quanto dá para gastar e o que vem pela frente. Parte sempre da data atual.
import * as repo from '../../db/repositorio.js';
import { banco, gravar } from '../../db/banco.js';
import { proximos, hojeIso } from '../../servicos/projecao.js';
import { coluna, secao } from '../../ui/componentes.js';
import { abrirCaixa, fecharCaixa, campoValor } from '../../ui/janela.js';
import { centavos, esc } from '../../ui/formato.js';
import { carregarExemplo } from '../../db/exemplo.js';
import { resumo } from './resumo.js';
import { linhaDoTempo, resolvidos } from './linhaDoTempo.js';
import { atencao, cartoes, proximosPassos } from './paineis.js';
import { boasVindas, primeirosPassos, salvarPrimeirosPassos } from './boasVindas.js';
import { soma } from '../../dominio/calculos.js';

export default {
  id: 'hoje', rotulo: 'Hoje', titulo: 'Hoje', icone: 'inicio',
  render({ db, tudo }) {
    if (!repo.lancamentos(db).length && !repo.meses(db).some(m => repo.receitas(db, m).length)) return boasVindas();
    const p = proximos(db);
    return coluna(
      resumo(p, -soma(repo.movimentos(db).filter(m => m.tipo === 'gasto' && m.data === p.hoje))),
      secao({ titulo: 'Agenda', corpo: linhaDoTempo(p, tudo) + resolvidos(p), ordem: 3, cresce: true }),
    ) + coluna(proximosPassos(db), atencao(db, p), cartoes(db, p));
  },
  acoes: {
    corrigirSaldo() {
      abrirCaixa('Saldo em conta', `<form data-form="saldo">${campoValor('saldo', repo.saldo(banco())?.valor, 'Quanto tem agora')}
        <p class="nota">Daí em diante ele acompanha o que você marcar como pago ou recebido.</p>
        <div class="fixo"><button class="prim">Salvar</button></div></form>`);
      return false;
    },
    verPendencias() {
      abrirCaixa('A confirmar', repo.pendencias(banco()).map(p => `<div class="pend"><b>${esc(p.descricao)}</b><p>${esc(p.revisar)}</p>
        <div class="acoes"><button data-acao="editar" data-id="${p.id}">Editar</button><button class="prim" data-acao="confirmar" data-id="${p.id}">Está certo</button></div></div>`).join(''));
      return false;
    },
    comecar() { primeirosPassos(); return false; },
    async usarExemplo() { await gravar(db => carregarExemplo(db)); },
  },
  formularios: {
    primeirosPassos: salvarPrimeirosPassos,
    async saldo(_, v) {
      const valor = centavos(v.saldo);
      if (valor == null || Number.isNaN(valor)) return 'Valor inválido.';
      await gravar(db => repo.informarSaldo(db, valor, hojeIso()));
      fecharCaixa();
    },
  },
};

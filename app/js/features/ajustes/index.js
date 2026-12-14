// Ajustes: aparência, contas e cartões, período e seus dados.
import * as repo from '../../db/repositorio.js';
import { banco, gravar } from '../../db/banco.js';
import { avatarConta, objeto } from '../../ui/avatar.js';
import { coluna, secao, linhaAbrir, botao } from '../../ui/componentes.js';
import { campo, fecharCaixa } from '../../ui/janela.js';
import { PALETAS } from '../../config/paletas.js';
import { aplicarPaleta, paletaAtual } from '../../ui/tema.js';
import { TIPOS_CONTA } from '../../config/app.js';
import { acoesCartao, formulariosCartao } from './cartoes.js';
import { acoesDados } from './dados.js';

export default {
  id: 'ajustes', rotulo: 'Ajustes', titulo: 'Ajustes', icone: 'ajustes', utilitaria: true,
  render({ db }) {
    const cfg = repo.config(db);
    const paletas = `<div class="paletas">${PALETAS.map(p => `<button data-acao="paleta" data-id="${p.id}" aria-pressed="${p.id === paletaAtual()}">
      <span>${p.amostra.map(c => `<i style="background:${c}"></i>`).join('')}</span>${p.nome}</button>`).join('')}</div>`;
    const contas = repo.contas(db).map(c => linhaAbrir('abrirConta', c.id, avatarConta(c), c.nome, `<small>${TIPOS_CONTA[c.tipo]}</small>`));

    return coluna(
      secao({ titulo: 'Contas e cartões', ordem: 1, cresce: true,
        corpo: `<div class="lista">${contas.join('')}${linhaAbrir('novaConta', 0, objeto('cartao'), 'Adicionar cartão ou conta')}</div>` }),
    ) + coluna(
      secao({ titulo: 'Aparência', corpo: paletas, ordem: 2 }),
      secao({ titulo: 'Período acompanhado', ordem: 3, corpo: `<form data-form="periodo"><div class="pilha-campos">
        ${campo('De', 'mes_inicial', cfg.mes_inicial, 'type="month" required')}${campo('Até', 'mes_final', cfg.mes_final, 'type="month" required')}</div>
        <button>Salvar período</button></form>` }),
    ) + coluna(
      secao({ titulo: 'Levar no celular', ordem: 4, corpo: `<p class="nota">Contas, faturas, parcelas e gastos em um PDF com formato de celular.</p>
        <div class="acoes">${botao('relatorio', 'Exportar PDF', { classe: 'prim' })}${botao('lembretes', 'Vencimentos no calendário')}</div>` }),
      secao({ titulo: 'Seus dados', ordem: 5, corpo: `<p class="nota">Ficam só neste aparelho. Faça backup de vez em quando.</p>
        <div class="acoes">${botao('exportar', 'Backup .sqlite')}${botao('exportarCsv', 'Planilha .csv')}<label class="botao">Importar<input data-arquivo="importar" type="file" hidden></label></div>` }),
    );
  },
  acoes: { paleta(_, { id }) { aplicarPaleta(id); }, ...acoesCartao, ...acoesDados },
  formularios: {
    ...formulariosCartao,
    async periodo(_, v) {
      if (!v.mes_inicial || !v.mes_final || v.mes_final < v.mes_inicial) return 'Período inválido.';
      await gravar(db => ['mes_inicial', 'mes_final'].forEach(k => repo.salvarConfig(db, k, v[k])));
      fecharCaixa();
    },
  },
};

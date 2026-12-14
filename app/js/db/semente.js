// Carga inicial a partir de um JSON privado (fora do código). Sem arquivo, o app começa vazio.
import { somarMeses, mesDeHoje } from '../dominio/meses.js';
import { HORIZONTE_PADRAO } from '../config/app.js';
import { CATEGORIAS } from '../config/categorias.js';
import { inserir, idCategoria } from './repositorio.js';

export function semear(db, dados) {
  db.transacao(() => {
    const inicial = dados.config?.mes_inicial ?? mesDeHoje();
    const config = { mes_inicial: inicial, mes_final: somarMeses(inicial, HORIZONTE_PADRAO), ...dados.config };
    for (const [chave, valor] of Object.entries(config)) inserir(db, 'config', { chave, valor });

    const contas = {};
    for (const { faturas = [], ...conta } of dados.contas ?? []) {
      contas[conta.nome] = inserir(db, 'conta', conta);
      faturas.forEach(f => inserir(db, 'fatura', { conta_id: contas[conta.nome], ...f }));
    }
    for (const { conta, categoria, ...l } of dados.lancamentos ?? [])
      inserir(db, 'lancamento', { ...l, conta_id: contas[conta], categoria_id: idCategoria(db, categoria) });
    for (const r of dados.receitas ?? []) inserir(db, 'receita', r);

    // sem carga própria: categorias e as contas que todo mundo tem
    if (!dados.contas?.length) {
      for (const { nome } of CATEGORIAS) idCategoria(db, nome);
      inserir(db, 'conta', { nome: 'Pix', tipo: 'outro', cor: 3 });
      inserir(db, 'conta', { nome: 'Folha', tipo: 'folha', cor: 0 });
    }
  });
}


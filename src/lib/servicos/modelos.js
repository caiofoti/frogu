// Aplica um modelo: entrada principal, gastos fixos preenchidos, limites por categoria e uma reserva de emergência.
import * as repo from '../db/repositorio.js';
import { mesDeHoje, somarMeses } from '../dominio/meses.js';
import { MESES_RESERVA } from '../config/app.js';

const contaPadrao = db =>
  db.um("SELECT id FROM conta WHERE tipo='outro' ORDER BY id")?.id ?? repo.inserir(db, 'conta', { nome: 'Pix e dinheiro', tipo: 'outro', cor: 3 });

/**
 * `renda` e cada `fixos[i].valor` estão em centavos; o que vier zerado é ignorado.
 * Devolve quantos itens foram criados.
 */
export function aplicarModelo(db, modelo, { renda = 0, fixos = [] }) {
  const mes = mesDeHoje(), conta = contaPadrao(db);
  let criados = 0;
  if (renda > 0 && !db.um('SELECT 1 AS x FROM receita WHERE recorrente=1 LIMIT 1'))
    { repo.inserir(db, 'receita', { descricao: 'Salário', valor: renda, inicio: mes, recorrente: 1 }); criados++; }

  for (const { descricao, categoria, ir, valor } of fixos) {
    if (!(valor > 0) || db.um('SELECT 1 AS x FROM lancamento WHERE recorrente=1 AND descricao=? COLLATE NOCASE', [descricao])) continue;
    repo.inserir(db, 'lancamento', { conta_id: conta, categoria_id: repo.idCategoria(db, categoria), descricao, valor, inicio: mes, recorrente: 1, ir: ir ?? null });
    criados++;
  }
  if (renda > 0) {
    for (const [categoria, pct] of Object.entries(modelo.limites)) repo.salvarOrcamento(db, categoria, Math.round(renda * pct / 100));
    if (!repo.objetivos(db).length)
      repo.inserir(db, 'objetivo', { nome: 'Reserva de emergência', alvo: renda * MESES_RESERVA, guardado: 0, prazo: somarMeses(mes, 12) });
  }
  return criados;
}

// Os alicerces de uma vida financeira organizada, na ordem em que ajudam: o que já está feito e o que falta.
import * as repo from '../db/repositorio.js';

export function alicerces(db) {
  const tem = {
    saldo: !!repo.saldo(db),
    entrada: repo.meses(db).some(m => repo.receitas(db, m).length),
    fixos: repo.lancamentos(db).some(l => l.recorrente),
    limites: repo.orcamentos(db).length > 0,
    reserva: repo.reservas(db).length > 0 || repo.objetivos(db).length > 0,
    backup: !!localStorage.ultimoBackup,
  };
  return [
    ['saldo', 'Informar quanto você tem agora', tem.saldo],
    ['entrada', 'Cadastrar o que entra todo mês', tem.entrada],
    ['fixos', 'Cadastrar contas e gastos fixos', tem.fixos],
    ['limites', 'Definir limites por categoria', tem.limites],
    ['reserva', 'Começar uma reserva de emergência', tem.reserva],
    ['backup', 'Guardar uma cópia dos dados', tem.backup],
  ].map(([id, titulo, ok]) => ({ id, titulo, ok }));
}

// Aplica os pacotes pendentes que o servidor local oferece. Na hospedagem estática não há nenhum.
import { banco, importarPacote } from './banco.js';
import { jaAplicado } from './pacote.js';
import { saldo, meses } from './repositorio.js';
import { sobraDoMes } from '../servicos/sobra.js';

const recibo = dados => fetch('recibo', { method: 'POST', body: JSON.stringify(dados) }).catch(() => {});

export async function aplicarPendentes() {
  const lista = await fetch('pacotes.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : []).catch(() => []);
  const feitos = [];
  for (const p of lista) {
    if (!p?.id || jaAplicado(banco(), p.id)) continue;
    try {
      const resumo = await importarPacote(p);
      feitos.push(resumo);
      const sobras = Object.fromEntries(meses(banco()).slice(0, 3).map(m => [m, sobraDoMes(banco(), m)]));
      await recibo({ id: p.id, ok: true, ...resumo, saldo: saldo(banco())?.valor, sobras });
    } catch (e) {
      // a lista atual ajuda a entender por que o pacote não serviu
      await recibo({ id: p.id, ok: false, erro: e.message, lancamentos: banco().query(
        'SELECT c.nome AS conta, l.descricao, l.inicio, l.fim, l.valor, l.parc_ini, l.parc_total, l.recorrente FROM lancamento l JOIN conta c ON c.id=l.conta_id') });
      throw e;
    }
  }
  return feitos;
}

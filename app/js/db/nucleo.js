// Acesso ao SQLite sem dependência de navegador (usado também nos testes).
import { MIGRACOES } from './schema.js';

export function criarBanco(SQL, bytes) {
  const db = bytes ? new SQL.Database(bytes) : new SQL.Database();
  const ligarFk = () => db.run('PRAGMA foreign_keys = ON');
  ligarFk();

  function query(sql, params = []) {
    const st = db.prepare(sql);
    try {
      st.bind(params);
      const linhas = [];
      while (st.step()) linhas.push(st.getAsObject());
      return linhas;
    } finally { st.free(); }
  }
  const run = (sql, params = []) => db.run(sql, params);
  const um = (sql, params) => query(sql, params)[0];

  function transacao(fn) {
    run('BEGIN');
    try { const r = fn(); run('COMMIT'); return r; }
    catch (e) { run('ROLLBACK'); throw e; }
  }

  function migrar() {
    const versao = um('PRAGMA user_version').user_version;
    if (versao > MIGRACOES.length) throw new Error('Banco criado por uma versão mais nova do app.');
    if (versao === MIGRACOES.length) return false;
    transacao(() => {
      MIGRACOES.slice(versao).forEach(sql => db.exec(sql));
      run(`PRAGMA user_version = ${MIGRACOES.length}`);
    });
    return true;
  }

  // export() reabre o arquivo e desliga os PRAGMAs
  const exportar = () => { const bytes = db.export(); ligarFk(); return bytes; };

  return { query, run, um, transacao, migrar, exportar };
}

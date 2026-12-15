// Lê faturas e extratos em CSV (Nubank e formatos parecidos).

function campos(linha, sep) {
  const out = [];
  let atual = '', aspas = false;
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    if (aspas) {
      if (c !== '"') atual += c;
      else if (linha[i + 1] === '"') atual += linha[++i];
      else aspas = false;
    } else if (c === '"') aspas = true;
    else if (c === sep) { out.push(atual); atual = ''; }
    else atual += c;
  }
  out.push(atual);
  return out.map(s => s.trim());
}

function valorCentavos(txt) {
  let t = txt.replace(/[R$\s]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const n = Number(t);
  return t && Number.isFinite(n) ? Math.round(n * 100) : null;
}

/** Aceita 2031-01-31 e 31/01/2031; devolve sempre o primeiro formato. */
function dataIso(txt) {
  const br = txt.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  return br ? `${br[3]}-${br[2]}-${br[1]}` : txt.match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? null;
}

const limpo = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * Devolve só as despesas: { descricao, valor, parc_ini, parc_total, data }.
 * Na fatura do Nubank a compra é positiva; no extrato da conta a saída é negativa.
 */
export function lerCsv(texto) {
  const linhas = texto.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
  if (linhas.length < 2) return [];
  const sep = linhas[0].split(';').length > linhas[0].split(',').length ? ';' : ',';
  const cab = campos(linhas[0], sep).map(limpo);
  const coluna = (...nomes) => cab.findIndex(c => nomes.some(n => c.startsWith(n)));
  const iDesc = coluna('title', 'descri', 'historico', 'lancamento'), iValor = coluna('amount', 'valor'), iData = coluna('date', 'data');
  if (iDesc < 0 || iValor < 0) return [];

  const brutas = linhas.slice(1).map(l => campos(l, sep))
    .map(c => ({ descricao: c[iDesc] ?? '', valor: valorCentavos(c[iValor] ?? ''), data: dataIso(c[iData] ?? '') }))
    .filter(x => x.descricao && x.valor);
  const saidaNegativa = brutas.filter(x => x.valor < 0).length > brutas.length / 2;

  return brutas
    .map(x => ({ ...x, valor: saidaNegativa ? -x.valor : x.valor }))
    .filter(x => x.valor > 0 && !/pagamento (recebido|da fatura|de fatura)/.test(limpo(x.descricao)))
    .map(x => {
      const m = x.descricao.match(/\s*(?:-\s*)?(?:parcela\s*)?\b(\d{1,2})\s*\/\s*(\d{1,2})\s*$/i);
      const ini = m && Number(m[1]), total = m && Number(m[2]);
      return m && ini >= 1 && ini <= total && total > 1
        ? { ...x, descricao: x.descricao.slice(0, m.index).trim() || x.descricao, parc_ini: ini, parc_total: total }
        : { ...x, parc_ini: null, parc_total: null };
    });
}

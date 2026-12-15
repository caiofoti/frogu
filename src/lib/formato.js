export const brl = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const num = c => (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 });

/** "1.234,56" | "1234.56" -> centavos; vazio -> null; inválido -> NaN */
export function centavos(txt) {
  const partes = String(txt).split('+');
  if (partes.length > 1) { // "12+8,50" soma na hora
    const v = partes.map(centavos);
    return v.every(Number.isFinite) ? v.reduce((a, b) => a + b, 0) : NaN;
  }
  let t = String(txt).replace(/[R$\s]/g, '');
  if (!t) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : NaN;
}
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

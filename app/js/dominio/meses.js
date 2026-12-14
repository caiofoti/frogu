const NOMES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const indiceMes = m => Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1;
export const deIndice = i => `${Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`;
export const somarMeses = (m, n) => deIndice(indiceMes(m) + n);
export const nomeMes = m => `${NOMES[m.slice(5) - 1]}/${m.slice(2, 4)}`;
export const mesDeHoje = () => new Date().toLocaleDateString('sv').slice(0, 7);

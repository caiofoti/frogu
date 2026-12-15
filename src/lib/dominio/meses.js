const NOMES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const indiceMes = m => Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1;
export const deIndice = i => `${Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`;
export const somarMeses = (m, n) => deIndice(indiceMes(m) + n);
export const diasNoMes = mes => new Date(Number(mes.slice(0, 4)), Number(mes.slice(5)), 0).getDate();
export const nomeMes = m => `${NOMES[m.slice(5) - 1]}/${m.slice(2, 4)}`;
export const mesDeHoje = () => new Date().toLocaleDateString('sv').slice(0, 7);

/** Dia dentro do mês; 31 em fevereiro vira o último dia. */
export const dataNoMes = (mes, dia) => {
  const ultimo = new Date(Number(mes.slice(0, 4)), Number(mes.slice(5)), 0).getDate();
  return `${mes}-${String(Math.min(dia, ultimo)).padStart(2, '0')}`;
};
const meioDia = data => new Date(`${data}T12:00:00`);
export const mesCurto = m => nomeMes(m).slice(0, 3);
export const diaMes = data => `${data.slice(8)}/${data.slice(5, 7)}`;
export const diaSemana = data => meioDia(data).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
export const somarDias = (data, n) => new Date(Date.parse(`${data}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

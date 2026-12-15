// Gera um calendário (.ics) com os vencimentos, com alerta dois dias antes.
const texto = s => String(s).replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');

export function gerarIcs(eventos) {
  const linhas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//frogu//PT-BR'];
  for (const e of eventos) {
    const dia = e.data.replaceAll('-', '');
    linhas.push('BEGIN:VEVENT', `UID:${e.id}@financas`, `DTSTAMP:${dia}T000000Z`, `DTSTART;VALUE=DATE:${dia}`,
      `SUMMARY:${texto(e.titulo)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${texto(e.titulo)}`, 'TRIGGER:-P2D', 'END:VALARM', 'END:VEVENT');
  }
  linhas.push('END:VCALENDAR');
  return linhas.join('\r\n') + '\r\n';
}

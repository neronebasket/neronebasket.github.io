const formatter = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' });

export function romeDate(now = new Date()) {
  return formatter.format(now);
}

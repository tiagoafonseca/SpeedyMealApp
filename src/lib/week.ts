// Calendar helpers for the weekly plan (spec 5.2): weeks run Monday to Sunday.
// Dates are 'YYYY-MM-DD' strings in the phone's local calendar.
// Pure module: no React Native imports, so it runs under `node --test`.

// Calendar arithmetic is done at UTC midnight so daylight-saving never shifts a day.
function toUtc(date: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUtc(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const d = toUtc(date);
  d.setUTCDate(d.getUTCDate() + days);
  return fromUtc(d);
}

/** Monday of the week that contains `date`. */
export function weekStart(date: string): string {
  const daysSinceMonday = (toUtc(date).getUTCDay() + 6) % 7;
  return addDays(date, -daysSinceMonday);
}

export function weekDays(monday: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** Today's date in the phone's time zone. */
export function localDate(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Past days of the plan are read-only (spec 5.2). */
export function isEditable(date: string, today: string): boolean {
  return date >= today;
}

// Written out instead of using Intl, whose PT-PT names differ between phones.
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function dayMonth(date: string): { dia: number; mes: string } {
  const d = toUtc(date);
  return { dia: d.getUTCDate(), mes: MESES[d.getUTCMonth()] };
}

/** "Segunda, 21 dez" */
export function dayLabel(date: string): string {
  const { dia, mes } = dayMonth(date);
  return `${DIAS[toUtc(date).getUTCDay()]}, ${dia} ${mes}`;
}

/** "21 – 27 dez", or "28 dez – 3 jan" when the week crosses months. */
export function weekLabel(monday: string): string {
  const from = dayMonth(monday);
  const to = dayMonth(addDays(monday, 6));
  return from.mes === to.mes
    ? `${from.dia} – ${to.dia} ${to.mes}`
    : `${from.dia} ${from.mes} – ${to.dia} ${to.mes}`;
}

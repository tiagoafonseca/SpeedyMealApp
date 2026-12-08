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

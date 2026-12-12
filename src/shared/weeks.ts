/** The date (YYYY-MM-DD) on which the week containing this moment began, in the school's time zone. */
export function weekKey(ms: number, timezone: string, weekStart: number): string {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(ms)
    .split('-')
    .map(Number);
  const local = new Date(Date.UTC(y!, m! - 1, d!));
  local.setUTCDate(local.getUTCDate() - ((local.getUTCDay() - weekStart + 7) % 7));
  return local.toISOString().slice(0, 10);
}

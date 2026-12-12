// Making a formatter is slow enough to break the free plan's time limit, so each is made once.
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timezone: string) {
  let found = formatters.get(timezone);
  if (!found) {
    found = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' });
    formatters.set(timezone, found);
  }
  return found;
}

/** The date (YYYY-MM-DD) on which the week containing this moment began, in the school's time zone. */
export function weekKey(ms: number, timezone: string, weekStart: number): string {
  const [y, m, d] = formatter(timezone).format(ms).split('-').map(Number);
  const local = new Date(Date.UTC(y!, m! - 1, d!));
  local.setUTCDate(local.getUTCDate() - ((local.getUTCDay() - weekStart + 7) % 7));
  return local.toISOString().slice(0, 10);
}

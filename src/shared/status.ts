import { weekKey } from './weeks';

export type Cell = 'present' | 'excused' | 'absent' | 'blank';
export type Notice = 'none' | 'first' | 'second' | 'suspended' | 'exempt';

export const WEEKS_PER_TERM = 12;

/** One column for each week of the term in which the subject had a session. */
export function weekColumns(sessionStarts: number[], termStart: string, timezone: string, weekStart: number): string[] {
  return termWeeks(sessionStarts.map((ms) => weekKey(ms, timezone, weekStart)), termStart, timezone, weekStart);
}

/** The same, for session weeks that have already been worked out. */
export function termWeeks(sessionWeeks: string[], termStart: string, timezone: string, weekStart: number): string[] {
  const first = weekKey(Date.parse(`${termStart}T12:00:00Z`), timezone, weekStart);
  return [...new Set(sessionWeeks.filter((w) => w >= first))].sort().slice(0, WEEKS_PER_TERM);
}

export function cellFor(x: {
  override: 'present' | 'excused' | null;
  attended: boolean;
  weekOver: boolean;
  section: number | null;
  sectionsHeld: number[];
}): Cell {
  if (x.override) return x.override;
  if (x.attended) return 'present';
  if (!x.weekOver) return 'blank';
  const held = x.section === null ? x.sectionsHeld.length > 0 : x.sectionsHeld.includes(x.section);
  return held ? 'absent' : 'blank';
}

export function noticeFor(absences: number, exempt: boolean): Notice {
  if (exempt) return 'exempt';
  if (absences >= 5) return 'suspended';
  if (absences === 4) return 'second';
  return absences === 3 ? 'first' : 'none';
}

import { cellFor, noticeFor, termWeeks, type Cell, type Notice } from './status';
import { weekKey } from './weeks';

export type Entry = { sessionId: number; at: number; section: number; teacher: string; source: string; flags: string; guest: boolean };
export type Mark = { value: 'present' | 'excused'; by: string; at: number };
export type TableRow = {
  collegeId: string;
  name: string;
  section: number | null;
  cells: { value: Cell; entries: Entry[]; mark: Mark | null }[];
  absences: number;
  notice: Notice;
  exempt: { by: string; at: number } | null;
};

export type SessionRow = { id: number; section: number; started_at: number; teacher: string };
export type AttendanceRow = { session_id: number; college_id: string; source: string; at: number; flags: string };
export type Person = { college_id: string; name: string; section: number | null };
export type MarkRow = { college_id: string; week: string; value: 'present' | 'excused'; by: string | null; at: number };
export type ExemptRow = { college_id: string; by: string | null; at: number };

/** The stored records of one subject, as the server reads them. */
export type TableData = {
  subject: { id: number; name: string; termStart: string };
  timezone: string;
  weekStart: number;
  now: number;
  sessions: SessionRow[];
  attendance: AttendanceRow[];
  listed: Person[];
  accounts: Person[];
  overrides: MarkRow[];
  exemptions: ExemptRow[];
};

/**
 * Turns the records into weeks, cells and notices. The full table is worked out in the
 * teacher's browser: for a whole year group it takes longer than the free server allows.
 */
export function buildTable(data: TableData) {
  const { subject, timezone, weekStart, sessions, listed } = data;
  const week = (ms: number) => weekKey(ms, timezone, weekStart);
  // Each session's week is worked out once: a full year group has thousands of cells.
  const sessionById = new Map(sessions.map((s) => [s.id, { ...s, week: week(s.started_at) }]));
  const dated = [...sessionById.values()];
  const keys = termWeeks(dated.map((s) => s.week), subject.termStart, timezone, weekStart);
  const thisWeek = week(data.now);
  const weeks = keys.map((key) => ({
    key,
    sessions: dated.filter((s) => s.week === key).map((s) => ({ id: s.id, section: s.section, at: s.started_at, teacher: s.teacher })),
  }));
  const sectionsHeld = weeks.map((w) => w.sessions.map((s) => s.section));

  const entries = new Map<string, Map<string, AttendanceRow[]>>();
  for (const a of data.attendance) {
    const session = sessionById.get(a.session_id);
    if (!session) continue;
    let mine = entries.get(a.college_id);
    if (!mine) entries.set(a.college_id, (mine = new Map()));
    const inWeek = mine.get(session.week);
    if (inWeek) inWeek.push(a);
    else mine.set(session.week, [a]);
  }
  const accounts = new Map(data.accounts.map((a) => [a.college_id, a]));
  const marks = new Map(data.overrides.map((o) => [`${o.college_id}|${o.week}`, { value: o.value, by: o.by ?? '', at: o.at } as Mark]));
  const exempt = new Map(data.exemptions.map((e) => [e.college_id, { by: e.by ?? '', at: e.at }]));

  const rowFor = (person: Person): TableRow => {
    const mine = entries.get(person.college_id);
    const cells = keys.map((key, i) => {
      const here: Entry[] = (mine?.get(key) ?? []).map((a) => {
        const session = sessionById.get(a.session_id)!;
        return {
          sessionId: a.session_id, at: a.at, section: session.section, teacher: session.teacher, source: a.source, flags: a.flags,
          guest: person.section !== null && person.section !== session.section,
        };
      });
      const mark = marks.get(`${person.college_id}|${key}`) ?? null;
      const value = cellFor({
        override: mark?.value ?? null,
        attended: here.length > 0,
        weekOver: key < thisWeek,
        section: person.section,
        sectionsHeld: sectionsHeld[i]!,
      });
      return { value, entries: here, mark };
    });
    const absences = cells.filter((c) => c.value === 'absent').length;
    const excused = exempt.get(person.college_id) ?? null;
    return { collegeId: person.college_id, name: person.name, section: person.section, cells, absences, notice: noticeFor(absences, !!excused), exempt: excused };
  };

  const listedIds = new Set(listed.map((p) => p.college_id));
  const byName = (a: TableRow, b: TableRow) => a.name.localeCompare(b.name);
  const students = listed.map(rowFor).sort(byName);
  // Historical records for IDs outside the roster carry no absences or notices.
  const historical = new Set([...entries.keys(), ...data.overrides.map((r) => r.college_id), ...exempt.keys()]);
  const others = [...historical]
    .filter((id) => !listedIds.has(id))
    .map((id) => rowFor(accounts.get(id) ?? { college_id: id, name: id, section: null }))
    .map((r) => ({ ...r, absences: 0, notice: 'none' as Notice, cells: r.cells.map((c) => (c.value === 'absent' ? { ...c, value: 'blank' as Cell } : c)) }));
  return { subject: { id: subject.id, name: subject.name }, weeks, students, others };
}

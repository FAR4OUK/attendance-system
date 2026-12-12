import { cellFor, noticeFor, weekColumns, type Cell, type Notice } from '../shared/status';
import { weekKey } from '../shared/weeks';
import { getSettings } from './settings';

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

type SessionRow = { id: number; section: number; started_at: number; teacher: string };
type AttendanceRow = { session_id: number; college_id: string; source: string; at: number; flags: string };
type Person = { college_id: string; name: string; section: number | null };

type SubjectRow = { id: number; name: string; term_start: string };

/**
 * Tables for one subject or all of them, optionally for one student only.
 * The number of queries does not grow with the number of subjects.
 */
export async function subjectTables(db: D1Database, subjectId: number | null, collegeId: string | null = null) {
  const { timezone, weekStart } = await getSettings(db);
  const [subjectRows, sessionRows, attendanceRows, listedRows, accountRows, overrideRows, exemptRows] = await db.batch<any>([
    db.prepare("SELECT id, name, term_start FROM subjects WHERE ?1 IS NULL OR id = ?1 ORDER BY term_start DESC, name").bind(subjectId),
    db.prepare("SELECT s.subject_id, s.id, s.section, s.started_at, COALESCE(u.name, '') AS teacher FROM sessions s LEFT JOIN accounts u ON u.id = s.teacher_id WHERE ?1 IS NULL OR s.subject_id = ?1 ORDER BY s.started_at").bind(subjectId),
    db.prepare("SELECT a.session_id, a.college_id, a.source, a.at, a.flags FROM attendance a JOIN sessions s ON s.id = a.session_id WHERE (?1 IS NULL OR s.subject_id = ?1) AND (?2 IS NULL OR a.college_id = ?2) ORDER BY a.at").bind(subjectId, collegeId),
    db.prepare("SELECT college_id, name, section FROM students WHERE ?1 IS NULL OR college_id = ?1").bind(collegeId),
    db.prepare("SELECT college_id, name, section FROM accounts WHERE college_id IS NOT NULL AND (?1 IS NULL OR college_id = ?1)").bind(collegeId),
    db.prepare("SELECT o.subject_id, o.college_id, o.week, o.value, o.at, u.name AS by FROM overrides o LEFT JOIN accounts u ON u.id = o.by_id WHERE (?1 IS NULL OR o.subject_id = ?1) AND (?2 IS NULL OR o.college_id = ?2)").bind(subjectId, collegeId),
    db.prepare("SELECT e.subject_id, e.college_id, e.at, u.name AS by FROM exemptions e LEFT JOIN accounts u ON u.id = e.by_id WHERE (?1 IS NULL OR e.subject_id = ?1) AND (?2 IS NULL OR e.college_id = ?2)").bind(subjectId, collegeId),
  ]);
  const listed = listedRows!.results as Person[];
  const accounts = new Map((accountRows!.results as Person[]).map((a) => [a.college_id, a]));
  const ofSubject = (rows: any[], id: number) => rows.filter((r) => r.subject_id === id);

  return (subjectRows!.results as SubjectRow[]).map((subject) =>
    buildTable(subject, {
      timezone,
      weekStart,
      listed,
      accounts,
      sessions: ofSubject(sessionRows!.results, subject.id) as SessionRow[],
      attendance: attendanceRows!.results as AttendanceRow[],
      overrides: ofSubject(overrideRows!.results, subject.id),
      exemptions: ofSubject(exemptRows!.results, subject.id),
    }),
  );
}

export const subjectTable = async (db: D1Database, subjectId: number) => (await subjectTables(db, subjectId))[0] ?? null;

function buildTable(
  subject: SubjectRow,
  data: {
    timezone: string; weekStart: number; listed: Person[]; accounts: Map<string, Person>;
    sessions: SessionRow[]; attendance: AttendanceRow[]; overrides: any[]; exemptions: any[];
  },
) {
  const { timezone, weekStart, listed, accounts, sessions } = data;
  const week = (ms: number) => weekKey(ms, timezone, weekStart);
  const keys = weekColumns(sessions.map((s) => s.started_at), subject.term_start, timezone, weekStart);
  const thisWeek = week(Date.now());
  const weeks = keys.map((key) => ({
    key,
    sessions: sessions.filter((s) => week(s.started_at) === key).map((s) => ({ id: s.id, section: s.section, at: s.started_at, teacher: s.teacher })),
  }));

  const sessionById = new Map(sessions.map((s) => [s.id, s]));
  const entries = new Map<string, AttendanceRow[]>();
  for (const a of data.attendance) if (sessionById.has(a.session_id)) entries.set(a.college_id, [...(entries.get(a.college_id) ?? []), a]);
  const marks = new Map(data.overrides.map((o) => [`${o.college_id}|${o.week}`, { value: o.value, by: o.by ?? '', at: o.at } as Mark]));
  const exempt = new Map(data.exemptions.map((e) => [e.college_id as string, { by: (e.by ?? '') as string, at: e.at as number }]));

  const rowFor = (person: Person): TableRow => {
    const mine = entries.get(person.college_id) ?? [];
    const cells = weeks.map(({ key, sessions: held }) => {
      const here: Entry[] = mine
        .filter((a) => week(sessionById.get(a.session_id)!.started_at) === key)
        .map((a) => {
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
        sectionsHeld: held.map((s) => s.section),
      });
      return { value, entries: here, mark };
    });
    const absences = cells.filter((c) => c.value === 'absent').length;
    const excused = exempt.get(person.college_id) ?? null;
    return { collegeId: person.college_id, name: person.name, section: person.section, cells, absences, notice: noticeFor(absences, !!excused), exempt: excused };
  };

  const listedIds = new Set(listed.map((p) => p.college_id));
  const byName = (a: TableRow, b: TableRow) => a.name.localeCompare(b.name);
  const students = listed.map((p) => rowFor({ ...p, section: p.section ?? accounts.get(p.college_id)?.section ?? null })).sort(byName);
  // IDs that scanned but are not on the class list. They have no absences or notices.
  const others = [...entries.keys()]
    .filter((id) => !listedIds.has(id))
    .map((id) => rowFor(accounts.get(id) ?? { college_id: id, name: id, section: null }))
    .map((r) => ({ ...r, absences: 0, notice: 'none' as Notice, cells: r.cells.map((c) => (c.value === 'absent' ? { ...c, value: 'blank' as Cell } : c)) }));
  return { subject: { id: subject.id, name: subject.name }, weeks, students, others };
}

export const allSubjects = async (db: D1Database) =>
  (await db.prepare('SELECT id, name, term_start AS termStart FROM subjects ORDER BY term_start DESC, name').all<{ id: number; name: string; termStart: string }>()).results;

export async function linkStudent(db: D1Database, fromId: string, toId: string, toName: string) {
  const [from, to] = await Promise.all(
    [fromId, toId].map((id) => db.prepare('SELECT id FROM accounts WHERE college_id = ?').bind(id).first<{ id: number }>()),
  );
  const statements = [
    db.prepare('UPDATE OR IGNORE attendance SET college_id = ? WHERE college_id = ?').bind(toId, fromId),
    db.prepare('DELETE FROM attendance WHERE college_id = ?').bind(fromId),
  ];
  if (from && to) {
    statements.push(
      db.prepare('DELETE FROM passkeys WHERE account_id = ?').bind(from.id),
      db.prepare('DELETE FROM auth_tokens WHERE account_id = ?').bind(from.id),
      db.prepare('DELETE FROM accounts WHERE id = ?').bind(from.id),
    );
  } else if (from) {
    statements.push(db.prepare('UPDATE accounts SET college_id = ?, name = ? WHERE id = ?').bind(toId, toName, from.id));
  }
  await db.batch(statements);
}

import { buildTable, type TableData } from '../shared/table';
import { getSettings } from './settings';

type SubjectRow = { id: number; name: string; term_start: string };

/**
 * The records behind one subject's table or all of them, optionally for one student only.
 * The number of queries does not grow with the number of subjects.
 */
export async function tableData(db: D1Database, subjectId: number | null, collegeId: string | null = null): Promise<TableData[]> {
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
  const ofSubject = (rows: any[], id: number) => rows.filter((r) => r.subject_id === id);
  const now = Date.now();

  return (subjectRows!.results as SubjectRow[]).map((subject) => ({
    subject: { id: subject.id, name: subject.name, termStart: subject.term_start },
    timezone,
    weekStart,
    now,
    sessions: ofSubject(sessionRows!.results, subject.id),
    attendance: attendanceRows!.results as TableData['attendance'],
    listed: listedRows!.results as TableData['listed'],
    accounts: accountRows!.results as TableData['accounts'],
    overrides: ofSubject(overrideRows!.results, subject.id),
    exemptions: ofSubject(exemptRows!.results, subject.id),
  }));
}

export const subjectTables = async (db: D1Database, subjectId: number | null, collegeId: string | null = null) =>
  (await tableData(db, subjectId, collegeId)).map(buildTable);

export const allSubjects = async (db: D1Database) =>
  (await db.prepare('SELECT id, name, term_start AS termStart FROM subjects ORDER BY term_start DESC, name').all<{ id: number; name: string; termStart: string }>()).results;

export async function linkStudent(db: D1Database, fromId: string, toId: string, toName: string) {
  const staff = 'SELECT 1 FROM accounts WHERE college_id IN (?1, ?2) AND (is_admin = 1 OR is_teacher = 1)';
  const allowed = `NOT EXISTS (${staff})`;
  const target = 'SELECT 1 FROM accounts WHERE college_id = ?2';
  const source = 'SELECT id FROM accounts WHERE college_id = ?1';
  const prepare = (sql: string) => db.prepare(sql).bind(fromId, toId);
  const [blocked] = await db.batch([
    prepare(staff),
    prepare(`UPDATE OR IGNORE attendance SET college_id = ?2 WHERE college_id = ?1 AND ${allowed}`),
    prepare(`DELETE FROM attendance WHERE college_id = ?1 AND ${allowed}`),
    prepare(`DELETE FROM passkeys WHERE account_id = (${source}) AND EXISTS (${target}) AND ${allowed}`),
    prepare(`DELETE FROM auth_tokens WHERE account_id = (${source}) AND EXISTS (${target}) AND ${allowed}`),
    prepare(`DELETE FROM accounts WHERE college_id = ?1 AND EXISTS (${target}) AND ${allowed}`),
    db.prepare(`UPDATE accounts SET college_id = ?2, name = ?3 WHERE college_id = ?1 AND NOT EXISTS (${target}) AND ${allowed}`)
      .bind(fromId, toId, toName),
  ]);
  return blocked!.results.length === 0;
}

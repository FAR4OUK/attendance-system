export const OPEN_FOR_MS = 30 * 60 * 1000;

export type Session = {
  id: number;
  subject_id: number;
  section: number;
  teacher_id: number;
  started_at: number;
  ended_at: number | null;
  name_check: string | null;
  subject: string;
};

export const isOpen = (s: { started_at: number; ended_at: number | null }, nowMs: number) =>
  s.ended_at === null && nowMs - s.started_at < OPEN_FOR_MS;

export const findSession = (db: D1Database, id: number) =>
  db.prepare('SELECT s.*, j.name AS subject FROM sessions s JOIN subjects j ON j.id = s.subject_id WHERE s.id = ?').bind(id).first<Session>();

export const teachesSubject = async (db: D1Database, subjectId: number, accountId: number) =>
  !!(await db.prepare('SELECT 1 FROM subject_teachers WHERE subject_id = ? AND account_id = ?').bind(subjectId, accountId).first());

export type Present = { collegeId: string; name: string; section: number | null; source: string; flags: string };

export const presentIn = async (db: D1Database, sessionId: number) =>
  (
    await db
      .prepare(
        `SELECT a.college_id AS collegeId, COALESCE(e.name, s.name, u.name, a.college_id) AS name,
                e.section, a.source, a.flags
         FROM attendance a JOIN sessions j ON j.id = a.session_id
         LEFT JOIN subject_enrollments e ON e.subject_id = j.subject_id AND e.college_id = a.college_id
         LEFT JOIN students s ON s.college_id = a.college_id
         LEFT JOIN accounts u ON u.college_id = a.college_id
         WHERE a.session_id = ? ORDER BY a.at, a.id`,
      )
      .bind(sessionId)
      .all<Present>()
  ).results;

export const removeAttendance = (db: D1Database, sessionId: number, collegeId: string) =>
  db.prepare('DELETE FROM attendance WHERE session_id = ? AND college_id = ?').bind(sessionId, collegeId).run();

export const deleteSession = (db: D1Database, id: number) =>
  db.batch(
    ['DELETE FROM attendance WHERE session_id = ?', 'DELETE FROM session_devices WHERE session_id = ?', 'DELETE FROM sessions WHERE id = ?'].map(
      (sql) => db.prepare(sql).bind(id),
    ),
  );

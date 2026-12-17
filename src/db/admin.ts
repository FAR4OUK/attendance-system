import type { ListedStudent } from '../shared/classList';

// One statement for the whole list: the free plan limits how many queries a request may run.
export async function saveStudents(db: D1Database, students: ListedStudent[]): Promise<void> {
  await db
    .prepare(
      `INSERT INTO students (college_id, name, section)
       SELECT value->>'collegeId', value->>'name', value->>'section' FROM json_each(?1) WHERE true
       ON CONFLICT (college_id) DO UPDATE SET name = excluded.name, section = COALESCE(excluded.section, students.section)`,
    )
    .bind(JSON.stringify(students))
    .run();
}

export async function overview(db: D1Database) {
  const [subjects, links, staff, counts] = await db.batch<any>([
    db.prepare(`SELECT id, name, term_start AS termStart,
      (SELECT COUNT(*) FROM subject_enrollments e WHERE e.subject_id = subjects.id) AS enrolledCount
      FROM subjects ORDER BY term_start DESC, name`),
    db.prepare('SELECT subject_id, account_id FROM subject_teachers'),
    db.prepare('SELECT id, name, is_admin AS isAdmin, is_teacher AS isTeacher, college_id AS collegeId FROM accounts WHERE is_teacher = 1 OR is_admin = 1 ORDER BY name'),
    db.prepare("SELECT (SELECT COUNT(DISTINCT college_id) FROM subject_enrollments) AS listed, (SELECT COUNT(*) FROM accounts WHERE college_id IS NOT NULL) AS signedUp"),
  ]);
  return {
    subjects: subjects!.results.map((s: any) => ({
      ...s,
      teacherIds: links!.results.filter((l: any) => l.subject_id === s.id).map((l: any) => l.account_id),
    })),
    staff: staff!.results.map((a: any) => ({ ...a, isAdmin: !!a.isAdmin, isTeacher: !!a.isTeacher })),
    counts: counts!.results[0],
  };
}

export async function setSubjectTeachers(db: D1Database, subjectId: number, accountIds: number[]) {
  await db.batch([
    db.prepare('DELETE FROM subject_teachers WHERE subject_id = ?').bind(subjectId),
    db
      .prepare('INSERT INTO subject_teachers (subject_id, account_id) SELECT ?1, id FROM accounts WHERE is_teacher = 1 AND id IN (SELECT value FROM json_each(?2))')
      .bind(subjectId, JSON.stringify(accountIds)),
  ]);
}

/** Removes every way of signing in to an account. */
export const signInRemovals = (db: D1Database, accountId: number) => [
  db.prepare('DELETE FROM passkeys WHERE account_id = ?').bind(accountId),
  db.prepare('DELETE FROM auth_tokens WHERE account_id = ?').bind(accountId),
  db.prepare('UPDATE accounts SET password_salt = NULL, password_hash = NULL WHERE id = ?').bind(accountId),
];

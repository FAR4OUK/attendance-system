import type { ListedStudent } from '../shared/classList';

export const enrollmentFor = (db: D1Database, subjectId: number, collegeId: string) =>
  db.prepare('SELECT name, section FROM subject_enrollments WHERE subject_id = ? AND college_id = ?')
    .bind(subjectId, collegeId).first<{ name: string; section: number | null }>();

export async function saveEnrollments(db: D1Database, subjectId: number, students: ListedStudent[]) {
  const rows = JSON.stringify(students);
  await db.batch([
    db.prepare(
      `INSERT INTO subject_enrollments (subject_id, college_id, name, section)
       SELECT ?1, value->>'collegeId', value->>'name', value->>'section' FROM json_each(?2) WHERE true
       ON CONFLICT (subject_id, college_id) DO UPDATE SET name = excluded.name,
         section = COALESCE(excluded.section, subject_enrollments.section)`,
    ).bind(subjectId, rows),
    db.prepare(
      `INSERT INTO students (college_id, name)
       SELECT value->>'collegeId', value->>'name' FROM json_each(?) WHERE true
       ON CONFLICT (college_id) DO NOTHING`,
    ).bind(rows),
  ]);
}

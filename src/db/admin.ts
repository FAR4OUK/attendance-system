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

import { saveEnrollments } from '../../src/db/enrollment';
import type { ListedStudent } from '../../src/shared/classList';
import { testEnv } from './client';
import { firstAdmin, register, type Person } from './people';

export const tokenIn = (link: string) => new URLSearchParams(link.split('#')[1]).get('invite')!;

export async function teacherFor(admin: Person, name: string): Promise<{ person: Person; id: number }> {
  const link = (await admin.client.post('/api/admin/invites', { name, isAdmin: false })).data.link;
  const person = await register({ invite: tokenIn(link) });
  const id = (await person.client.get('/api/auth/me')).data.account.id;
  return { person, id };
}

/** An admin, one subject, its teacher and a class list. */
export async function school(students: ListedStudent[] = []) {
  const admin = await firstAdmin();
  const teacher = await teacherFor(admin, 'Dr Mona');
  const subjectId: number = (await admin.client.post('/api/admin/subjects', { name: 'Math', termStart: '2020-01-04' })).data.id;
  await saveEnrollments(testEnv.DB, subjectId, students);
  await admin.client.put(`/api/admin/subjects/${subjectId}/teachers`, { teacherIds: [teacher.id] });
  const open = async (section: number): Promise<number> => (await teacher.person.client.post('/api/sessions', { subjectId, section })).data.id;
  return { admin, teacher: teacher.person, teacherId: teacher.id, subjectId, open };
}

export const present = (sessionId: number, collegeId: string, flags = '') =>
  testEnv.DB.prepare("INSERT INTO attendance (session_id, college_id, source, at, flags) VALUES (?, ?, 'scan', ?, ?)")
    .bind(sessionId, collegeId, Date.now(), flags)
    .run();

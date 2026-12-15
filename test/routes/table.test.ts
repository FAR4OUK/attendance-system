import { beforeAll, describe, expect, it } from 'vitest';
import { buildTable } from '../../src/shared/table';
import { Client, testEnv } from '../helpers/client';
import { register, student } from '../helpers/people';
import { present, school, teacherFor, tokenIn } from '../helpers/school';

const WEEK = 7 * 86_400_000;
let s: Awaited<ReturnType<typeof school>>;

/** A session held this many weeks ago. */
async function past(weeksAgo: number, section: number) {
  const id = await s.open(section);
  await testEnv.DB.prepare('UPDATE sessions SET started_at = ?, ended_at = ? WHERE id = ?')
    .bind(Date.now() - weeksAgo * WEEK, Date.now() - weeksAgo * WEEK + 1, id)
    .run();
  return id;
}

// Built from the records exactly as the table page builds it.
const table = async () => buildTable((await s.teacher.client.get(`/api/table/${s.subjectId}`)).data);
const row = async (collegeId: string) => (await table()).students.find((x) => x.collegeId === collegeId)!;

beforeAll(async () => {
  s = await school([
    { collegeId: '1', name: 'Ali', section: 1 },
    { collegeId: '2', name: 'Mona', section: 1 },
    { collegeId: '3', name: 'Sara', section: 2 },
    { collegeId: '4', name: 'Unseen', section: null },
  ]);
  const ids = [await past(5, 1), await past(4, 1), await past(3, 1), await past(1, 2)];
  await present(ids[0]!, '2');
  await present(ids[3]!, '1');
  await present(ids[0]!, '777');
});

describe('subject table', () => {
  it('shows one column per week with a session, absences and notices', async () => {
    const t = await table();
    expect(t.weeks).toHaveLength(4);
    const ali = await row('1');
    expect(ali.cells.map((c: any) => c.value)).toEqual(['absent', 'absent', 'absent', 'present']);
    expect([ali.absences, ali.notice]).toEqual([3, 'first']);
    expect(ali.cells[3].entries[0]).toMatchObject({ section: 2, guest: true, teacher: 'Dr Mona' });
    expect((await row('3')).cells.map((c: any) => c.value)).toEqual(['blank', 'blank', 'blank', 'absent']);
    expect((await row('4')).absences).toBe(4);
  });

  it('lists unknown IDs only under other students', async () => {
    const t = await table();
    expect(t.students.map((x: any) => x.collegeId)).not.toContain('777');
    expect(t.others.map((x: any) => x.collegeId)).toEqual(['777']);
  });

  it('lets the subject teacher excuse a week and exempt a student', async () => {
    const week = (await table()).weeks[0].key;
    await s.teacher.client.put(`/api/table/${s.subjectId}/override`, { collegeId: '1', week, value: 'excused' });
    let ali = await row('1');
    expect([ali.cells[0].value, ali.absences, ali.notice]).toEqual(['excused', 2, 'none']);
    expect(ali.cells[0].mark).toMatchObject({ value: 'excused', by: 'Dr Mona' });
    await s.teacher.client.put(`/api/table/${s.subjectId}/exempt`, { collegeId: '1' });
    expect((await row('1')).notice).toBe('exempt');
    await s.teacher.client.del(`/api/table/${s.subjectId}/override`, { collegeId: '1', week });
    await s.teacher.client.del(`/api/table/${s.subjectId}/exempt`, { collegeId: '1' });
    ali = await row('1');
    expect([ali.absences, ali.notice]).toEqual([3, 'first']);
  });

  it('refuses changes from other teachers and from the admin', async () => {
    const other = await teacherFor(s.admin, 'Dr Other');
    const week = (await table()).weeks[0].key;
    for (const who of [other.person.client, s.admin.client]) {
      expect((await who.get(`/api/table/${s.subjectId}`)).status).toBe(200);
      expect((await who.put(`/api/table/${s.subjectId}/override`, { collegeId: '1', week, value: 'present' })).status).toBe(403);
      expect((await who.put(`/api/table/${s.subjectId}/exempt`, { collegeId: '1' })).status).toBe(403);
      expect((await who.post(`/api/table/${s.subjectId}/link`, { fromId: '777', toId: '2' })).status).toBe(403);
    }
  });

  it('lets a teacher add a student by hand only during the week of the session', async () => {
    const now = await s.open(1);
    const missing = (await s.teacher.client.get(`/api/sessions/${now}/missing`)).data.students;
    expect(missing.map((x: any) => x.collegeId)).toContain('1');
    expect((await s.teacher.client.post(`/api/sessions/${now}/manual`, { collegeId: '1' })).status).toBe(200);
    const live = (await s.teacher.client.get(`/api/sessions/${now}/live`)).data;
    expect(live.people[0]).toMatchObject({ collegeId: '1', source: 'teacher' });
    const old = await past(2, 1);
    expect((await s.teacher.client.post(`/api/sessions/${old}/manual`, { collegeId: '1' })).status).toBe(409);
    expect((await s.teacher.client.post(`/api/sessions/${now}/manual`, { collegeId: '99999' })).status).toBe(404);
  });

  it('links attendance to the listed student without changing the sign-in', async () => {
    const p = await register({ collegeId: '778', section: 1, name: 'Mona typo' });
    await present(await past(2, 1), '778');
    expect((await s.teacher.client.post(`/api/table/${s.subjectId}/link`, { fromId: '778', toId: '2' })).status).toBe(200);
    expect((await p.client.get('/api/auth/me')).data.account).toMatchObject({ collegeId: '778', name: 'Mona typo' });
    expect((await table()).others.map((x: any) => x.collegeId)).toEqual(['777']);
    expect((await row('2')).cells.filter((c: any) => c.value === 'present')).toHaveLength(2);
  });

  it('protects staff accounts on both sides of a student link', async () => {
    const sessionId = await past(2, 1);
    await present(sessionId, '779');
    const invite = await s.admin.client.post('/api/admin/invites', { name: 'Student admin', isAdmin: true });
    const admin = await register({ invite: tokenIn(invite.data.link) });
    const adminId = (await admin.client.get('/api/auth/me')).data.account.id;
    for (const { staffId, fromId, toId } of [
      { staffId: '779', fromId: '779', toId: '2' },
      { staffId: '4', fromId: '779', toId: '4' },
    ]) {
      await testEnv.DB.prepare('UPDATE accounts SET college_id = ? WHERE id = ?').bind(staffId, adminId).run();
      const result = await s.teacher.client.post(`/api/table/${s.subjectId}/link`, { fromId, toId });
      expect(result.status).toBe(409);
      expect(result.data.error).toContain('teacher or admin');
      expect((await admin.client.get('/api/auth/me')).data.account).toMatchObject({ collegeId: staffId, isAdmin: true });
      expect(await testEnv.DB.prepare('SELECT college_id FROM attendance WHERE session_id = ?').bind(sessionId).first('college_id')).toBe('779');
    }
  });

  it('exports the table and shows history for the selected subject', async () => {
    const file = await s.teacher.client.get(`/api/table/${s.subjectId}/export`);
    expect(file.text).toContain('Ali');
    expect(file.text).toContain('present');
    const history = (await s.teacher.client.get(`/api/students/1/history?subjectId=${s.subjectId}`)).data;
    expect(history.student.name).toBe('Ali');
    expect(history.records.some((r: any) => r.subject === 'Math' && r.teacher === 'Dr Mona')).toBe(true);
  });

  it('shows a student only their own attendance', async () => {
    const p = await student('3', 2);
    const mine = (await p.client.get('/api/me')).data;
    expect(mine.subjects[0].name).toBe('Math');
    expect(JSON.stringify(mine)).not.toContain('Ali');
    expect((await p.client.get(`/api/table/${s.subjectId}`)).status).toBe(403);
    expect((await p.client.get('/api/students/1/history')).status).toBe(403);
    expect((await new Client().get('/api/me')).status).toBe(401);
  });
});

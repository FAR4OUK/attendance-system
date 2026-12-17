import { beforeAll, describe, expect, it } from 'vitest';
import { saveStudents } from '../../src/db/admin';
import { Client, testEnv } from '../helpers/client';
import { firstAdmin, register, student, type Person } from '../helpers/people';

let admin: Person;
let teacher: Person;
let subjectId: number;

const count = (sql: string, ...args: unknown[]) => testEnv.DB.prepare(sql).bind(...args).first<number>('n');
const logged = (action: string) => count('SELECT COUNT(*) AS n FROM change_log WHERE action = ?', action);
const tokenIn = (link: string) => new URLSearchParams(link.split('#')[1]).get('invite')!;

beforeAll(async () => {
  await saveStudents(testEnv.DB, [{ collegeId: '501', name: 'Listed', section: null }]);
  admin = await firstAdmin();
  const invite = await admin.client.post('/api/admin/invites', { name: 'Dr Mona', isAdmin: false });
  teacher = await register({ invite: tokenIn(invite.data.link) });
});

describe('admin setup', () => {
  it('lets an invitation be used only once', async () => {
    const link = (await admin.client.post('/api/admin/invites', { name: 'Once', isAdmin: false })).data.link;
    await register({ invite: tokenIn(link) });
    expect((await new Client().post('/api/auth/register/options', { invite: tokenIn(link) })).status).toBe(403);
    expect((await teacher.client.get('/api/auth/me')).data.account).toMatchObject({ name: 'Dr Mona', isTeacher: true, isAdmin: false });
  });

  it('creates subjects and assigns only teachers to them', async () => {
    const made = await admin.client.post('/api/admin/subjects', { name: 'Math', termStart: '2026-09-26' });
    subjectId = made.data.id;
    expect(made.status).toBe(200);
    const me = (await teacher.client.get('/api/auth/me')).data.account;
    const s = await student('900');
    const sid = (await s.client.get('/api/auth/me')).data.account.id;
    await admin.client.put(`/api/admin/subjects/${made.data.id}/teachers`, { teacherIds: [me.id, sid] });
    const overview = (await admin.client.get('/api/admin/overview')).data;
    expect(overview.subjects.find((x: any) => x.id === made.data.id).teacherIds).toEqual([me.id]);
    expect((await admin.client.post('/api/admin/subjects', { name: 'Bad', termStart: 'soon' })).status).toBe(400);
  });

  it('resets a student: attendance stays and the ID is free again', async () => {
    await student('501', 1);
    await testEnv.DB.prepare("INSERT INTO attendance (session_id, college_id, source, at) VALUES (1, '501', 'scan', 1)").run();
    const before = await logged('reset');
    expect((await teacher.client.post('/api/admin/reset', { collegeId: '501' })).status).toBe(200);
    expect(await count("SELECT COUNT(*) AS n FROM attendance WHERE college_id = '501'")).toBe(1);
    expect((await new Client().post('/api/auth/lookup', { collegeId: '501' })).data.taken).toBe(false);
    expect(await logged('reset')).toBe(before! + 1);
  });

  it('gives a reset teacher a new link to the same account, but only the admin may do it', async () => {
    const me = (await teacher.client.get('/api/auth/me')).data.account;
    expect((await teacher.client.post('/api/admin/reset', { accountId: me.id })).status).toBe(403);
    const reset = await admin.client.post('/api/admin/reset', { accountId: me.id });
    expect((await teacher.client.get('/api/auth/me')).data.account).toBeNull();
    teacher = await register({ invite: tokenIn(reset.data.link) });
    expect((await teacher.client.get('/api/auth/me')).data.account.id).toBe(me.id);
  });

  it('keeps students from resetting anyone', async () => {
    const s = await student('901');
    expect((await s.client.post('/api/admin/reset', { collegeId: '900' })).status).toBe(403);
  });

  it('saves settings and section corrections, and logs them', async () => {
    const settings = { timezone: 'Africa/Cairo', weekStart: 6, lat: 30.01, lon: 31.2, radiusM: 300 };
    expect((await admin.client.put('/api/admin/settings', settings)).status).toBe(200);
    expect((await admin.client.get('/api/admin/overview')).data.settings).toEqual(settings);
    expect((await admin.client.put('/api/admin/settings', { ...settings, timezone: 'Mars/Base' })).status).toBe(400);
    await student('902', 1);
    expect((await admin.client.post('/api/admin/class-list/commit', { subjectId, text: '902,S,1' })).status).toBe(200);
    expect((await teacher.client.put('/api/students/902/section', { subjectId, section: 4 })).status).toBe(200);
    expect(await count("SELECT section AS n FROM subject_enrollments WHERE subject_id = ? AND college_id = '902'", subjectId)).toBe(4);
    expect(await count("SELECT section AS n FROM accounts WHERE college_id = '902'")).toBe(1);
    expect(await logged('settings')).toBe(1);
    expect(await logged('section')).toBe(1);
    const changes = (await teacher.client.get('/api/changes')).data.changes;
    expect(changes[0]).toMatchObject({ by: 'Dr Mona', action: 'section' });
  });
});

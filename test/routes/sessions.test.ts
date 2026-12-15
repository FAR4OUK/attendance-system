import { beforeAll, describe, expect, it } from 'vitest';
import { isOpen } from '../../src/db/sessions';
import { readQrToken } from '../../src/shared/qrToken';
import { Client, testEnv } from '../helpers/client';
import { present, school, teacherFor } from '../helpers/school';

let s: Awaited<ReturnType<typeof school>>;

beforeAll(async () => {
  s = await school([1, 2, 3, 4, 5].map((n) => ({ collegeId: `10${n}`, name: `Student ${n}`, section: n === 5 ? 2 : 1 })));
});

it('closes a session by itself after 30 minutes', () => {
  expect(isOpen({ started_at: 0, ended_at: null }, 29 * 60_000)).toBe(true);
  expect(isOpen({ started_at: 0, ended_at: null }, 30 * 60_000)).toBe(false);
  expect(isOpen({ started_at: 0, ended_at: 1 }, 2)).toBe(false);
});

describe('sessions', () => {
  it('shows a valid code and the people present, marking guests', async () => {
    const id = await s.open(1);
    await present(id, '101');
    await present(id, '105');
    const live = (await s.teacher.client.get(`/api/sessions/${id}/live`)).data;
    expect(await readQrToken(live.qr, Date.now(), testEnv.SECRET)).toBe(id);
    expect(live.count).toBe(2);
    expect(live.people.map((p: any) => [p.name, p.guest])).toEqual([['Student 1', false], ['Student 5', true]]);
    await s.teacher.client.del(`/api/sessions/${id}/attendance/101`);
    expect((await s.teacher.client.get(`/api/sessions/${id}/live`)).data.count).toBe(1);
    await s.teacher.client.post(`/api/sessions/${id}/end`);
    const after = (await s.teacher.client.get(`/api/sessions/${id}/live`)).data;
    expect([after.open, after.qr]).toEqual([false, null]);
  });

  it('is closed to a teacher of another subject', async () => {
    const other = await teacherFor(s.admin, 'Dr Other');
    const id = await s.open(1);
    expect((await other.person.client.get(`/api/sessions/${id}/live`)).status).toBe(403);
    expect((await other.person.client.post('/api/sessions', { subjectId: s.subjectId, section: 1 })).status).toBe(403);
    expect((await s.admin.client.post('/api/sessions', { subjectId: s.subjectId, section: 1 })).status).toBe(403);
  });

  it('can delete a mistaken session, even one found after its week', async () => {
    const mistake = await s.open(3);
    await present(mistake, '101');
    expect((await s.teacher.client.del(`/api/sessions/${mistake}`)).status).toBe(200);
    expect(await testEnv.DB.prepare('SELECT COUNT(*) AS n FROM attendance WHERE session_id = ?').bind(mistake).first('n')).toBe(0);
    const old = await s.open(3);
    await testEnv.DB.prepare('UPDATE sessions SET started_at = ? WHERE id = ?').bind(Date.now() - 8 * 86_400_000, old).run();
    expect((await s.teacher.client.del(`/api/sessions/${old}`)).status).toBe(200);
    const log = (await s.teacher.client.get('/api/changes')).text;
    expect(log).toContain('delete session');
  });

  it('picks at most three different present students for the name check', async () => {
    const id = await s.open(1);
    for (const n of [1, 2, 3, 4, 5]) await present(id, `10${n}`);
    const { names } = (await s.teacher.client.post(`/api/sessions/${id}/name-check`)).data;
    expect(names).toHaveLength(3);
    expect(new Set(names.map((p: any) => p.collegeId)).size).toBe(3);
  });

  it('pairs the lab computer with a code, without signing anyone in there', async () => {
    const id = await s.open(2);
    await present(id, '105');
    await present(id, '99999');
    const screen = new Client();
    const { code, display } = (await screen.post('/api/screens')).data;
    expect(code).toMatch(/^\d{6}$/);
    const lab = new Client({ 'x-display': display });
    expect((await lab.get('/api/screens/state')).data).toEqual({ waiting: true });
    expect((await s.teacher.client.post(`/api/sessions/${id}/screens`, { code })).status).toBe(200);
    const state = (await lab.get('/api/screens/state')).data;
    expect(state).toMatchObject({ open: true, subject: 'Math', section: 2, count: 2 });
    expect(state.people).toEqual([{ name: 'Student 5' }, { name: 'Unknown student' }]);
    const { names } = (await s.teacher.client.post(`/api/sessions/${id}/name-check`)).data;
    expect(names.map((p: any) => p.collegeId).sort()).toEqual(['105', '99999']);
    const picked = (await lab.get('/api/screens/state')).data.nameCheck;
    expect(picked).toHaveLength(2);
    expect(picked).toEqual(expect.arrayContaining([{ name: 'Student 5' }, { name: 'Unknown student' }]));
    expect(await readQrToken(state.qr, Date.now(), testEnv.SECRET)).toBe(id);
    expect((await s.teacher.client.post(`/api/sessions/${id}/screens`, { code })).status).toBe(404);
  });

  it('frees the lab screen for the next teacher soon after a session closes', async () => {
    const id = await s.open(2);
    const screen = new Client();
    const { code, display } = (await screen.post('/api/screens')).data;
    await s.teacher.client.post(`/api/sessions/${id}/screens`, { code });
    const lab = new Client({ 'x-display': display });
    await s.teacher.client.post(`/api/sessions/${id}/end`);
    expect((await lab.get('/api/screens/state')).data).toMatchObject({ open: false });
    await testEnv.DB.prepare('UPDATE sessions SET ended_at = ? WHERE id = ?').bind(Date.now() - 2 * 60_000, id).run();
    expect((await lab.get('/api/screens/state')).data).toEqual({ waiting: true });
  });
});

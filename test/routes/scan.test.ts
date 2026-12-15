import { beforeAll, describe, expect, it } from 'vitest';
import { saveEnrollments } from '../../src/db/enrollment';
import { recordScan } from '../../src/db/scan';
import { OPEN_FOR_MS } from '../../src/db/sessions';
import { makeQrToken } from '../../src/shared/qrToken';
import { Client, testEnv } from '../helpers/client';
import { register, student, type Person } from '../helpers/people';
import { school } from '../helpers/school';

const LAB = { lat: 30, lon: 31 };
const HERE = { lat: 30.0005, lon: 31, accuracy: 30 };
let s: Awaited<ReturnType<typeof school>>;
let next = 2000;

beforeAll(async () => {
  s = await school();
  await s.admin.client.put('/api/admin/settings', { timezone: 'Africa/Cairo', weekStart: 6, ...LAB, radiusM: 250 });
});

const enroll = (collegeId: string, section: number) => saveEnrollments(testEnv.DB, s.subjectId, [{ collegeId, section, name: 'S' }]);
const newStudent = async (section = 1, client?: Client) => {
  const collegeId = String(next++);
  await enroll(collegeId, section);
  return register({ collegeId, section: 1, name: 'S' }, client);
};

async function startScan(p: Person, sessionId: number) {
  const token = await makeQrToken(sessionId, Date.now(), testEnv.SECRET);
  return p.client.post('/api/scan/start', { token });
}

async function proofFor(p: Person) {
  const start = (await p.client.post('/api/auth/presence/options')).data;
  return { assertion: await p.auth.get(start.options), challengeToken: start.challengeToken };
}

async function scan(p: Person, sessionId: number, over: Record<string, unknown> = {}) {
  const { pass } = (await startScan(p, sessionId)).data;
  return p.client.post('/api/scan/finish', { pass, ...HERE, proof: await proofFor(p), ...over });
}

const rows = (sessionId: number) =>
  testEnv.DB.prepare('SELECT college_id, flags, distance_m, accuracy_m FROM attendance WHERE session_id = ?').bind(sessionId).all<any>().then((r) => r.results);

describe('scanning', () => {
  it('records a good scan once, storing distance but no coordinates', async () => {
    const p = await newStudent();
    const id = await s.open(1);
    expect((await scan(p, id)).data).toMatchObject({ ok: true, guest: false });
    expect((await scan(p, id)).data.ok).toBe(true);
    const saved = await rows(id);
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ flags: '', distance_m: 56, accuracy_m: 30 });
  });

  it('records one row when the same scan is sent twice at once', async () => {
    const p = await newStudent();
    const id = await s.open(1);
    const { pass } = (await startScan(p, id)).data;
    const [a, b] = [await proofFor(p), await proofFor(p)];
    const results = await Promise.all([a, b].map((proof) => p.client.post('/api/scan/finish', { pass, ...HERE, proof })));
    expect(results.map((r) => r.status)).toEqual([200, 200]);
    expect(await rows(id)).toHaveLength(1);
  });

  it('refuses a second account on the same phone', async () => {
    const first = await newStudent();
    const second = await newStudent();
    second.client.cookies.set('did', first.client.cookies.get('did')!);
    const id = await s.open(1);
    await scan(first, id);
    const res = await scan(second, id);
    expect(res.status).toBe(409);
    expect(await rows(id)).toHaveLength(1);
  });

  it('refuses a scan from far away, with no proof, or after the session ends', async () => {
    const p = await newStudent();
    const id = await s.open(1);
    expect((await scan(p, id, { lat: 30.1 })).status).toBe(403);
    expect((await scan(p, id, { proof: {} })).status).toBe(401);
    const { pass } = (await startScan(p, id)).data;
    const proof = await proofFor(p);
    await s.teacher.client.post(`/api/sessions/${id}/end`);
    const late = await p.client.post('/api/scan/finish', { pass, ...HERE, proof });
    expect([late.status, late.data.error]).toEqual([410, 'This session has ended']);
    expect(await rows(id)).toHaveLength(0);
  });

  it.each(['ended', 'expired', 'deleted'])('does not write either scan row when the session has %s', async (state) => {
    await enroll('3000', 1);
    const id = await s.open(1);
    if (state === 'ended') {
      expect((await s.teacher.client.post(`/api/sessions/${id}/end`)).status).toBe(200);
    } else if (state === 'expired') {
      await testEnv.DB.prepare('UPDATE sessions SET started_at = ? WHERE id = ?').bind(Date.now() - OPEN_FOR_MS, id).run();
    } else {
      expect((await s.teacher.client.del(`/api/sessions/${id}`)).status).toBe(200);
    }

    expect(await recordScan(testEnv.DB, {
      sessionId: id, collegeId: '3000', deviceId: 'device', distanceM: 0, accuracyM: 30, ipHash: null, uaFamily: '', flags: [],
    })).toBe('closed');
    expect(await rows(id)).toHaveLength(0);
    expect(await testEnv.DB.prepare('SELECT 1 FROM session_devices WHERE session_id = ?').bind(id).first()).toBeNull();
  });

  it('refuses an old code and a pass used from another phone', async () => {
    const p = await newStudent();
    const other = await newStudent();
    const id = await s.open(1);
    const stale = await makeQrToken(id, Date.now() - 30_000, testEnv.SECRET);
    expect((await p.client.post('/api/scan/start', { token: stale })).status).toBe(410);
    const { pass } = (await startScan(p, id)).data;
    const stolen = await other.client.post('/api/scan/finish', { pass, ...HERE, proof: await proofFor(other) });
    expect(stolen.status).toBe(410);
    const expired = pass.replace(/\.(\d+)\./, '.1.');
    expect((await p.client.post('/api/scan/finish', { pass: expired, ...HERE, proof: await proofFor(p) })).status).toBe(410);
  });

  it('marks a guest from another section', async () => {
    const p = await newStudent(8);
    expect((await scan(p, await s.open(1))).data.guest).toBe(true);
  });

  it('refuses students enrolled only in another subject', async () => {
    const other = (await s.admin.client.post('/api/admin/subjects', { name: 'Physics', termStart: '2020-01-04' })).data.id;
    await saveEnrollments(testEnv.DB, other, [{ collegeId: '7000', name: 'Other enrollee', section: 1 }]);
    const p = await student('7000');
    const sessionId = await s.open(1);
    expect((await scan(p, sessionId)).status).toBe(403);
    expect(await rows(sessionId)).toHaveLength(0);
    expect(await testEnv.DB.prepare('SELECT 1 FROM session_devices WHERE session_id = ?').bind(sessionId).first()).toBeNull();
  });

  it('flags two accounts that look like one phone, and a vague location', async () => {
    const net = { 'cf-connecting-ip': '203.0.113.9' };
    const a = await newStudent(1, new Client(net));
    const b = await newStudent(1, new Client(net));
    const c = await newStudent();
    const id = await s.open(1);
    await scan(a, id);
    await scan(b, id);
    await scan(c, id, { accuracy: 900 });
    expect((await rows(id)).map((r) => r.flags)).toEqual(['one_phone', 'one_phone', 'vague_location']);
  });

  it('accepts a password account and flags it', async () => {
    await enroll('2999', 1);
    const client = new Client();
    const key = 'k'.repeat(43);
    await client.post('/api/auth/password/register', { collegeId: '2999', section: 1, name: 'Old', salt: 'abc', key });
    const id = await s.open(1);
    const p = { client } as Person;
    const { pass } = (await startScan(p, id)).data;
    expect((await client.post('/api/scan/finish', { pass, ...HERE, proof: { passwordKey: 'x'.repeat(43) } })).status).toBe(401);
    expect((await client.post('/api/scan/finish', { pass, ...HERE, proof: { passwordKey: key } })).status).toBe(200);
    expect((await rows(id))[0].flags).toBe('password');
  });

  it('is for students only', async () => {
    const id = await s.open(1);
    const token = await makeQrToken(id, Date.now(), testEnv.SECRET);
    const { pass } = (await s.teacher.client.post('/api/scan/start', { token })).data;
    expect((await s.teacher.client.post('/api/scan/finish', { pass, ...HERE, proof: {} })).status).toBe(403);
  });
});

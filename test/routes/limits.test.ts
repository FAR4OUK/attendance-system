import { beforeAll, expect, it, vi } from 'vitest';
import { saveEnrollments } from '../../src/db/enrollment';
import app from '../../src/index';
import { testEnv } from '../helpers/client';
import { student } from '../helpers/people';
import { present, school } from '../helpers/school';

// Cloudflare's free plan stops a request after 50 database queries.
let s: Awaited<ReturnType<typeof school>>;

beforeAll(async () => {
  s = await school([{ collegeId: '1', name: 'Ali', section: 1 }]);
  for (let i = 0; i < 14; i++) await s.admin.client.post('/api/admin/subjects', { name: `Subject ${i}`, termStart: '2020-01-04' });
  await present(await s.open(1), '1');
});

async function queriesFor(path: string, cookies: Map<string, string>) {
  let count = 0;
  const DB = new Proxy(testEnv.DB, {
    get(db, key) {
      if (key === 'prepare') return (sql: string) => (count++, db.prepare(sql));
      const value = Reflect.get(db, key);
      return typeof value === 'function' ? value.bind(db) : value;
    },
  });
  const cookie = [...cookies].map(([k, v]) => `${k}=${v}`).join('; ');
  const res = await app.request(`http://localhost${path}`, { headers: { cookie } }, { ...testEnv, DB });
  expect(res.status).toBe(200);
  return count;
}

it('keeps the student page within the limit however many subjects there are', async () => {
  const p = await student('1');
  expect(await queriesFor('/api/me', p.client.cookies)).toBeLessThan(30);
});

it('keeps a student history within the limit', async () => {
  expect(await queriesFor(`/api/students/1/history?subjectId=${s.subjectId}`, s.teacher.client.cookies)).toBeLessThan(30);
});

// The free plan also allows only 10 ms of processing per request.
it('works out each session\'s week once, not once for every student', async () => {
  await saveEnrollments(testEnv.DB, s.subjectId, Array.from({ length: 60 }, (_, i) => ({ collegeId: String(5000 + i), name: `S${i}`, section: 1 })));
  const session = await s.open(1);
  for (let i = 0; i < 60; i++) await present(session, String(5000 + i));
  const formatters = vi.spyOn(Intl, 'DateTimeFormat');
  const conversions = vi.spyOn(Date.prototype, 'toISOString');
  await queriesFor(`/api/table/${s.subjectId}/export`, s.teacher.client.cookies);
  expect(formatters.mock.calls.length).toBeLessThanOrEqual(1);
  expect(conversions.mock.calls.length).toBeLessThan(30);
  vi.restoreAllMocks();
});

it('leaves the table arithmetic to the browser', async () => {
  const data = (await s.teacher.client.get(`/api/table/${s.subjectId}`)).data;
  expect(data.attendance.length).toBeGreaterThan(0);
  expect(JSON.stringify(data)).not.toContain('"cells"');
});

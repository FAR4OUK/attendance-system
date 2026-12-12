import { beforeAll, expect, it } from 'vitest';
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
  expect(await queriesFor('/api/students/1/history', s.teacher.client.cookies)).toBeLessThan(30);
});

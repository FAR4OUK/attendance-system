import { env } from 'cloudflare:workers';
import { expect, it } from 'vitest';
import { saveStudents } from '../../src/db/admin';
import type { Env } from '../../src/env';

const { DB } = env as unknown as Env;

it('adds and updates students without deleting any or losing a section', async () => {
  await saveStudents(DB, [{ collegeId: '1', name: 'A', section: 2 }, { collegeId: '2', name: 'B', section: null }]);
  await saveStudents(DB, [{ collegeId: '1', name: 'A2', section: null }]);
  const { results } = await DB.prepare('SELECT * FROM students ORDER BY college_id').all();
  expect(results).toEqual([
    { college_id: '1', name: 'A2', section: 2 },
    { college_id: '2', name: 'B', section: null },
  ]);
});

it('saves a whole year group in one go', async () => {
  const many = Array.from({ length: 500 }, (_, i) => ({ collegeId: String(1000 + i), name: `S${i}`, section: null }));
  await saveStudents(DB, many);
  expect(await DB.prepare('SELECT COUNT(*) AS n FROM students WHERE CAST(college_id AS INTEGER) >= 1000').first('n')).toBe(500);
});

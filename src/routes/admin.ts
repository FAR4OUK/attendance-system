import { Hono } from 'hono';
import type { App } from '../env';
import { saveStudents } from '../db/admin';
import { parseClassList } from '../shared/classList';

export const admin = new Hono<App>();

// Closed to everyone until accounts exist.
admin.use('*', async (c) => c.json({ error: 'Sign in first' }, 401));

admin.post('/class-list/preview', async (c) => c.json(parseClassList((await c.req.json<{ text?: string }>()).text ?? '')));

admin.post('/class-list/commit', async (c) => {
  const list = parseClassList((await c.req.json<{ text?: string }>()).text ?? '');
  await saveStudents(c.env.DB, list.students);
  return c.json({ saved: list.students.length, problems: list.problems });
});

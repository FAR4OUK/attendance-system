import { Hono } from 'hono';
import type { App } from '../env';
import { saveStudents } from '../db/admin';
import { parseClassList } from '../shared/classList';
import { requireAccount } from '../auth';

export const admin = new Hono<App>();

// Every route here is for admins.
admin.use('*', async (c, next) => {
  await requireAccount(c, 'admin');
  await next();
});

admin.post('/class-list/preview', async (c) => c.json(parseClassList((await c.req.json<{ text?: string }>()).text ?? '')));

admin.post('/class-list/commit', async (c) => {
  const list = parseClassList((await c.req.json<{ text?: string }>()).text ?? '');
  await saveStudents(c.env.DB, list.students);
  return c.json({ saved: list.students.length, problems: list.problems });
});

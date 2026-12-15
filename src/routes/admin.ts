import { Hono } from 'hono';
import { fail, requireAccount, type Ctx } from '../auth';
import { overview, setSubjectTeachers, signInRemovals } from '../db/admin';
import { saveEnrollments } from '../db/enrollment';
import { getSettings, saveSettings, type Settings } from '../db/settings';
import { logChange, recentChanges } from '../db/log';
import { putToken } from '../db/tokens';
import type { App } from '../env';
import { parseClassList } from '../shared/classList';
import { normaliseId } from '../shared/ids';
import { requireTeacherOf } from './sessions';

const INVITE_MS = 7 * 24 * 60 * 60 * 1000;

export const admin = new Hono<App>();
export const staff = new Hono<App>();

// Everything here is for admins, except resetting an account, which teachers may also do.
admin.use('*', async (c, next) => {
  await requireAccount(c, c.req.path.endsWith('/reset') ? 'staff' : 'admin');
  await next();
});

const log = async (c: Ctx, action: string, detail: string) => logChange(c.env.DB, (await requireAccount(c)).id, action, detail);

const text = (value: unknown, max = 120) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

async function inviteLink(c: Ctx, data: { name: string; isAdmin: boolean; accountId?: number }) {
  const token = await putToken(c.env.DB, 'invite', INVITE_MS, { accountId: data.accountId, data });
  return `${c.env.ORIGIN}/signup#invite=${token}`;
}

admin.get('/overview', async (c) => c.json({ ...(await overview(c.env.DB)), settings: await getSettings(c.env.DB) }));

async function classList(c: Ctx) {
  const { subjectId, text } = await c.req.json<{ subjectId?: number; text?: string }>();
  if (!subjectId || !Number.isSafeInteger(subjectId) || subjectId < 1) throw fail(400, 'Choose a subject');
  const subject = await c.env.DB.prepare('SELECT name FROM subjects WHERE id = ?').bind(subjectId).first<{ name: string }>();
  if (!subject) throw fail(404, 'No such subject');
  return { subjectId, subject, list: parseClassList(typeof text === 'string' ? text : '') };
}

admin.post('/class-list/preview', async (c) => c.json((await classList(c)).list));

admin.post('/class-list/commit', async (c) => {
  const { subjectId, subject, list } = await classList(c);
  await saveEnrollments(c.env.DB, subjectId, list.students);
  await log(c, 'class list', `${subject.name}, saved ${list.students.length} students`);
  return c.json({ saved: list.students.length, problems: list.problems });
});

async function subjectBody(c: Ctx) {
  const body = await c.req.json<{ name?: string; termStart?: string }>();
  const name = text(body.name, 60);
  const termStart = text(body.termStart, 10);
  if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(termStart) || Number.isNaN(Date.parse(termStart))) {
    throw fail(400, 'Enter a subject name and the date the term starts');
  }
  return { name, termStart };
}

admin.post('/subjects', async (c) => {
  const { name, termStart } = await subjectBody(c);
  const made = await c.env.DB.prepare('INSERT INTO subjects (name, term_start) VALUES (?, ?)').bind(name, termStart).run();
  await log(c, 'subject', `added ${name}`);
  return c.json({ id: made.meta.last_row_id });
});

admin.put('/subjects/:id', async (c) => {
  const { name, termStart } = await subjectBody(c);
  await c.env.DB.prepare('UPDATE subjects SET name = ?, term_start = ? WHERE id = ?').bind(name, termStart, Number(c.req.param('id'))).run();
  await log(c, 'subject', `changed ${name}, term starts ${termStart}`);
  return c.json({ ok: true });
});

admin.delete('/subjects/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (await c.env.DB.prepare('SELECT 1 FROM sessions WHERE subject_id = ?').bind(id).first()) {
    throw fail(409, 'This subject already has sessions, so it is kept');
  }
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM subject_teachers WHERE subject_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM subjects WHERE id = ?').bind(id),
  ]);
  await log(c, 'subject', `removed subject ${id}`);
  return c.json({ ok: true });
});

admin.put('/subjects/:id/teachers', async (c) => {
  const { teacherIds } = await c.req.json<{ teacherIds?: number[] }>();
  const id = Number(c.req.param('id'));
  await setSubjectTeachers(c.env.DB, id, (teacherIds ?? []).filter(Number.isInteger));
  await log(c, 'subject teachers', `subject ${id}: ${(teacherIds ?? []).join(', ') || 'none'}`);
  return c.json({ ok: true });
});

admin.post('/invites', async (c) => {
  const body = await c.req.json<{ name?: string; isAdmin?: boolean }>();
  const name = text(body.name);
  if (!name) throw fail(400, 'Enter the teacher name');
  const link = await inviteLink(c, { name, isAdmin: !!body.isAdmin });
  await log(c, 'invite', `invited ${name}${body.isAdmin ? ' as admin' : ''}`);
  return c.json({ link });
});

// A student-admin must never be able to make themselves a teacher.
admin.put('/accounts/:id/teacher', async (c) => {
  const { isTeacher } = await c.req.json<{ isTeacher?: boolean }>();
  const id = Number(c.req.param('id'));
  const changed = await c.env.DB.prepare('UPDATE accounts SET is_teacher = ? WHERE id = ? AND is_admin = 1 AND college_id IS NULL')
    .bind(isTeacher ? 1 : 0, id)
    .run();
  if (!changed.meta.changes) throw fail(403, 'Only an admin who is not a student can also teach');
  await log(c, 'teacher role', `account ${id}: ${isTeacher ? 'on' : 'off'}`);
  return c.json({ ok: true });
});

admin.put('/settings', async (c) => {
  const body = await c.req.json<Settings>();
  const validZone = (() => {
    try {
      new Intl.DateTimeFormat('en', { timeZone: body.timezone });
      return !!body.timezone;
    } catch {
      return false;
    }
  })();
  const inRange = (v: unknown, max: number) => v === null || (typeof v === 'number' && Math.abs(v) <= max);
  if (!validZone || !(Number.isInteger(body.weekStart) && body.weekStart >= 0 && body.weekStart <= 6)) throw fail(400, 'Check the time zone and week start');
  if (!inRange(body.lat, 90) || !inRange(body.lon, 180) || !(body.radiusM >= 20 && body.radiusM <= 5000)) throw fail(400, 'Check the location and radius');
  const settings = { timezone: body.timezone, weekStart: body.weekStart, lat: body.lat, lon: body.lon, radiusM: Math.round(body.radiusM) };
  await saveSettings(c.env.DB, settings);
  await log(c, 'settings', JSON.stringify(settings));
  return c.json({ ok: true });
});

type Target = { id: number; name: string; college_id: string | null; is_admin: number; is_teacher: number };

admin.post('/reset', async (c) => {
  const me = await requireAccount(c);
  const body = await c.req.json<{ collegeId?: string; accountId?: number }>();
  const target = await c.env.DB.prepare('SELECT id, name, college_id, is_admin, is_teacher FROM accounts WHERE id = ?1 OR college_id = ?2')
    .bind(body.accountId ?? null, body.collegeId ? normaliseId(body.collegeId) : null)
    .first<Target>();
  if (!target) throw fail(404, 'No account found for that ID');
  const isStaff = !!(target.is_admin || target.is_teacher);
  if (isStaff && !me.isAdmin) throw fail(403, 'Only an admin can reset a teacher or admin');
  if (target.id === me.id) throw fail(409, 'You cannot reset your own account');

  const removals = signInRemovals(c.env.DB, target.id);
  // Teachers keep their account, so their past sessions keep their name.
  if (!isStaff) removals.push(c.env.DB.prepare('DELETE FROM accounts WHERE id = ?').bind(target.id));
  await c.env.DB.batch(removals);
  await log(c, 'reset', `${target.name}${target.college_id ? ` (${target.college_id})` : ''}`);
  const link = isStaff ? await inviteLink(c, { name: target.name, isAdmin: !!target.is_admin, accountId: target.id }) : null;
  return c.json({ ok: true, link });
});

staff.put('/students/:collegeId/section', async (c) => {
  const me = await requireAccount(c, 'staff');
  const collegeId = normaliseId(c.req.param('collegeId'));
  const { subjectId, section } = await c.req.json<{ subjectId?: number; section?: number }>();
  if (!subjectId || !Number.isSafeInteger(subjectId) || subjectId < 1) throw fail(400, 'Choose a subject');
  if (!collegeId || !(Number.isInteger(section) && section! > 0 && section! <= 99)) throw fail(400, 'Enter a section number');
  if (!me.isAdmin) await requireTeacherOf(c, subjectId);
  const updated = await c.env.DB.prepare('UPDATE subject_enrollments SET section = ? WHERE subject_id = ? AND college_id = ?')
    .bind(section, subjectId, collegeId).run();
  if (!updated.meta.changes) throw fail(404, 'This student is not enrolled in this subject');
  await logChange(c.env.DB, me.id, 'section', `${collegeId} is in section ${section} for subject ${subjectId}`);
  return c.json({ ok: true });
});

staff.get('/changes', async (c) => {
  await requireAccount(c, 'staff');
  return c.json({ changes: await recentChanges(c.env.DB) });
});

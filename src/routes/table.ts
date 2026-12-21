import { Hono } from 'hono';
import { fail, requireAccount, type Ctx } from '../auth';
import { enrollmentFor } from '../db/enrollment';
import { logChange } from '../db/log';
import { allSubjects, linkStudent, subjectTables, tableData } from '../db/table';
import type { App } from '../env';
import { toCsv } from '../shared/csv';
import { normaliseId } from '../shared/ids';
import { buildTable } from '../shared/table';
import { requireTeacherOf } from './sessions';

export const table = new Hono<App>();
export const students = new Hono<App>();

const subjectId = (c: Ctx) => Number(c.req.param('subjectId'));
const id = (value: unknown) => {
  const found = normaliseId(typeof value === 'string' ? value : '');
  if (!found) throw fail(400, 'Enter a student ID');
  return found;
};

async function records(c: Ctx) {
  const data = (await tableData(c.env.DB, subjectId(c)))[0];
  if (!data) throw fail(404, 'No such subject');
  return data;
}

async function requireEnrollment(c: Ctx, collegeId: string) {
  if (!(await enrollmentFor(c.env.DB, subjectId(c), collegeId))) throw fail(404, 'This student is not enrolled in this subject');
}

table.get('/', async (c) => {
  await requireAccount(c, 'staff');
  return c.json({ subjects: await allSubjects(c.env.DB) });
});

// Every teacher may look; only the subject's teachers may change.
table.get('/:subjectId', async (c) => {
  const me = await requireAccount(c, 'staff');
  const canEdit = !!(await c.env.DB.prepare('SELECT 1 FROM subject_teachers WHERE subject_id = ? AND account_id = ?').bind(subjectId(c), me.id).first());
  // The browser works out the table from these records: see shared/table.ts.
  return c.json({ ...(await records(c)), canEdit, isAdmin: me.isAdmin });
});

table.get('/:subjectId/export', async (c) => {
  await requireAccount(c, 'staff');
  const data = buildTable(await records(c));
  const header = ['ID', 'Name', 'Section', ...data.weeks.map((w) => `Week of ${w.key}`), 'Absences', 'Notice'];
  const rows = [...data.students, ...data.others].map((s) => [
    s.collegeId, s.name, String(s.section ?? ''), ...s.cells.map((cell) => (cell.value === 'blank' ? '' : cell.value)), String(s.absences), s.notice === 'none' ? '' : s.notice,
  ]);
  return c.body(toCsv([header, ...rows]), 200, {
    'content-type': 'text/csv; charset=utf-8',
    'content-disposition': `attachment; filename="attendance-${data.subject.id}.csv"`,
  });
});

table.put('/:subjectId/override', async (c) => {
  const me = await requireTeacherOf(c, subjectId(c));
  const body = await c.req.json<{ collegeId?: string; week?: string; value?: string }>();
  const collegeId = id(body.collegeId);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.week ?? '') || (body.value !== 'present' && body.value !== 'excused')) throw fail(400, 'Choose a week and a mark');
  await requireEnrollment(c, collegeId);
  await c.env.DB.prepare('INSERT OR REPLACE INTO overrides (subject_id, college_id, week, value, by_id, at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(subjectId(c), collegeId, body.week, body.value, me.id, Date.now())
    .run();
  await logChange(c.env.DB, me.id, 'mark', `${collegeId}, week of ${body.week}: ${body.value}`);
  return c.json({ ok: true });
});

table.delete('/:subjectId/override', async (c) => {
  const me = await requireTeacherOf(c, subjectId(c));
  const body = await c.req.json<{ collegeId?: string; week?: string }>();
  const collegeId = id(body.collegeId);
  await requireEnrollment(c, collegeId);
  await c.env.DB.prepare('DELETE FROM overrides WHERE subject_id = ? AND college_id = ? AND week = ?').bind(subjectId(c), collegeId, body.week ?? '').run();
  await logChange(c.env.DB, me.id, 'mark removed', `${collegeId}, week of ${body.week}`);
  return c.json({ ok: true });
});

table.put('/:subjectId/exempt', async (c) => {
  const me = await requireTeacherOf(c, subjectId(c));
  const collegeId = id((await c.req.json<{ collegeId?: string }>()).collegeId);
  await requireEnrollment(c, collegeId);
  await c.env.DB.prepare('INSERT OR REPLACE INTO exemptions (subject_id, college_id, by_id, at) VALUES (?, ?, ?, ?)')
    .bind(subjectId(c), collegeId, me.id, Date.now())
    .run();
  await logChange(c.env.DB, me.id, 'exempt', `${collegeId} in subject ${subjectId(c)}`);
  return c.json({ ok: true });
});

table.delete('/:subjectId/exempt', async (c) => {
  const me = await requireTeacherOf(c, subjectId(c));
  const collegeId = id((await c.req.json<{ collegeId?: string }>()).collegeId);
  await requireEnrollment(c, collegeId);
  await c.env.DB.prepare('DELETE FROM exemptions WHERE subject_id = ? AND college_id = ?').bind(subjectId(c), collegeId).run();
  await logChange(c.env.DB, me.id, 'exemption removed', `${collegeId} in subject ${subjectId(c)}`);
  return c.json({ ok: true });
});

table.post('/:subjectId/link', async (c) => {
  const me = await requireTeacherOf(c, subjectId(c));
  const body = await c.req.json<{ fromId?: string; toId?: string }>();
  const fromId = id(body.fromId);
  const toId = id(body.toId);
  const to = await enrollmentFor(c.env.DB, subjectId(c), toId);
  if (!to) throw fail(404, 'This student is not enrolled in this subject');
  const blocked = await linkStudent(c.env.DB, subjectId(c), fromId, toId);
  if (blocked === 'staff') throw fail(409, 'A teacher or admin account cannot be linked to another ID');
  if (blocked) throw fail(409, 'Only an ID outside this subject’s roster can be linked to an enrolled student');
  await logChange(c.env.DB, me.id, 'link', `${fromId} is ${toId} (${to.name})`);
  return c.json({ ok: true });
});

async function summaries(db: D1Database, collegeId: string, subjectId: number | null = null) {
  return (await subjectTables(db, subjectId, collegeId)).flatMap((data) => {
    const row = data.students[0] ?? data.others[0];
    return row ? [{ id: data.subject.id, name: data.subject.name, weeks: data.weeks.map((w) => w.key), row }] : [];
  });
}

students.get('/me', async (c) => {
  const me = await requireAccount(c);
  return c.json({ name: me.name, collegeId: me.collegeId, subjects: me.collegeId ? await summaries(c.env.DB, me.collegeId) : [] });
});

students.get('/students/:collegeId/history', async (c) => {
  const me = await requireAccount(c, 'staff');
  const collegeId = id(c.req.param('collegeId'));
  const selection = c.req.query('subjectId');
  const selected = selection === undefined ? null : Number(selection);
  if (selected !== null && (!Number.isSafeInteger(selected) || selected < 1)) throw fail(400, 'Choose a subject');
  if (!me.isAdmin) {
    if (selected === null) throw fail(400, 'Choose a subject');
    await requireTeacherOf(c, selected);
  }
  const student = await c.env.DB.prepare(
    `WITH historical AS (
       SELECT 1 FROM attendance a JOIN sessions s ON s.id = a.session_id WHERE a.college_id = ?1 AND (?2 IS NULL OR s.subject_id = ?2)
       UNION ALL SELECT 1 FROM overrides WHERE college_id = ?1 AND (?2 IS NULL OR subject_id = ?2)
       UNION ALL SELECT 1 FROM exemptions WHERE college_id = ?1 AND (?2 IS NULL OR subject_id = ?2)
     )
     SELECT ?1 AS collegeId, COALESCE(e.name, s.name, u.name, ?1) AS name, e.section, u.id IS NOT NULL AS signedUp
     FROM (SELECT 1) LEFT JOIN subject_enrollments e ON e.college_id = ?1 AND e.subject_id = ?2
     LEFT JOIN students s ON s.college_id = ?1 LEFT JOIN accounts u ON u.college_id = ?1
     WHERE e.college_id IS NOT NULL OR EXISTS (SELECT 1 FROM historical)
       OR (?2 IS NULL AND (s.college_id IS NOT NULL OR u.id IS NOT NULL))`,
  ).bind(collegeId, selected).first();
  if (!student) throw fail(404, 'No student with that ID in this subject');
  const records = await c.env.DB.prepare(
    `SELECT j.name AS subject, s.section, COALESCE(u.name, '') AS teacher, a.at, a.source, a.flags
     FROM attendance a JOIN sessions s ON s.id = a.session_id JOIN subjects j ON j.id = s.subject_id
     LEFT JOIN accounts u ON u.id = s.teacher_id WHERE a.college_id = ?1 AND (?2 IS NULL OR s.subject_id = ?2)
     ORDER BY a.at DESC LIMIT 500`,
  ).bind(collegeId, selected).all();
  return c.json({ student, records: records.results, subjects: await summaries(c.env.DB, collegeId, selected) });
});

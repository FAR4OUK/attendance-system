import { Hono } from 'hono';
import { fail, requireAccount, type Ctx } from '../auth';
import { logChange } from '../db/log';
import { deleteSession, findSession, isOpen, OPEN_FOR_MS, presentIn, removeAttendance, teachesSubject, type Session } from '../db/sessions';
import { getSettings } from '../db/settings';
import { peekToken, putToken, takeToken } from '../db/tokens';
import type { App } from '../env';
import { randomToken } from '../shared/crypto';
import { normaliseId } from '../shared/ids';
import { makeQrToken } from '../shared/qrToken';
import { weekKey } from '../shared/weeks';

export const sessions = new Hono<App>();
export const screens = new Hono<App>();

const CODE_MS = 10 * 60 * 1000;
const DISPLAY_MS = 2 * 60 * 60 * 1000;
// How long a lab screen still shows a session after it closes.
const CLOSED_SHOWN_MS = 60 * 1000;

export async function requireTeacherOf(c: Ctx, subjectId: number) {
  const me = await requireAccount(c, 'teacher');
  if (!(await teachesSubject(c.env.DB, subjectId, me.id))) throw fail(403, 'You do not teach this subject');
  return me;
}

export async function ownSession(c: Ctx): Promise<{ session: Session; meId: number }> {
  const session = await findSession(c.env.DB, Number(c.req.param('id')));
  if (!session) throw fail(404, 'No such session');
  const me = await requireTeacherOf(c, session.subject_id);
  return { session, meId: me.id };
}

async function live(c: Ctx, session: Session) {
  const rows = await presentIn(c.env.DB, session.id);
  const open = isOpen(session, Date.now());
  return {
    id: session.id,
    subject: session.subject,
    section: session.section,
    startedAt: session.started_at,
    open,
    qr: open ? await makeQrToken(session.id, Date.now(), c.env.SECRET) : null,
    count: rows.length,
    people: rows.map((p) => ({ ...p, guest: p.section !== null && p.section !== session.section })),
    nameCheck: session.name_check ? (JSON.parse(session.name_check) as { collegeId: string; name: string }[]) : null,
  };
}

sessions.get('/', async (c) => {
  const me = await requireAccount(c, 'teacher');
  const [subjects, recent] = await c.env.DB.batch<any>([
    c.env.DB.prepare('SELECT j.id, j.name FROM subject_teachers t JOIN subjects j ON j.id = t.subject_id WHERE t.account_id = ? ORDER BY j.name').bind(me.id),
    c.env.DB.prepare(
      `SELECT s.id, s.section, s.started_at, s.ended_at, j.name AS subject, u.name AS teacher,
              (SELECT COUNT(*) FROM attendance a WHERE a.session_id = s.id) AS count
       FROM sessions s JOIN subjects j ON j.id = s.subject_id
       JOIN subject_teachers t ON t.subject_id = s.subject_id AND t.account_id = ?1
       LEFT JOIN accounts u ON u.id = s.teacher_id
       WHERE s.started_at > ?2 ORDER BY s.started_at DESC`,
    ).bind(me.id, Date.now() - 8 * 86_400_000),
  ]);
  const { timezone, weekStart } = await getSettings(c.env.DB);
  const thisWeek = weekKey(Date.now(), timezone, weekStart);
  return c.json({
    subjects: subjects!.results,
    recent: recent!.results
      .filter((s: any) => weekKey(s.started_at, timezone, weekStart) === thisWeek)
      .map((s: any) => ({ ...s, open: isOpen(s, Date.now()) })),
  });
});

sessions.post('/', async (c) => {
  const body = await c.req.json<{ subjectId?: number; section?: number }>();
  if (!(Number.isInteger(body.section) && body.section! > 0 && body.section! <= 99)) throw fail(400, 'Choose a section');
  const me = await requireTeacherOf(c, Number(body.subjectId));
  const made = await c.env.DB.prepare('INSERT INTO sessions (subject_id, section, teacher_id, started_at) VALUES (?, ?, ?, ?)')
    .bind(body.subjectId, body.section, me.id, Date.now())
    .run();
  return c.json({ id: made.meta.last_row_id });
});

sessions.get('/:id/live', async (c) => c.json(await live(c, (await ownSession(c)).session)));

sessions.post('/:id/end', async (c) => {
  const { session } = await ownSession(c);
  await c.env.DB.prepare('UPDATE sessions SET ended_at = ? WHERE id = ? AND ended_at IS NULL').bind(Date.now(), session.id).run();
  return c.json({ ok: true });
});

export async function isThisWeek(c: Ctx, ms: number): Promise<boolean> {
  const { timezone, weekStart } = await getSettings(c.env.DB);
  return weekKey(ms, timezone, weekStart) === weekKey(Date.now(), timezone, weekStart);
}

sessions.delete('/:id', async (c) => {
  // Any week: a mistaken session is often noticed only once its absences appear.
  const { session, meId } = await ownSession(c);
  const attended = (await presentIn(c.env.DB, session.id)).length;
  await deleteSession(c.env.DB, session.id);
  await logChange(c.env.DB, meId, 'delete session', `${session.subject}, section ${session.section}, ${new Date(session.started_at).toISOString()}, ${attended} attendance removed`);
  return c.json({ ok: true });
});

sessions.delete('/:id/attendance/:collegeId', async (c) => {
  const { session, meId } = await ownSession(c);
  const collegeId = normaliseId(c.req.param('collegeId')) ?? '';
  await removeAttendance(c.env.DB, session.id, collegeId);
  await logChange(c.env.DB, meId, 'remove attendance', `${collegeId} from ${session.subject}, section ${session.section}`);
  return c.json({ ok: true });
});

sessions.post('/:id/name-check', async (c) => {
  const { session } = await ownSession(c);
  const people = await presentIn(c.env.DB, session.id);
  const picks: { collegeId: string; name: string }[] = [];
  while (picks.length < 3 && people.length) {
    const random = crypto.getRandomValues(new Uint32Array(1))[0]! % people.length;
    const [person] = people.splice(random, 1);
    picks.push({ collegeId: person!.collegeId, name: person!.name });
  }
  await c.env.DB.prepare('UPDATE sessions SET name_check = ? WHERE id = ?').bind(JSON.stringify(picks), session.id).run();
  return c.json({ names: picks });
});

sessions.post('/:id/screens', async (c) => {
  const { session } = await ownSession(c);
  const { code } = await c.req.json<{ code?: string }>();
  const row = code ? await takeToken(c.env.DB, 'screen', code.trim()) : null;
  if (!row?.data) throw fail(404, 'That code is not on any screen. Check it and try again.');
  const { display } = JSON.parse(row.data) as { display: string };
  await putToken(c.env.DB, 'display', DISPLAY_MS, { token: display, data: { sessionId: session.id } });
  return c.json({ ok: true });
});

// The lab computer is never signed in. It holds a random display key and waits to be paired.
screens.post('/', async (c) => {
  const display = randomToken();
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0]! % 1_000_000).padStart(6, '0');
    try {
      await putToken(c.env.DB, 'screen', CODE_MS, { token: code, data: { display } });
      return c.json({ code, display });
    } catch (error) {
      if (!String(error).includes('UNIQUE')) throw error;
    }
  }
  throw fail(429, 'Please try again');
});

screens.get('/state', async (c) => {
  const row = await peekToken(c.env.DB, 'display', c.req.header('x-display') ?? '');
  if (!row?.data) return c.json({ waiting: true });
  const session = await findSession(c.env.DB, (JSON.parse(row.data) as { sessionId: number }).sessionId);
  const closedAt = session && (session.ended_at ?? session.started_at + OPEN_FOR_MS);
  if (!session || Date.now() - closedAt! > CLOSED_SHOWN_MS) return c.json({ waiting: true });
  const { people, nameCheck, ...state } = await live(c, session);
  const nameOnly = ({ name, collegeId }: { name: string; collegeId: string }) => ({
    name: name === collegeId ? 'Unknown student' : name,
  });
  return c.json({ ...state, people: people.map(nameOnly), nameCheck: nameCheck?.map(nameOnly) ?? null });
});

sessions.get('/:id/missing', async (c) => {
  const { session } = await ownSession(c);
  const rows = await c.env.DB.prepare(
    `SELECT college_id AS collegeId, name, section FROM subject_enrollments
     WHERE subject_id = ? AND college_id NOT IN (SELECT college_id FROM attendance WHERE session_id = ?)
     ORDER BY section = ? DESC, name`,
  ).bind(session.subject_id, session.id, session.section).all();
  return c.json({ students: rows.results });
});

// Replaces a paper list: only during the week of the session, and marked as added by a teacher.
sessions.post('/:id/manual', async (c) => {
  const { session, meId } = await ownSession(c);
  if (!(await isThisWeek(c, session.started_at))) throw fail(409, 'Students can only be added during the week of the session');
  const collegeId = normaliseId((await c.req.json<{ collegeId?: string }>()).collegeId ?? '');
  const enrolled = await c.env.DB.prepare(
    'SELECT 1 FROM subject_enrollments WHERE subject_id = ? AND college_id = ?',
  ).bind(session.subject_id, collegeId).first();
  if (!enrolled) throw fail(404, 'This student is not enrolled in this subject');
  await c.env.DB.prepare(
    `INSERT OR IGNORE INTO attendance (session_id, college_id, source, at)
     SELECT s.id, e.college_id, 'teacher', ? FROM sessions s
     JOIN subject_enrollments e ON e.subject_id = s.subject_id WHERE s.id = ? AND e.college_id = ?`,
  ).bind(Date.now(), session.id, collegeId).run();
  await logChange(c.env.DB, meId, 'added by hand', `${collegeId} to ${session.subject}, section ${session.section}`);
  return c.json({ ok: true });
});

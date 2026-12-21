import { generateAuthenticationOptions, generateRegistrationOptions, verifyRegistrationResponse, type AuthenticationResponseJSON, type RegistrationResponseJSON } from '@simplewebauthn/server';
import { Hono } from 'hono';
import { deleteCookie, getCookie } from 'hono/cookie';
import { checkAssertion, currentAccount, fail, passwordHash, requireAccount, rp, signIn, type Ctx } from '../auth';
import { accountByCollegeId, addPasskey, createWithPasskey, createWithPassword, hasAdmin, listedStudent, passkeyIds, type NewAccount } from '../db/auth';
import { allowTry, peekToken, putToken, takeToken } from '../db/tokens';
import type { App } from '../env';
import { randomToken, sha256 } from '../shared/crypto';
import { normaliseId } from '../shared/ids';

export const auth = new Hono<App>();

const CHALLENGE_MS = 5 * 60 * 1000;
const FAIL_MS = 15 * 60 * 1000;
const MAX_FAILS = 10;
// Room for a lab section behind one shared address. Raise it here if honest students are refused.
const TRY_MS = 60 * 60 * 1000;
const MAX_IDS = 40;

type SignUp = { collegeId?: string; name?: string; section?: number; invite?: string; setup?: string };
type Pending = NewAccount & { invite?: string; accountId?: number };

const cleanName = (name: unknown) => (typeof name === 'string' ? name.trim().replace(/\s+/g, ' ').slice(0, 120) : '');

/** Sign-up shows the name behind an ID, so one connection may only try so many different IDs. */
async function limitIds(c: Ctx, collegeId: string) {
  const address = await sha256(`${c.env.SECRET}:${c.req.header('cf-connecting-ip') ?? ''}`);
  if (!(await allowTry(c.env.DB, address, collegeId, TRY_MS, MAX_IDS)))
    throw fail(429, 'Too many IDs were tried from this connection. Wait an hour, or try another connection.');
}

/** Works out whose account a sign-up is for, and refuses it if it is not allowed. */
async function pendingAccount(c: Ctx, body: SignUp): Promise<Pending> {
  const db = c.env.DB;
  if (body.invite) {
    const row = await peekToken(db, 'invite', body.invite);
    if (!row?.data) throw fail(403, 'This invitation has expired or was already used');
    const { name, isAdmin, accountId } = JSON.parse(row.data) as { name: string; isAdmin: boolean; accountId?: number };
    return { collegeId: null, name, section: null, isAdmin, isTeacher: true, invite: body.invite, accountId };
  }
  const isAdmin = body.setup !== undefined;
  if (isAdmin && (body.setup !== c.env.SETUP_TOKEN || (await hasAdmin(db)))) throw fail(403, 'Setup is not available');

  const collegeId = body.collegeId ? normaliseId(body.collegeId) : null;
  if (body.collegeId && !collegeId) throw fail(400, 'The ID must be numbers only');
  if (!collegeId) {
    if (!isAdmin) throw fail(400, 'Enter your ID');
    const name = cleanName(body.name);
    if (!name) throw fail(400, 'Enter your name');
    return { collegeId: null, name, section: null, isAdmin, isTeacher: false };
  }

  await limitIds(c, collegeId);
  if (await accountByCollegeId(db, collegeId)) throw fail(409, 'This ID already has an account. Ask a teacher to reset it.');
  const listed = await listedStudent(db, collegeId);
  const name = listed?.name ?? cleanName(body.name);
  if (!name) throw fail(400, 'Enter your name');
  const section = listed?.section ?? Number(body.section);
  if (!isAdmin && !(Number.isInteger(section) && section! > 0 && section! <= 99)) throw fail(400, 'Choose your section');
  return { collegeId, name, section: section || null, isAdmin, isTeacher: false };
}

async function create(c: Ctx, pending: Pending, make: (a: NewAccount) => Promise<number | null>) {
  if (pending.invite && !(await takeToken(c.env.DB, 'invite', pending.invite))) throw fail(403, 'This invitation was already used');
  const { invite, accountId, ...account } = pending;
  try {
    const id = await make(account);
    if (id === null) throw fail(403, 'Setup is not available');
    await signIn(c, id);
  } catch (error) {
    if (String(error).includes('UNIQUE')) throw fail(409, 'This ID already has an account. Ask a teacher to reset it.');
    throw error;
  }
  return c.json({ ok: true });
}

auth.get('/me', async (c) => c.json({ account: await currentAccount(c) }));

auth.post('/logout', async (c) => {
  const token = getCookie(c, 'sid');
  if (token) await takeToken(c.env.DB, 'session', token);
  deleteCookie(c, 'sid', { path: '/', secure: true });
  return c.json({ ok: true });
});

auth.post('/lookup', async (c) => {
  const collegeId = normaliseId((await c.req.json<{ collegeId?: string }>()).collegeId ?? '');
  if (!collegeId) throw fail(400, 'The ID must be numbers only');
  await limitIds(c, collegeId);
  const [listed, existing] = await Promise.all([listedStudent(c.env.DB, collegeId), accountByCollegeId(c.env.DB, collegeId)]);
  // A registered student's name is never shown: the page only says the ID is taken.
  return c.json({ name: existing ? null : (listed?.name ?? null), taken: !!existing });
});

auth.post('/register/options', async (c) => {
  const pending = await pendingAccount(c, await c.req.json<SignUp>());
  const label = pending.collegeId ? `${pending.name} (${pending.collegeId})` : pending.name;
  const options = await generateRegistrationOptions({
    rpName: 'Attendance',
    rpID: rp(c).id,
    userName: label,
    userDisplayName: label,
    attestationType: 'none',
    authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'required', userVerification: 'required' },
  });
  const challengeToken = await putToken(c.env.DB, 'challenge', CHALLENGE_MS, {
    data: { purpose: 'register', challenge: options.challenge, pending },
  });
  return c.json({ options, challengeToken });
});

auth.post('/register/verify', async (c) => {
  const body = await c.req.json<{ challengeToken?: string; response?: RegistrationResponseJSON }>();
  const stored = body.challengeToken ? await takeToken(c.env.DB, 'challenge', body.challengeToken) : null;
  const data = stored?.data ? (JSON.parse(stored.data) as { purpose: string; challenge: string; pending: Pending }) : null;
  if (data?.purpose !== 'register' || !body.response) throw fail(400, 'Please start again');

  const result = await verifyRegistrationResponse({
    response: body.response,
    expectedChallenge: data.challenge,
    expectedOrigin: rp(c).origin,
    expectedRPID: rp(c).id,
    requireUserVerification: true,
  }).catch(() => null);
  if (!result?.verified) throw fail(400, 'Your phone could not be verified. Please try again.');
  const { credential } = result.registrationInfo;
  return create(c, data.pending, async (account) => {
    // A reset teacher gets a new passkey on the same account.
    const existing = data.pending.accountId;
    if (!existing) return createWithPasskey(c.env.DB, account, credential, account.isAdmin && !data.pending.invite);
    await addPasskey(c.env.DB, existing, credential);
    return existing;
  });
});

auth.post('/password/register', async (c) => {
  const body = await c.req.json<SignUp & { salt?: string; key?: string }>();
  if (body.invite || body.setup !== undefined) throw fail(400, 'Teachers and admins need fingerprint, face or screen-lock sign-in');
  if (!body.salt || !body.key || body.key.length < 40 || body.salt.length > 64) throw fail(400, 'Enter a password');
  const pending = await pendingAccount(c, body);
  const serverSalt = randomToken(16);
  const hash = await passwordHash(serverSalt, body.key);
  return create(c, pending, (account) => createWithPassword(c.env.DB, account, `${body.salt}:${serverSalt}`, hash));
});

auth.post('/password/salt', async (c) => {
  const collegeId = normaliseId((await c.req.json<{ collegeId?: string }>()).collegeId ?? '');
  const row = collegeId ? await accountByCollegeId(c.env.DB, collegeId) : null;
  return c.json({ salt: row?.password_salt?.split(':')[0] ?? 'none' });
});

auth.post('/password/login', async (c) => {
  const body = await c.req.json<{ collegeId?: string; key?: string }>();
  const collegeId = normaliseId(body.collegeId ?? '');
  const row = collegeId ? await accountByCollegeId(c.env.DB, collegeId) : null;
  if (!row?.password_hash || !row.password_salt || !body.key) throw fail(401, 'Wrong ID or password');

  const fails = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM auth_tokens WHERE kind = 'fail' AND account_id = ? AND expires_at > ?")
    .bind(row.id, Date.now())
    .first<number>('n');
  if ((fails ?? 0) >= MAX_FAILS) throw fail(429, 'Too many wrong tries. Wait 15 minutes.');

  if ((await passwordHash(row.password_salt.split(':')[1]!, body.key)) !== row.password_hash) {
    await putToken(c.env.DB, 'fail', FAIL_MS, { accountId: row.id });
    throw fail(401, 'Wrong ID or password');
  }
  await signIn(c, row.id);
  return c.json({ ok: true });
});

auth.post('/login/options', async (c) => {
  const options = await generateAuthenticationOptions({ rpID: rp(c).id, userVerification: 'required' });
  const challengeToken = await putToken(c.env.DB, 'challenge', CHALLENGE_MS, { data: { purpose: 'login', challenge: options.challenge } });
  return c.json({ options, challengeToken });
});

auth.post('/login/verify', async (c) => {
  const body = await c.req.json<{ challengeToken?: string; response?: AuthenticationResponseJSON }>();
  const stored = body.challengeToken ? await takeToken(c.env.DB, 'challenge', body.challengeToken) : null;
  const data = stored?.data ? (JSON.parse(stored.data) as { purpose: string; challenge: string }) : null;
  if (data?.purpose !== 'login' || !body.response) throw fail(400, 'Please try again');
  const accountId = await checkAssertion(c, body.response, data.challenge);
  if (!accountId) throw fail(401, 'This sign-in is not known here. Your account may have been reset.');
  await signIn(c, accountId);
  return c.json({ ok: true });
});

auth.post('/presence/options', async (c) => {
  const account = await requireAccount(c);
  const ids = await passkeyIds(c.env.DB, account.id);
  if (!ids.length) return c.json({ password: true });
  const options = await generateAuthenticationOptions({
    rpID: rp(c).id,
    userVerification: 'required',
    allowCredentials: ids.map((id) => ({ id })),
  });
  const challengeToken = await putToken(c.env.DB, 'challenge', CHALLENGE_MS, {
    accountId: account.id,
    data: { purpose: 'presence', challenge: options.challenge },
  });
  return c.json({ options, challengeToken });
});

import { verifyAuthenticationResponse, type AuthenticationResponseJSON } from '@simplewebauthn/server';
import type { Context } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { HTTPException } from 'hono/http-exception';
import type { App } from './env';
import { findAccount, findPasskey, saveCounter, type Account } from './db/auth';
import { dropExpiredTokens, peekToken, putToken, takeToken } from './db/tokens';
import { randomToken, sha256 } from './shared/crypto';

export type { Account } from './db/auth';
export type Ctx = Context<App>;

const YEAR_S = 365 * 24 * 60 * 60;
const SESSION_S = 180 * 24 * 60 * 60;
const cookie = { httpOnly: true, secure: true, sameSite: 'Lax', path: '/' } as const;

export const fail = (status: 400 | 401 | 403 | 404 | 409 | 429, message: string) => new HTTPException(status, { message });

export const rp = (c: Ctx) => ({ origin: c.env.ORIGIN, id: new URL(c.env.ORIGIN).hostname });

export function deviceId(c: Ctx): string {
  const existing = getCookie(c, 'did');
  if (existing) return existing;
  const created = randomToken(16);
  setCookie(c, 'did', created, { ...cookie, maxAge: YEAR_S });
  return created;
}

export async function signIn(c: Ctx, accountId: number): Promise<void> {
  const token = await putToken(c.env.DB, 'session', SESSION_S * 1000, { accountId });
  setCookie(c, 'sid', token, { ...cookie, maxAge: SESSION_S });
  deviceId(c);
  await dropExpiredTokens(c.env.DB);
}

export async function currentAccount(c: Ctx): Promise<Account | null> {
  const token = getCookie(c, 'sid');
  if (!token) return null;
  const row = await peekToken(c.env.DB, 'session', token);
  return row?.account_id ? findAccount(c.env.DB, row.account_id) : null;
}

export async function requireAccount(c: Ctx, role?: 'admin' | 'teacher' | 'staff'): Promise<Account> {
  const account = await currentAccount(c);
  if (!account) throw fail(401, 'Sign in first');
  const allowed =
    !role ||
    (role === 'admin' && account.isAdmin) ||
    (role === 'teacher' && account.isTeacher) ||
    (role === 'staff' && (account.isAdmin || account.isTeacher));
  if (!allowed) throw fail(403, 'You are not allowed to do this');
  return account;
}

/** The server's half of a password: the browser already stretched it with PBKDF2. */
export const passwordHash = (salt: string, key: string) => sha256(`${salt}:${key}`);

export type Proof = { assertion?: AuthenticationResponseJSON; passwordKey?: string; challengeToken?: string };

export async function checkAssertion(c: Ctx, assertion: AuthenticationResponseJSON, challenge: string): Promise<number | null> {
  const key = await findPasskey(c.env.DB, assertion.id);
  if (!key) return null;
  try {
    const result = await verifyAuthenticationResponse({
      response: assertion,
      expectedChallenge: challenge,
      expectedOrigin: rp(c).origin,
      expectedRPID: rp(c).id,
      credential: { id: assertion.id, publicKey: new Uint8Array(key.public_key), counter: key.counter },
      requireUserVerification: true,
    });
    if (!result.verified) return null;
    await saveCounter(c.env.DB, assertion.id, result.authenticationInfo.newCounter);
    return key.account_id;
  } catch {
    return null;
  }
}

/** Is the person holding this phone able to unlock this account right now? */
export async function verifyPresence(c: Ctx, account: Account, proof: Proof): Promise<boolean> {
  if (proof.passwordKey) {
    const row = await c.env.DB.prepare('SELECT password_salt, password_hash FROM accounts WHERE id = ?')
      .bind(account.id)
      .first<{ password_salt: string | null; password_hash: string | null }>();
    if (!row?.password_hash || !row.password_salt) return false;
    const [, serverSalt] = row.password_salt.split(':');
    return (await passwordHash(serverSalt!, proof.passwordKey)) === row.password_hash;
  }
  if (!proof.assertion || !proof.challengeToken) return false;
  const stored = await takeToken(c.env.DB, 'challenge', proof.challengeToken);
  if (!stored?.data || stored.account_id !== account.id) return false;
  const { challenge, purpose } = JSON.parse(stored.data) as { challenge: string; purpose: string };
  return purpose === 'presence' && (await checkAssertion(c, proof.assertion, challenge)) === account.id;
}

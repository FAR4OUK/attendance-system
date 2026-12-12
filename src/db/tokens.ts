import { randomToken, sha256 } from '../shared/crypto';

export type TokenKind = 'session' | 'challenge' | 'invite' | 'screen' | 'display' | 'fail';
export type TokenRow = { account_id: number | null; data: string | null };

export async function putToken(
  db: D1Database,
  kind: TokenKind,
  ttlMs: number,
  options: { token?: string; accountId?: number | null; data?: unknown } = {},
): Promise<string> {
  const token = options.token ?? randomToken();
  await db
    .prepare('INSERT INTO auth_tokens (token_hash, kind, account_id, data, expires_at) VALUES (?, ?, ?, ?, ?)')
    .bind(await sha256(`${kind}:${token}`), kind, options.accountId ?? null, options.data === undefined ? null : JSON.stringify(options.data), Date.now() + ttlMs)
    .run();
  return token;
}

export async function peekToken(db: D1Database, kind: TokenKind, token: string): Promise<TokenRow | null> {
  return db
    .prepare('SELECT account_id, data FROM auth_tokens WHERE token_hash = ? AND expires_at > ?')
    .bind(await sha256(`${kind}:${token}`), Date.now())
    .first<TokenRow>();
}

// Deleting and returning in one statement means a token can be used only once.
export async function takeToken(db: D1Database, kind: TokenKind, token: string): Promise<TokenRow | null> {
  return db
    .prepare('DELETE FROM auth_tokens WHERE token_hash = ? AND expires_at > ? RETURNING account_id, data')
    .bind(await sha256(`${kind}:${token}`), Date.now())
    .first<TokenRow>();
}

export const dropExpiredTokens = (db: D1Database) =>
  db.prepare('DELETE FROM auth_tokens WHERE expires_at <= ?').bind(Date.now()).run();

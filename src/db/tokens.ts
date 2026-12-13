import { randomToken, sha256 } from '../shared/crypto';

export type TokenKind = 'session' | 'challenge' | 'invite' | 'screen' | 'display' | 'fail' | 'try';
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

/**
 * Records that an address tried a value, allowing `max` different values per period. Trying the same one again is free.
 * One statement, so that requests sent all at once cannot slip past the count.
 */
export async function allowTry(db: D1Database, address: string, value: string, ttlMs: number, max: number): Promise<boolean> {
  const now = Date.now();
  const row = await db
    .prepare(
      `INSERT INTO auth_tokens (token_hash, kind, data, expires_at)
       SELECT ?1, 'try', ?2, ?3
       WHERE (SELECT COUNT(*) FROM auth_tokens WHERE kind = 'try' AND data = ?2 AND expires_at > ?4) < ?5
          OR EXISTS (SELECT 1 FROM auth_tokens WHERE token_hash = ?1 AND expires_at > ?4)
       ON CONFLICT (token_hash) DO UPDATE SET expires_at = CASE WHEN expires_at > ?4 THEN expires_at ELSE ?3 END
       RETURNING 1 AS ok`,
    )
    .bind(await sha256(`try:${address}:${value}`), address, now + ttlMs, now, max)
    .first();
  return !!row;
}

export const dropExpiredTokens = (db: D1Database) =>
  db.prepare('DELETE FROM auth_tokens WHERE expires_at <= ?').bind(Date.now()).run();

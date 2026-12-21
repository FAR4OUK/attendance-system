export type Account = {
  id: number;
  collegeId: string | null;
  name: string;
  section: number | null;
  isAdmin: boolean;
  isTeacher: boolean;
};

type AccountRow = { id: number; college_id: string | null; name: string; section: number | null; is_admin: number; is_teacher: number };

export const toAccount = (r: AccountRow): Account => ({
  id: r.id,
  collegeId: r.college_id,
  name: r.name,
  section: r.section,
  isAdmin: r.is_admin === 1,
  isTeacher: r.is_teacher === 1,
});

export async function findAccount(db: D1Database, id: number): Promise<Account | null> {
  const row = await db.prepare('SELECT * FROM accounts WHERE id = ?').bind(id).first<AccountRow>();
  return row ? toAccount(row) : null;
}

export const listedStudent = (db: D1Database, collegeId: string) =>
  db.prepare('SELECT name, section FROM students WHERE college_id = ?').bind(collegeId).first<{ name: string; section: number | null }>();

export const accountByCollegeId = (db: D1Database, collegeId: string) =>
  db.prepare('SELECT id, password_salt, password_hash FROM accounts WHERE college_id = ?').bind(collegeId)
    .first<{ id: number; password_salt: string | null; password_hash: string | null }>();

export const hasAdmin = async (db: D1Database) => !!(await db.prepare('SELECT 1 FROM accounts WHERE is_admin = 1').first());

export type NewAccount = {
  collegeId: string | null;
  name: string;
  section: number | null;
  isAdmin: boolean;
  isTeacher: boolean;
};

const insertAccount = (db: D1Database, a: NewAccount, salt: string | null, hash: string | null, firstAdminOnly = false) =>
  db
    .prepare(
      `INSERT INTO accounts (college_id, name, section, is_admin, is_teacher, password_salt, password_hash, created_at)
       SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE ? = 0 OR NOT EXISTS (SELECT 1 FROM accounts WHERE is_admin = 1)`,
    )
    .bind(a.collegeId, a.name, a.section, a.isAdmin ? 1 : 0, a.isTeacher ? 1 : 0, salt, hash, Date.now(), firstAdminOnly ? 1 : 0);

export async function createWithPasskey(
  db: D1Database,
  account: NewAccount,
  key: { id: string; publicKey: Uint8Array; counter: number },
  firstAdminOnly = false,
): Promise<number | null> {
  const [created] = await db.batch([
    insertAccount(db, account, null, null, firstAdminOnly),
    // A skipped account insert leaves last_insert_rowid() pointing at an earlier row.
    db.prepare('INSERT INTO passkeys (credential_id, account_id, public_key, counter) SELECT ?, last_insert_rowid(), ?, ? WHERE changes() = 1')
      .bind(key.id, key.publicKey, key.counter),
  ]);
  return created!.meta.changes === 1 ? created!.meta.last_row_id : null;
}

export async function createWithPassword(db: D1Database, account: NewAccount, salt: string, hash: string): Promise<number> {
  return (await insertAccount(db, account, salt, hash).run()).meta.last_row_id;
}

type PasskeyRow = { account_id: number; public_key: ArrayBuffer; counter: number };

export const findPasskey = (db: D1Database, credentialId: string) =>
  db.prepare('SELECT account_id, public_key, counter FROM passkeys WHERE credential_id = ?').bind(credentialId).first<PasskeyRow>();

export const passkeyIds = async (db: D1Database, accountId: number) =>
  (await db.prepare('SELECT credential_id FROM passkeys WHERE account_id = ?').bind(accountId).all<{ credential_id: string }>())
    .results.map((r) => r.credential_id);

export const saveCounter = (db: D1Database, credentialId: string, counter: number) =>
  db.prepare('UPDATE passkeys SET counter = ? WHERE credential_id = ?').bind(counter, credentialId).run();

export const addPasskey = (db: D1Database, accountId: number, key: { id: string; publicKey: Uint8Array; counter: number }) =>
  db.prepare('INSERT INTO passkeys (credential_id, account_id, public_key, counter) VALUES (?, ?, ?, ?)')
    .bind(key.id, accountId, key.publicKey, key.counter)
    .run();

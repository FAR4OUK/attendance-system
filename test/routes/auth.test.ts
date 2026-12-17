import { beforeAll, describe, expect, it } from 'vitest';
import { saveStudents } from '../../src/db/admin';
import { Authenticator } from '../helpers/authenticator';
import { Client, testEnv } from '../helpers/client';
import { register, student } from '../helpers/people';

beforeAll(async () => {
  await saveStudents(testEnv.DB, [{ collegeId: '501', name: 'Listed Student', section: null }]);
});

describe('accounts', () => {
  it('looks up the listed name', async () => {
    expect((await new Client().post('/api/auth/lookup', { collegeId: '٥٠١' })).data).toEqual({ name: 'Listed Student', taken: false });
  });

  it('registers with the listed name, then signs in again with the passkey', async () => {
    const { client, auth } = await student('501', 2, 'Ignored');
    expect((await client.get('/api/auth/me')).data.account).toMatchObject({ collegeId: '501', name: 'Listed Student', section: 2 });
    await client.post('/api/auth/logout');
    expect((await client.get('/api/auth/me')).data.account).toBeNull();
    const start = await client.post('/api/auth/login/options');
    const done = await client.post('/api/auth/login/verify', {
      challengeToken: start.data.challengeToken,
      response: await auth.get(start.data.options),
    });
    expect(done.status, done.text).toBe(200);
    expect((await client.get('/api/auth/me')).data.account.collegeId).toBe('501');
  });

  it('refuses a second account for a taken ID', async () => {
    const res = await new Client().post('/api/auth/register/options', { collegeId: '501', section: 1 });
    expect(res.status).toBe(409);
  });

  it('keeps the typed name for an ID that is not on the list', async () => {
    const { client } = await student('999', 1, 'Not Listed');
    expect((await client.get('/api/auth/me')).data.account.name).toBe('Not Listed');
  });

  it('accepts each challenge only once', async () => {
    const client = new Client();
    const auth = new Authenticator();
    const start = await client.post('/api/auth/register/options', { collegeId: '600', section: 1, name: 'Once' });
    const response = await auth.create(start.data.options);
    const body = { challengeToken: start.data.challengeToken, response };
    expect((await client.post('/api/auth/register/verify', body)).status).toBe(200);
    expect((await client.post('/api/auth/register/verify', body)).status).toBe(400);
  });

  it('supports a password for students whose phone has no passkey', async () => {
    const client = new Client();
    const key = 'k'.repeat(43);
    expect((await client.post('/api/auth/password/register', { collegeId: '700', section: 1, name: 'Old Phone', salt: 'abc', key })).status).toBe(200);
    await client.post('/api/auth/logout');
    expect((await client.post('/api/auth/password/salt', { collegeId: '700' })).data.salt).toBe('abc');
    expect((await client.post('/api/auth/password/login', { collegeId: '700', key: 'x'.repeat(43) })).status).toBe(401);
    expect((await client.post('/api/auth/password/login', { collegeId: '700', key })).status).toBe(200);
  });

  it('pauses password sign-in after ten wrong tries', async () => {
    const client = new Client();
    await client.post('/api/auth/password/register', { collegeId: '701', section: 1, name: 'Guessed', salt: 's', key: 'k'.repeat(43) });
    for (let i = 0; i < 10; i++) await client.post('/api/auth/password/login', { collegeId: '701', key: 'x'.repeat(43) });
    expect((await client.post('/api/auth/password/login', { collegeId: '701', key: 'k'.repeat(43) })).status).toBe(429);
  });

  it('rejects requests from another website', async () => {
    const res = await new Client({ origin: 'https://evil.example' }).post('/api/auth/lookup', { collegeId: '501' });
    expect(res.status).toBe(403);
  });
});

describe('admin access', () => {
  it('needs the setup code and accepts at most one pending setup registration', async () => {
    const wrong = await new Client().post('/api/auth/register/options', { setup: 'nope', name: 'X' });
    expect(wrong.status).toBe(403);
    const pending = await Promise.all(['First', 'Second'].map(async (name) => {
      const client = new Client();
      const start = await client.post('/api/auth/register/options', { setup: 'test-setup', name });
      expect(start.status).toBe(200);
      const response = await new Authenticator().create(start.data.options);
      return { client, body: { challengeToken: start.data.challengeToken, response } };
    }));
    const verified = await Promise.all(pending.map(async ({ client, body }) => ({
      client, body, result: await client.post('/api/auth/register/verify', body),
    })));
    expect(verified.map(({ result }) => result.status).sort()).toEqual([200, 403]);
    const winner = verified.find(({ result }) => result.status === 200)!;
    const other = verified.find(({ result }) => result.status === 403)!;
    expect((await winner.client.get('/api/auth/me')).data.account.isAdmin).toBe(true);
    expect((await other.client.get('/api/auth/me')).data.account).toBeNull();
    expect(await testEnv.DB.prepare('SELECT COUNT(*) AS count FROM accounts WHERE is_admin = 1').first('count')).toBe(1);
    expect(await testEnv.DB.prepare('SELECT 1 FROM passkeys WHERE credential_id = ?').bind(other.body.response.id).first()).toBeNull();
    const again = await new Client().post('/api/auth/register/options', { setup: 'test-setup', name: 'Y' });
    expect(again.status).toBe(403);
  });

  it('is closed to visitors and students', async () => {
    expect((await new Client().post('/api/admin/class-list/preview', { text: '' })).status).toBe(401);
    const { client } = await register({ collegeId: '800', section: 1, name: 'Plain' });
    expect((await client.post('/api/admin/class-list/preview', { text: '' })).status).toBe(403);
  });
});

import { beforeAll, expect, it, vi } from 'vitest';
import { saveStudents } from '../../src/db/admin';
import { Client, testEnv } from '../helpers/client';
import { student } from '../helpers/people';

// Sign-up shows the name behind an ID, so one connection may only try so many IDs.
const from = (ip: string) => new Client({ 'cf-connecting-ip': ip });
const lookup = (client: Client, collegeId: number) => client.post('/api/auth/lookup', { collegeId: String(collegeId) });
const tryIds = async (client: Client, first: number, count: number) => {
  for (let id = first; id < first + count; id++) expect((await lookup(client, id)).status, `ID ${id}`).toBe(200);
};

beforeAll(async () => {
  await saveStudents(testEnv.DB, Array.from({ length: 100 }, (_, i) => ({ collegeId: String(1000 + i), name: `Listed ${1000 + i}`, section: 1 })));
});

it('stops a connection after 40 different IDs, giving no name', async () => {
  const client = from('10.0.0.1');
  await tryIds(client, 1000, 40);
  const refused = await lookup(client, 1040);
  expect(refused.status).toBe(429);
  expect(refused.text).not.toContain('Listed');
});

it('does not count the same ID twice', async () => {
  const client = from('10.0.0.2');
  await tryIds(client, 1000, 40);
  for (let i = 0; i < 5; i++) expect((await lookup(client, 1000)).status).toBe(200);
});

it('leaves other connections alone', async () => {
  await tryIds(from('10.0.0.3'), 1000, 40);
  expect((await lookup(from('10.0.0.4'), 1040)).status).toBe(200);
});

it('cannot be got round through account creation', async () => {
  const client = from('10.0.0.5');
  await tryIds(client, 1000, 40);
  const res = await client.post('/api/auth/register/options', { collegeId: '1041' });
  expect(res.status).toBe(429);
  expect(res.text).not.toContain('Listed');
});

it('allows more an hour later', async () => {
  const client = from('10.0.0.6');
  await tryIds(client, 1000, 40);
  expect((await lookup(client, 1050)).status).toBe(429);
  const later = Date.now() + 61 * 60 * 1000;
  const clock = vi.spyOn(Date, 'now').mockReturnValue(later);
  try {
    expect((await lookup(client, 1050)).status).toBe(200);
  } finally {
    clock.mockRestore();
  }
});

it('gives no name for an ID that already has an account', async () => {
  await student('1090');
  expect((await lookup(from('10.0.0.7'), 1090)).data).toEqual({ name: null, taken: true });
});

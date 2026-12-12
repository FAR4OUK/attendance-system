import { expect } from 'vitest';
import { Authenticator } from './authenticator';
import { Client } from './client';

export type Person = { client: Client; auth: Authenticator };

export async function register(body: Record<string, unknown>, client = new Client()): Promise<Person> {
  const auth = new Authenticator();
  const start = await client.post('/api/auth/register/options', body);
  expect(start.status, start.text).toBe(200);
  const done = await client.post('/api/auth/register/verify', {
    challengeToken: start.data.challengeToken,
    response: await auth.create(start.data.options),
  });
  expect(done.status, done.text).toBe(200);
  return { client, auth };
}

export const firstAdmin = () => register({ setup: 'test-setup', name: 'Admin' });
export const student = (collegeId: string, section = 1, name = 'Typed Name') => register({ collegeId, section, name });

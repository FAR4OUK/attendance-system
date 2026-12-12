import { sign, verifySignature } from './crypto';

const SLOT_MS = 10_000;
const MAX_AGE_MS = 20_000;

export async function makeQrToken(sessionId: number, nowMs: number, secret: string): Promise<string> {
  const body = `${sessionId}.${Math.floor(nowMs / SLOT_MS)}`;
  return `${body}.${await sign(`qr:${body}`, secret)}`;
}

export async function readQrToken(token: string, nowMs: number, secret: string): Promise<number | null> {
  const match = /^(\d+)\.(\d+)\.([\w-]+)$/.exec(token);
  if (!match) return null;
  const [, id, slot, signature] = match;
  const age = nowMs - Number(slot) * SLOT_MS;
  if (age < 0 || age > MAX_AGE_MS) return null;
  return (await verifySignature(`qr:${id}.${slot}`, signature!, secret)) ? Number(id) : null;
}

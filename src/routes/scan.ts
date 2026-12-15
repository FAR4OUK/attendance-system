import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { deviceId, fail, requireAccount, verifyPresence, type Ctx, type Proof } from '../auth';
import { enrollmentFor } from '../db/enrollment';
import { flagSharedPhone, isRecorded, recordScan, type NewScan } from '../db/scan';
import { findSession, isOpen } from '../db/sessions';
import { getSettings } from '../db/settings';
import type { App } from '../env';
import { sha256, sign, verifySignature } from '../shared/crypto';
import { decideLocation, distanceM } from '../shared/location';
import { readQrToken } from '../shared/qrToken';

export const scan = new Hono<App>();

const PASS_MS = 2 * 60 * 1000;
const gone = (message: string) => new HTTPException(410, { message });

function uaFamily(userAgent: string): string {
  const system = /iPhone|iPad|Android|Windows|Macintosh/.exec(userAgent)?.[0] ?? 'other';
  const browser = /CriOS|FxiOS|EdgiOS|SamsungBrowser|Firefox|Edg|Chrome|Safari/.exec(userAgent)?.[0] ?? 'other';
  return `${system} ${browser}`;
}

async function openSession(c: Ctx, id: number) {
  const session = await findSession(c.env.DB, id);
  if (!session || !isOpen(session, Date.now())) throw gone('This session has ended');
  return session;
}

// Called as soon as the page opens, so signing in does not use up the code's 20 seconds.
scan.post('/start', async (c) => {
  const { token } = await c.req.json<{ token?: string }>();
  const sessionId = await readQrToken(token ?? '', Date.now(), c.env.SECRET);
  if (sessionId === null) throw gone('This code is too old. Scan the screen again.');
  await openSession(c, sessionId);
  const body = `${sessionId}.${Date.now() + PASS_MS}.${deviceId(c)}`;
  return c.json({ pass: `${body}.${await sign(`pass:${body}`, c.env.SECRET)}` });
});

async function readPass(c: Ctx, pass: string): Promise<number> {
  const match = /^(\d+)\.(\d+)\.([\w-]+)\.([\w-]+)$/.exec(pass);
  if (match) {
    const [, sessionId, expires, device, signature] = match;
    const genuine = await verifySignature(`pass:${sessionId}.${expires}.${device}`, signature!, c.env.SECRET);
    if (genuine && Number(expires) > Date.now() && device === deviceId(c)) return Number(sessionId);
  }
  throw gone('That took too long. Scan the screen again.');
}

type Finish = { pass?: string; lat?: number; lon?: number; accuracy?: number; proof?: Proof };

scan.post('/finish', async (c) => {
  const account = await requireAccount(c);
  if (!account.collegeId) throw fail(403, 'Only students can record attendance');
  const body = await c.req.json<Finish>();
  const sessionId = await readPass(c, body.pass ?? '');
  const session = await openSession(c, sessionId);
  const { lat: labLat, lon: labLon, radiusM } = await getSettings(c.env.DB);
  if (labLat === null || labLon === null) throw fail(409, 'The lab location is not set yet. Tell your teacher.');

  const { lat, lon, accuracy } = body;
  if (![lat, lon, accuracy].every((n) => typeof n === 'number' && Number.isFinite(n)) || accuracy! < 0) {
    throw fail(400, 'Allow location access and try again');
  }
  const distance = distanceM({ lat: labLat, lon: labLon }, { lat: lat!, lon: lon! });
  const verdict = decideLocation(distance, accuracy!, radiusM);
  if (verdict === 'reject') throw fail(403, 'You seem to be away from the lab. Turn on precise location and try again.');

  const proof = body.proof ?? {};
  if (!(await verifyPresence(c, account, proof))) throw fail(401, 'We could not confirm it is you. Please try again.');

  const enrollment = await enrollmentFor(c.env.DB, session.subject_id, account.collegeId);
  if (!enrollment) throw fail(403, 'You are not enrolled in this subject');
  const section = enrollment.section;
  const guest = section !== null && section !== session.section;
  const done = (message: string) => c.json({ ok: true, message, guest });
  if (await isRecorded(c.env.DB, sessionId, account.collegeId)) return done('You are already recorded');

  const ip = c.req.header('cf-connecting-ip');
  const entry: NewScan = {
    sessionId,
    collegeId: account.collegeId,
    deviceId: deviceId(c),
    distanceM: Math.round(distance),
    accuracyM: Math.round(accuracy!),
    ipHash: ip ? await sha256(`${c.env.SECRET}:${ip}`) : null,
    uaFamily: uaFamily(c.req.header('user-agent') ?? ''),
    flags: [proof.passwordKey ? 'password' : '', verdict === 'accept_flag' ? 'vague_location' : ''].filter(Boolean),
  };
  const outcome = await recordScan(c.env.DB, entry);
  if (outcome === 'closed') throw gone('This session has ended');
  if (outcome === 'device_used') throw fail(409, 'This phone has already been used in this session');
  if (outcome === 'recorded') await flagSharedPhone(c.env.DB, entry);
  return done(outcome === 'already' ? 'You are already recorded' : `Recorded: ${session.subject}, section ${session.section}`);
});

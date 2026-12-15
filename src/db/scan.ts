import { OPEN_FOR_MS } from './sessions';

export type NewScan = {
  sessionId: number;
  collegeId: string;
  deviceId: string;
  distanceM: number;
  accuracyM: number;
  ipHash: string | null;
  uaFamily: string;
  flags: string[];
};

export const isRecorded = async (db: D1Database, sessionId: number, collegeId: string) =>
  !!(await db.prepare('SELECT 1 FROM attendance WHERE session_id = ? AND college_id = ?').bind(sessionId, collegeId).first());

// Both rows or neither: check the session as part of the write and let the unique keys settle concurrent scans.
export async function recordScan(db: D1Database, scan: NewScan): Promise<'recorded' | 'already' | 'device_used' | 'closed'> {
  try {
    const [attendance] = await db.batch([
      db
        .prepare(
          `WITH clock(at) AS (SELECT CAST(ROUND(unixepoch('subsec') * 1000) AS INTEGER))
           INSERT INTO attendance (session_id, college_id, source, at, distance_m, accuracy_m, ip_hash, ua_family, flags)
           SELECT s.id, ?, 'scan', at, ?, ?, ?, ?, ? FROM sessions s CROSS JOIN clock
           WHERE s.id = ? AND ended_at IS NULL AND at - started_at < ?
             AND EXISTS (SELECT 1 FROM subject_enrollments e WHERE e.subject_id = s.subject_id AND e.college_id = ?)`,
        )
        .bind(scan.collegeId, scan.distanceM, scan.accuracyM, scan.ipHash, scan.uaFamily, scan.flags.join(' '), scan.sessionId, OPEN_FOR_MS, scan.collegeId),
      db.prepare('INSERT INTO session_devices (session_id, device_id) SELECT ?, ? WHERE changes() = 1').bind(scan.sessionId, scan.deviceId),
    ]);
    return attendance!.meta.changes === 1 ? 'recorded' : 'closed';
  } catch (error) {
    if (!String(error).includes('UNIQUE')) throw error;
    return (await isRecorded(db, scan.sessionId, scan.collegeId)) ? 'already' : 'device_used';
  }
}

/** Marks this scan and any recent one that came over the same connection with the same kind of browser. */
export async function flagSharedPhone(db: D1Database, scan: NewScan): Promise<void> {
  if (!scan.ipHash) return;
  const add = "trim(flags || ' one_phone')";
  const others = await db
    .prepare(
      `UPDATE attendance SET flags = CASE WHEN flags LIKE '%one_phone%' THEN flags ELSE ${add} END
       WHERE session_id = ? AND college_id <> ? AND ip_hash = ? AND ua_family = ? AND at > ?`,
    )
    .bind(scan.sessionId, scan.collegeId, scan.ipHash, scan.uaFamily, Date.now() - 60_000)
    .run();
  if (!others.meta.changes) return;
  await db.prepare(`UPDATE attendance SET flags = ${add} WHERE session_id = ? AND college_id = ?`).bind(scan.sessionId, scan.collegeId).run();
}

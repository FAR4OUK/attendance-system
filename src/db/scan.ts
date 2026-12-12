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

// Both rows or neither: the unique keys settle two requests that arrive together.
export async function recordScan(db: D1Database, scan: NewScan): Promise<'recorded' | 'already' | 'device_used'> {
  try {
    await db.batch([
      db.prepare('INSERT INTO session_devices (session_id, device_id) VALUES (?, ?)').bind(scan.sessionId, scan.deviceId),
      db
        .prepare(
          `INSERT INTO attendance (session_id, college_id, source, at, distance_m, accuracy_m, ip_hash, ua_family, flags)
           VALUES (?, ?, 'scan', ?, ?, ?, ?, ?, ?)`,
        )
        .bind(scan.sessionId, scan.collegeId, Date.now(), scan.distanceM, scan.accuracyM, scan.ipHash, scan.uaFamily, scan.flags.join(' ')),
    ]);
    return 'recorded';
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

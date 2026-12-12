export const logChange = (db: D1Database, byId: number, action: string, detail: string) =>
  db.prepare('INSERT INTO change_log (by_id, action, detail, at) VALUES (?, ?, ?, ?)').bind(byId, action, detail, Date.now()).run();

export const recentChanges = async (db: D1Database) =>
  (
    await db
      .prepare(
        `SELECT COALESCE(a.name, 'deleted account') AS by, c.action, c.detail, c.at
         FROM change_log c LEFT JOIN accounts a ON a.id = c.by_id ORDER BY c.id DESC LIMIT 200`,
      )
      .all<{ by: string; action: string; detail: string; at: number }>()
  ).results;

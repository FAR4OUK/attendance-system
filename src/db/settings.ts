export type Settings = { timezone: string; weekStart: number; lat: number | null; lon: number | null; radiusM: number };

// weekStart follows JavaScript: 0 Sunday ... 6 Saturday.
const DEFAULTS: Settings = { timezone: 'Africa/Cairo', weekStart: 6, lat: null, lon: null, radiusM: 250 };

export async function getSettings(db: D1Database): Promise<Settings> {
  const stored = await db.prepare("SELECT value FROM settings WHERE key = 'all'").first<string>('value');
  return { ...DEFAULTS, ...(stored ? (JSON.parse(stored) as Partial<Settings>) : {}) };
}

export const saveSettings = (db: D1Database, settings: Settings) =>
  db.prepare("INSERT INTO settings (key, value) VALUES ('all', ?1) ON CONFLICT (key) DO UPDATE SET value = ?1").bind(JSON.stringify(settings)).run();

CREATE TABLE students (college_id TEXT PRIMARY KEY, name TEXT NOT NULL, section INTEGER);
CREATE TABLE accounts (id INTEGER PRIMARY KEY, college_id TEXT UNIQUE, name TEXT NOT NULL,
  section INTEGER, is_admin INTEGER NOT NULL DEFAULT 0, is_teacher INTEGER NOT NULL DEFAULT 0,
  password_salt TEXT, password_hash TEXT, created_at INTEGER NOT NULL);
CREATE TABLE passkeys (credential_id TEXT PRIMARY KEY, account_id INTEGER NOT NULL, public_key BLOB NOT NULL, counter INTEGER NOT NULL);
CREATE TABLE auth_tokens (token_hash TEXT PRIMARY KEY, kind TEXT NOT NULL, account_id INTEGER, data TEXT, expires_at INTEGER NOT NULL);
CREATE TABLE subjects (id INTEGER PRIMARY KEY, name TEXT NOT NULL, term_start TEXT NOT NULL);
CREATE TABLE subject_teachers (subject_id INTEGER, account_id INTEGER, PRIMARY KEY (subject_id, account_id));
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, subject_id INTEGER NOT NULL, section INTEGER NOT NULL,
  teacher_id INTEGER NOT NULL, started_at INTEGER NOT NULL, ended_at INTEGER, name_check TEXT);
CREATE TABLE attendance (id INTEGER PRIMARY KEY, session_id INTEGER NOT NULL, college_id TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('scan','teacher')), at INTEGER NOT NULL, distance_m INTEGER, accuracy_m INTEGER,
  ip_hash TEXT, ua_family TEXT, flags TEXT NOT NULL DEFAULT '', UNIQUE (session_id, college_id));
CREATE TABLE session_devices (session_id INTEGER, device_id TEXT, PRIMARY KEY (session_id, device_id));
CREATE TABLE overrides (subject_id INTEGER, college_id TEXT, week TEXT, value TEXT NOT NULL CHECK (value IN ('present','excused')),
  by_id INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (subject_id, college_id, week));
CREATE TABLE exemptions (subject_id INTEGER, college_id TEXT, by_id INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (subject_id, college_id));
CREATE TABLE change_log (id INTEGER PRIMARY KEY, by_id INTEGER NOT NULL, action TEXT NOT NULL, detail TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX attendance_student ON attendance (college_id);
CREATE INDEX sessions_subject ON sessions (subject_id, started_at);

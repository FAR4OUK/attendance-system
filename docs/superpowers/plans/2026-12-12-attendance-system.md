# Attendance System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A free website where students prove they are in a practical session and teachers see each student's 12 weeks per subject.

**Architecture:** One Cloudflare Worker serves static pages and a JSON API, with all data in D1. Rules live in small pure functions under `src/shared/`, tested on their own; API routes under `src/routes/` enforce them on the server. Each task ends with a screen or endpoint that works.

**Tech Stack:** TypeScript, Cloudflare Workers + D1 (free plan), Hono, `@simplewebauthn/server` and `@simplewebauthn/browser`, `qrcode-generator`, `jsqr`, esbuild for browser scripts, Vitest 4.1 with `@cloudflare/vitest-pool-workers` (it does not yet support Vitest 5). Plain HTML and CSS, no front-end framework.

**Spec:** [the approved design](../specs/2026-12-12-attendance-design.md)

## Global Constraints

- Free to run: no paid APIs or services, nothing that needs a bought domain.
- Free plan limits apply, including 10 ms of server CPU per request.
- A demonstrator's required work is: start the session, show the code, end it.
- Every rule is enforced on the server, never only in the browser.
- The address is a `workers.dev` address, fixed before the first real sign-up.
- Website text is English. Names are stored and shown as written, including Arabic.
- Real names, IDs and class lists are never committed. Tests use invented data.
- Location coordinates are never stored, only distance and accuracy.
- Times are stored as UTC milliseconds. Weeks are computed in the `timezone` setting (default `Africa/Cairo`) and start on `week_start` (default Saturday).
- Every change by a teacher or admin writes a `change_log` row (who, what, when).

## Review Focus

1. A test or mistaken session marks a whole section absent: a teacher can delete a session during its week (Task 5).
2. IDs typed with Arabic digits (`١٢٣`) match the same ID in Western digits (Task 2).
3. A double tap, or two scans at once, records one attendance (Task 6).
4. The session ends while a student is mid-scan: rejected with "This session has ended" (Task 6).
5. A typed name starting with `=`, `+`, `-` or `@` cannot run as a formula in the exported file (Task 7).

## File structure

```text
src/index.ts            Worker entry, routing, error handling
src/env.ts              Env bindings: DB, ORIGIN, SECRET, SETUP_TOKEN
src/shared/             location.ts, ids.ts, classList.ts, qrToken.ts, weeks.ts, status.ts, csv.ts
src/routes/             auth.ts, admin.ts, sessions.ts, scan.ts, table.ts
src/db/                 one query file per route file
src/client/             browser TypeScript, bundled to public/js/
public/                 HTML pages and CSS
migrations/0001_init.sql
test/                   mirrors src/
```

## Data model (Task 2 creates it)

```sql
CREATE TABLE students (college_id TEXT PRIMARY KEY, name TEXT NOT NULL, section INTEGER);
CREATE TABLE accounts (id INTEGER PRIMARY KEY, college_id TEXT UNIQUE, name TEXT NOT NULL,
  section INTEGER, is_admin INTEGER NOT NULL DEFAULT 0, is_teacher INTEGER NOT NULL DEFAULT 0,
  password_salt TEXT, password_hash TEXT, created_at INTEGER NOT NULL);
CREATE TABLE passkeys (credential_id TEXT PRIMARY KEY, account_id INTEGER NOT NULL, public_key BLOB NOT NULL, counter INTEGER NOT NULL);
CREATE TABLE auth_tokens (token_hash TEXT PRIMARY KEY, kind TEXT NOT NULL, account_id INTEGER, data TEXT, expires_at INTEGER NOT NULL);
CREATE TABLE subjects (id INTEGER PRIMARY KEY, name TEXT NOT NULL, term_start TEXT NOT NULL);
CREATE TABLE subject_teachers (subject_id INTEGER, account_id INTEGER, PRIMARY KEY (subject_id, account_id));
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE sessions (id INTEGER PRIMARY KEY, subject_id INTEGER NOT NULL, section INTEGER NOT NULL,
  teacher_id INTEGER NOT NULL, started_at INTEGER NOT NULL, ended_at INTEGER);
CREATE TABLE attendance (id INTEGER PRIMARY KEY, session_id INTEGER NOT NULL, college_id TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('scan','teacher')), at INTEGER NOT NULL, distance_m INTEGER, accuracy_m INTEGER,
  ip_hash TEXT, ua_family TEXT, flags TEXT NOT NULL DEFAULT '', UNIQUE (session_id, college_id));
CREATE TABLE session_devices (session_id INTEGER, device_id TEXT, PRIMARY KEY (session_id, device_id));
CREATE TABLE overrides (subject_id INTEGER, college_id TEXT, week TEXT, value TEXT NOT NULL CHECK (value IN ('present','excused')),
  by_id INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (subject_id, college_id, week));
CREATE TABLE exemptions (subject_id INTEGER, college_id TEXT, by_id INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (subject_id, college_id));
CREATE TABLE change_log (id INTEGER PRIMARY KEY, by_id INTEGER NOT NULL, action TEXT NOT NULL, detail TEXT NOT NULL, at INTEGER NOT NULL);
```

---

### Task 1: Scaffold and lab location test

**Files:** Create `package.json`, `tsconfig.json`, `wrangler.jsonc`, `vitest.config.ts`, `src/index.ts`, `src/env.ts`, `src/shared/location.ts`, `src/client/location-test.ts`, `public/location-test.html`, `test/shared/location.test.ts`

**Interfaces (produces):**
- `distanceM(a: Point, b: Point): number`, where `Point = { lat: number; lon: number }`
- `decideLocation(distanceM: number, accuracyM: number, radiusM: number): 'accept' | 'accept_flag' | 'reject'`
- npm scripts: `test`, `build`, `dev`, `deploy`

- [ ] **Step 1: Failing tests**

```ts
it.each([
  [100, 50, 'accept'], [250, 200, 'accept'], [100, 201, 'accept_flag'], [100, 3000, 'accept_flag'],
  [400, 200, 'accept_flag'], [700, 500, 'accept_flag'], [700, 501, 'reject'], [400, 100, 'reject'],
])('distance %i accuracy %i is %s', (d, a, want) => expect(decideLocation(d, a, 250)).toBe(want));
it('measures one degree of latitude', () =>
  expect(distanceM({ lat: 30, lon: 31 }, { lat: 31, lon: 31 })).toBeCloseTo(111195, -2));
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL, functions not defined.
- [ ] **Step 3:** Implement both (haversine, Earth radius 6371000 m). Run `npm test`. Expected: PASS.
- [ ] **Step 4:** Build the test page. Buttons: **Set building point here** (kept in this browser only), **Test my location**, **Copy results**. It uses `enableHighAccuracy: true`, shows distance, accuracy, seconds taken and the verdict, and sends nothing to the server.
- [ ] **Step 5:** `npm run dev`, open `/location-test.html`, confirm a result appears. Commit.
- [ ] **Step 6 (owner):** create a free Cloudflare account and run `npx wrangler login`. Then `npm run deploy`.
- [ ] **Step 7 (owner): gate.** In each real lab, on several phones including an iPhone, set the point outside the building, then test inside. Also test once from a home. Record results in `docs/location-test-results.md`.

**Do not start Task 6 until these results show real lab readings pass and a home reading fails.** If they do not, change the radius and the 500 m limit, or go back to the design. Tasks 2 to 5 do not depend on the result.

### Task 2: Database and class list

**Files:** Create `migrations/0001_init.sql` (the data model above), `src/shared/ids.ts`, `src/shared/classList.ts`, `src/routes/admin.ts`, `src/db/admin.ts`, tests for both shared files

**Interfaces (produces):**
- `normaliseId(raw: string): string | null` (digits only after trimming and converting Arabic-Indic and Persian digits)
- `parseClassList(text: string): { students: { collegeId: string; name: string; section: number | null }[]; problems: { line: number; reason: string }[] }` for Markdown tables and CSV, with or without a section column
- `POST /api/admin/class-list/preview` and `/commit`, body `{ text: string }`

- [ ] **Step 1: Failing tests**

```ts
expect(normaliseId(' ١٢٣٤ ')).toBe('1234');
expect(normaliseId('12a4')).toBeNull();
const r = parseClassList('| ID | Name |\n|---|---|\n| 101 | علي حسن |\n| 101 | Other |\n| x | Bad |');
expect(r.students).toEqual([{ collegeId: '101', name: 'علي حسن', section: null }]);
expect(r.problems.map(p => p.line)).toEqual([4, 5]);
```

- [ ] **Step 2:** Run, see them fail, implement, run `npm test`. Expected: PASS.
- [ ] **Step 3:** Add the two endpoints. Commit saves in one batch, updates existing IDs and never deletes students. Admin access is enforced in Task 3.
- [ ] **Step 4:** `npx wrangler d1 migrations apply DB --local` succeeds. Commit.

### Task 3: Accounts and sign-in

**Files:** Create `src/routes/auth.ts`, `src/db/auth.ts`, `src/client/signup.ts`, `src/client/signin.ts`, their pages, `test/routes/auth.test.ts`

**Interfaces (produces):**
- `requireAccount(c, role?: 'admin' | 'teacher'): Promise<Account>`, where `Account = { id: number; collegeId: string | null; name: string; section: number | null; isAdmin: boolean; isTeacher: boolean }`
- `verifyPresence(c, account, proof: { assertion?: AuthenticationResponseJSON; passwordKey?: string; challengeToken: string }): Promise<boolean>`
- `POST /api/auth/lookup {collegeId}` → `{ name: string | null, taken: boolean }`
- `POST /api/auth/register/options|verify`, `POST /api/auth/login/options|verify`, `POST /api/auth/password/register|login`
- Cookies: `sid` (session) and `did` (device, 1 year), both HttpOnly, Secure, SameSite=Lax

Decisions:
- Passkeys: platform authenticator, resident key required, user verification required.
- Password is offered only when the browser has no platform authenticator. The browser derives a key with PBKDF2 (600,000 rounds); the server stores salted SHA-256 of that key, which fits the CPU limit.
- First admin: a form on `/setup` takes `SETUP_TOKEN` and works only while no admin exists.

- [ ] **Step 1: Failing tests:** lookup returns the listed name; a second registration for a taken ID gets 409; an unlisted ID registers with the typed name; `/api/admin/*` gets 401 signed out and 403 as a student; `/setup` fails once an admin exists; a challenge token cannot be used twice.
- [ ] **Step 2:** Implement until `npm test` passes.
- [ ] **Step 3:** In the browser pane, sign up with a virtual or password account and sign in again. Sign-up order: ID → "Is this you?" → section → passkey. Commit.

### Task 4: Admin setup

**Files:** Modify `src/routes/admin.ts`, `src/db/admin.ts`. Create `public/admin.html`, `src/client/admin.ts`, `test/routes/admin.test.ts`

**Interfaces (produces):**
- CRUD for `/api/admin/subjects` (`name`, `term_start` as `YYYY-MM-DD`) and each subject's teachers
- `POST /api/admin/invites {name, isAdmin}` → one-time `/invite/<token>` link, valid 7 days, registers a teacher passkey
- `PUT /api/admin/settings {timezone, week_start, lat, lon, radius_m}`, with a "use my location" button
- `POST /api/admin/reset {collegeId}` (admin or teacher) deletes the account and its passkeys, keeps attendance
- `PUT /api/students/:collegeId/section`, `GET /api/changes` (teachers and admins)

- [ ] **Step 1: Failing tests:** an invite works once; reset keeps attendance rows and frees the ID; reset, settings and section changes each add a `change_log` row; an admin who is not a teacher cannot reach `/api/table/*` write routes.
- [ ] **Step 2:** Implement with the screen until tests pass. Commit.

### Task 5: Sessions and the projector screen

**Files:** Create `src/shared/qrToken.ts`, `src/shared/weeks.ts`, `src/routes/sessions.ts`, `src/db/sessions.ts`, `public/teacher.html`, `public/screen.html`, their scripts and tests

**Interfaces (produces):**
- `makeQrToken(sessionId: number, nowMs: number, secret: string): Promise<string>` (changes every 10 s)
- `readQrToken(token: string, nowMs: number, secret: string): Promise<number | null>` (session id; null if older than 20 s or forged)
- `weekKey(ms: number, timezone: string, weekStart: number): string` → first day of that week, `YYYY-MM-DD`
- `isOpen(s: { started_at: number; ended_at: number | null }, nowMs: number): boolean` (closed after 30 minutes)
- `POST /api/sessions {subjectId, section}`, `POST /api/sessions/:id/end`, `DELETE /api/sessions/:id` (same week only), `GET /api/sessions/:id/live`, `DELETE /api/sessions/:id/attendance/:collegeId`, `POST /api/sessions/:id/name-check`
- `POST /api/screens` → `{ code }` shown on the lab computer; `POST /api/sessions/:id/screens {code}` attaches it

Decision: the teacher signs in on their own phone only. The lab computer opens `/screen`, shows a 6-digit code (single use, 10 minutes), and after pairing shows the QR, the count, the names and any name check. No sign-in is left on a shared computer.

- [ ] **Step 1: Failing tests:** token accepted at 19 s, rejected at 21 s and when altered; `weekKey` puts Friday 23:59 and Saturday 00:00 Cairo time in different weeks; a session is closed at 30 minutes; a teacher of another subject gets 403; deleting last week's session gets 409; name check returns at most 3 distinct present names.
- [ ] **Step 2:** Implement with both screens until tests pass. The screen polls every 3 seconds.
- [ ] **Step 3:** In the browser pane, pair a screen, start a session and watch the code change. Commit.

### Task 6: Scanning

**Files:** Create `src/routes/scan.ts`, `src/db/scan.ts`, `public/scan.html`, `src/client/scan.ts`, `test/routes/scan.test.ts`

**Interfaces (consumes):** `readQrToken`, `decideLocation`, `distanceM`, `verifyPresence`, `isOpen`

**Interfaces (produces):**
- The QR encodes `ORIGIN/scan#<token>`
- `POST /api/scan/start {token}` → `{ pass }`, signed, tied to session and `did`, valid 2 minutes
- `POST /api/scan/finish {pass, lat, lon, accuracy, proof}` → `{ ok, message, guest }`

- [ ] **Step 1: Failing tests:** a good scan records once; two concurrent finishes leave one row; a second account on the same `did` is refused; an expired pass, an ended session ("This session has ended"), a far location and a missing proof are each refused and record nothing; a different home section returns `guest: true`; two accounts with the same IP hash and browser family within 60 s are both flagged `one_phone`; a password account is flagged `password`; a vague location is flagged `vague_location`.
- [ ] **Step 2:** Implement. The unique keys decide the races. Coordinates are discarded after the distance is computed.
- [ ] **Step 3:** Build the scan page: sign-in if needed, location, fingerprint, result. Add the in-site camera scanner (`jsqr`) and the "open in Safari or Chrome" message for in-app browsers. Commit.
- [ ] **Step 4 (owner):** deploy and scan from a real iPhone and Android, including with precise location off (expect the retry message when far).

### Task 7: The subject table

**Files:** Create `src/shared/status.ts`, `src/shared/csv.ts`, `src/routes/table.ts`, `src/db/table.ts`, `public/table.html`, `public/me.html`, their scripts and tests

**Interfaces (produces):**
- `weekColumns(sessionStarts: number[], termStart: string, timezone: string, weekStart: number): string[]` (up to 12)
- `cellFor(x: { override: 'present' | 'excused' | null; attended: boolean; weekOver: boolean; section: number | null; sectionsHeld: number[] }): 'present' | 'excused' | 'absent' | 'blank'`
- `noticeFor(absences: number, exempt: boolean): 'none' | 'first' | 'second' | 'suspended' | 'exempt'`
- `toCsv(rows: string[][]): string` (UTF-8 with BOM so Arabic opens correctly)
- `GET /api/table/:subjectId`, `GET /api/table/:subjectId/export`, `GET /api/students/:collegeId/history`, `GET /api/me`
- `PUT|DELETE /api/table/:subjectId/override`, `PUT|DELETE /api/table/:subjectId/exempt`, `POST /api/sessions/:id/manual {collegeId}` (week of the session only), `POST /api/table/:subjectId/link {fromId, toId}`

Decisions: exempt always reads "Exempt" while absences stay counted. Linking moves the attendance to the listed student; if that student already has an account, the unlisted account is deleted, otherwise it takes the listed ID.

- [ ] **Step 1: Failing tests**

```ts
const base = { override: null, attended: false, weekOver: true, section: 2, sectionsHeld: [2] };
expect(cellFor(base)).toBe('absent');
expect(cellFor({ ...base, sectionsHeld: [3] })).toBe('blank');
expect(cellFor({ ...base, section: null, sectionsHeld: [3] })).toBe('absent');
expect(cellFor({ ...base, weekOver: false })).toBe('blank');
expect(cellFor({ ...base, attended: true, sectionsHeld: [3] })).toBe('present');
expect(cellFor({ ...base, override: 'excused' })).toBe('excused');
expect([2, 3, 4, 5].map(n => noticeFor(n, false))).toEqual(['none', 'first', 'second', 'suspended']);
expect(noticeFor(5, true)).toBe('exempt');
expect(toCsv([['=1+1', 'a,b']])).toBe('﻿\'=1+1,"a,b"\r\n');
```

Also: a week with no sessions takes no column; manual add after the week ends gets 409; unlinked IDs appear only under "Other students"; a student can read only their own `/api/me`.

- [ ] **Step 2:** Implement until tests pass.
- [ ] **Step 3:** Build the table (one tab per subject, details on tapping ✅, notices filter, student history) and the student's own page. Check in the browser pane at phone width. Commit.

### Task 8: Launch and pilot

**Files:** Create `docs/guide-teacher.md`, `docs/guide-student.md`, `docs/guide-admin.md`. Modify `README.md`

- [ ] **Step 1:** Each guide fits one page. The teacher guide is: open `/screen` on the lab computer, type the code on your phone, start, end.
- [ ] **Step 2:** `npm test` passes; deploy; set `SECRET`, `SETUP_TOKEN` and `ORIGIN` as secrets or variables, never in git.
- [ ] **Step 3 (owner):** fix the `workers.dev` address, run setup, upload the class list.
- [ ] **Step 4 (owner):** pilot one subject with one demonstrator for 2 to 3 weeks alongside a paper headcount, then add the other subjects.

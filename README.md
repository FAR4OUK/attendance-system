# Attendance system

A website that records attendance in practical sessions for university subjects. Each subject has its own student roster.

The teacher shows a changing QR code. Enrolled students scan it with their own phones and can attend another section of the same subject. Administrators import each subject's roster from a PDF or text list and review the records before saving.

**Status:** Cloudflare Worker and D1 configuration are in the repository. See the hosting guide for deployment verification and the real-device lab pilot.

## Start here
| You want to | Read |
|---|---|
| Understand the project and why it is built this way | [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md) |
| Put it online, step by step | [docs/HOSTING.md](docs/HOSTING.md) |
| Set it up as admin | [docs/guide-admin.md](docs/guide-admin.md) |
| Run a session as a teacher | [docs/guide-teacher.md](docs/guide-teacher.md) |
| Sign up and scan as a student | [docs/guide-student.md](docs/guide-student.md) |
| See what was built, decided and left open | [docs/BUILD-LOG.md](docs/BUILD-LOG.md) |
| See the proposed redesign (interactive design prototype) | [design/README.md](design/README.md) |

## Run it on your computer
You need [Node.js](https://nodejs.org) 22 or newer.

```powershell
npm install
```
```powershell
Copy-Item .dev.vars.example .dev.vars
```
```powershell
npx wrangler d1 migrations apply DB --local
```
```powershell
npm run dev
```

Then open <http://localhost:8787/setup>. The setup code is the `SETUP_TOKEN` line in `.dev.vars`.

Checks: `npm test` and `npm run typecheck`.

## What is where
```text
src/index.ts      the server's entry point
src/routes/       what each web address does (accounts, admin, sessions, scanning, tables)
src/db/           database queries
src/shared/       the rules: location, weeks, absences, QR codes, class list reading
src/client/       the code that runs in the browser
public/           the pages and their styling
migrations/       the database tables
test/             automated tests
docs/             documentation
```

## Privacy
Student names, IDs and class lists are private. They live only in the hosted database and are never committed to this repository.

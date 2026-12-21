# How it works

This is the full context for someone new to the project.

## The problem
- Practical sessions are divided by section. Each section has one session a week for each subject.
- A subject has several teachers, each running their own sessions.
- Students often attend another section's session.
- On paper lists, nobody can see one student's attendance across sections and teachers.

The second requirement matters as much as the first: **nobody should get attendance without being there**, for example while asleep at home.

## The people
- **Student:** signs up once, scans in each session, sees their own record.
- **Teacher (demonstrator):** starts a session, shows the code, ends it. Everything else is optional.
- **Admin:** sets up subjects, each subject's roster, teachers and the lab location. May be a student or a demonstrator.

## A session, step by step
1. The teacher picks a subject and section on their phone and presses Start.
2. The lab computer opens `/screen`, which shows a 6-digit code. The teacher types it, and the screen shows the QR code. Nobody signs in on the lab computer.
3. The code changes every 10 seconds and is accepted for up to 20.
4. A student scans it. The server immediately gives that phone a 2-minute pass.
5. The student allows location and unlocks with fingerprint, face or screen PIN.
6. The server checks enrollment in the session's subject and records the attendance.
7. The session closes when the teacher ends it, or after 30 minutes.

## The anti-cheating layers
| Trick | What stops or limits it |
|---|---|
| Sending a screenshot of the code to someone at home | The code expires in seconds |
| Live video of the code to someone at home | Location check |
| Texting your password to a friend | No passwords: sign-in is the phone's own unlock, asked on every scan |
| One phone scanning for two people | One scan per browser per session (a private tab gets around it), and a "may be one phone" warning |
| Creating an account with someone else's ID | The real owner finds it taken and a teacher resets it |
| Typing many IDs to collect students' names | One connection may try 40 different IDs an hour, and a registered student's name is never shown. This slows collecting down; changing connection starts a new count |
| Anything else | Optional name check: the screen shows 3 names to call out |

**What it does not stop:** a student who sets up their account on a friend's phone in advance, fake location apps, scanning and then leaving, and signing up with the agreement of a student who never signs up. A website cannot fully prevent these without a person looking.

**Phones without passkeys** (old phones) use a password. Their scans carry a warning.

## Location rule
The admin saves the lab building's position and a radius (250 m to start). On a scan:

| What the phone reports | Result |
|---|---|
| Inside the radius | Accepted. Flagged if the phone is unsure by more than 200 m |
| Outside, but its error range reaches the radius and the error is 500 m or less | Accepted and flagged |
| Anything else, or no location | Rejected |

Only the distance and accuracy are saved, never the coordinates.

**This rule has not been tested in the real labs yet.** There is no Wi-Fi there, and phone location indoors can be poor. Test it first at `/location-test`.

## The table
- One tab per subject, with its own enrolled students and up to 12 week columns.
- A column is a week in which the subject had at least one session, so holidays take none.
- Present (double ring, P): attended any session of the subject that week. Absent (square, A): the week is over and the student's section had a session. Excused (diamond, E). A dotted circle means not decided. The downloaded CSV writes present, absent and excused as words, and leaves undecided cells empty.
- Notices by absences: 3 first notice, 4 second notice, 5 or more suspended. A teacher can mark a student exempt in one subject.
- A teacher of the subject can mark a week present or excused, remove a scan, or add a student by hand during the week of the session.
- Existing attendance without a roster match is kept for reconciliation within that subject.
- Every teacher can view every subject. Only its own teachers can change it.
- Every change by a teacher or admin is written to a change log.

## How it looks
The idea is a paper attendance register turned into a phone tool: ruled lines, ballpoint-blue ink, and a stamp for every attendance. Each state of a week has its own shape and letter (double ring P, square A, diamond E, dotted circle), so nothing depends on colour.

- **Light and dark:** the site follows the phone's setting. A switch on every page (Device, Light, Dark) overrides it and is remembered in that browser.
- **Design canvas:** <https://claude.ai/artifact/Y4YESUzmgc3SfHjhWppHPJ> (private to its owner until shared).
- **Fonts:** IBM Plex Sans Arabic and IBM Plex Mono, served by the site itself (copied into `public/fonts/` by the build).
- **Colours:** the tokens at the top of `public/style.css`. The dark set appears twice (the switch and the device setting): keep them the same.

## Technology
- **One Cloudflare Worker** serves the pages and the API (`src/`), using the Hono library.
- **Cloudflare D1** (a SQLite database) holds the data. Tables are in `migrations/0001_init.sql`.
- **Passkeys** through the SimpleWebAuthn library.
- **Browser code** is plain TypeScript and HTML, bundled by esbuild into `public/js/`.
- **Tests** use Vitest inside a local copy of Cloudflare's runtime, with a software passkey so sign-in is really verified.

### Things to know before changing the code
- The free plan allows **about 50 database queries per request**. Load data in bulk, never in a loop. `test/routes/limits.test.ts` checks this.
- The free plan allows **10 ms of server CPU per request**. That is why password stretching happens on the phone, and why the full table is worked out in the teacher's browser (`src/shared/table.ts`).
- Every rule is enforced on the server. The browser is never trusted for permissions.
- Put names on a page as text, never as HTML.
- The website address must never change once people have signed up: passkeys are tied to it.
- Weeks are worked out in the time zone set in Setup (default `Africa/Cairo`), starting Saturday by default.

## Cost and limits
Free. One year group is far below the free limits (100,000 requests a day, and in D1 5 million rows read and 100,000 written a day). See Cloudflare's [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) and [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/).

## Not included
Other year groups, a phone app, grades, and an archive of past graduation projects (considered first, and set aside because of storage and because the old projects are hard to get).

## More detail
- [The approved design](superpowers/specs/2026-12-12-attendance-design.md)
- [The build plan](superpowers/plans/2026-12-12-attendance-system.md)
- [The first description of the project](context.md) and [the anti-cheating review](anti-cheating-review.md), both earlier than the design

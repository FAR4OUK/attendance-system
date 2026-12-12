# Attendance system: design

Status: approved by the owner on 2026-12-12. Where this differs from [context.md](../../context.md) or [the anti-cheating review](../../anti-cheating-review.md), this document wins.

## Why
Practical sessions are taken on paper. Students often attend another section's session, so nobody can see one student's attendance across sections and teachers. This website records each attendance against the student, and makes it hard to get attendance without being there.

## Goals
- One table per subject showing each student's 12 weeks, whoever taught the session.
- A student at home does not get attendance through ordinary tricks.
- **A demonstrator only has to start the session, show the code and end it.** Everything else is optional.
- Free to run, at most about 1 USD a year, with no paid APIs.

## Not included
Other year groups, a native app, grades, and the graduation project archive.

## Approaches considered
| Approach | For | Against |
|---|---|---|
| **Website, students scan a rotating QR (chosen)** | Almost no teacher work, works on iPhone and Android | A planned cheat can get through |
| Teacher scans each student's personal QR | Stops remote scanning | Too much teacher work |
| Phone app | Could detect fake location on Android | iPhone needs a paid developer account (about 99 USD a year) |

Accounts need **no teacher confirmation**, because demonstrators are unlikely to do it.

## Roles
- **Student:** signs up, scans, sees their own attendance.
- **Teacher:** runs sessions for their subjects, can view any student's history.
- **Admin:** sets up once: class list, subjects, teachers, term start, building location and radius. Also resets accounts.

## Setup and accounts
- **Class list:** the admin uploads it as Markdown or CSV (converted from the PDF) with ID and name. A section column is optional. A preview shows problems (duplicate IDs, missing fields) before saving. It is never committed to git.
- **Teachers:** the admin sends each one an invite link.
- **Sign in:** passkeys, unlocked by the phone's own fingerprint, face or screen PIN. The site cannot force which one. A phone that cannot make a passkey gets a password instead, and that account's scans carry a warning.
- **Student sign-up:** enter the ID, see the matching name, confirm, set up fingerprint or face. One account per ID.
- **ID not on the list:** the student types a name and the account is marked "Other". Their scans appear in an "Other students" tab, visible to all teachers of the subject, who may link them to the right student. Unlinked scans count for nobody.
- **ID already taken, or a lost passkey:** a teacher or the admin checks the student's college card and resets the account, and the student signs up again. A new phone on the same Apple or Google account usually keeps the passkey. Attendance records belong to the ID and are kept.

## A session
1. The teacher picks subject and section and starts. The screen shows a QR code that changes every 10 seconds, plus a live count and list.
2. The student scans with the phone camera, or with a scan button inside the site. If the link opens in an app's built-in browser, the page asks the student to open it in Safari or Chrome. The server accepts a code up to 20 seconds old, then gives the student 2 minutes to finish.
3. The student allows location and confirms with fingerprint or face, on every scan.
4. The server checks that the session is open, the phone is inside the radius, this browser has not already been used in this session (a soft block: a private tab gets around it) and this student is not already recorded.
5. The session closes when the teacher ends it, or by itself after 30 minutes.

Guests are tagged automatically when their home section differs from the session's.

**Location.** The point is set once by the admin at the lab building, with a 250 m radius to start, to be tested in the real labs. A reported point inside the radius is accepted, and flagged if the phone says it is inaccurate by more than 200 m. A point outside is still accepted, with a flag, if its error range reaches the radius and the error is 500 m or less. Anything else, or no location, is rejected with a message to turn on precise location and retry. **Phone location indoors without Wi-Fi may be poor, so the first build step is a test page tried in the real labs.** These numbers follow from that test. Only the distance and accuracy are stored, not the coordinates.

**Warnings.** Two accounts scanning from the same network address and same kind of browser within a minute are marked "may be one phone". It is a hint only, since mobile networks share addresses.

**Optional name check.** A button shows 3 random names from the live list for the teacher to call out and remove anyone missing.

**When scanning fails.** The teacher ticks the student's name in the app, until the end of that week. These entries are marked "added by teacher". This replaces the Excel upload.

## The subject table
- One tab per subject. Rows are students, columns are 12 weeks.
- A column is a week in which at least one session of that subject ran, so holidays use no column.
- ✅ attended any session of the subject that week. ❌ absent: the week is over and the student's home section had a session. A student whose section is not known yet, for example one who never signed up, is absent if any session of the subject ran that week. 🟡 excused. Blank: not yet decided, or no session for that section.
- Clicking a ✅ shows time, section, teacher, guest, added by teacher and any warnings.
- Notices by absences: 0-2 none, 3 first notice, 4 second notice, 5 or more suspended. Suspended students can still scan. A filter shows only students with notices.
- A teacher of the subject can change a cell to present or excused, remove an entry, or mark a student exempt from suspension for that subject. The system records who and when. No reason is asked.
- Export each subject to a spreadsheet file (CSV).

## How it is built
- One Cloudflare Worker serving the website and API, with a D1 database, on the free plan and a free `workers.dev` address. The address is fixed before the first sign-up, because passkeys stop working if it changes.
- Free limits are far above one year group: 100,000 requests a day, and in D1 5 million rows read and 100,000 written a day with 500 MB per database. ([Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/))
- QR codes are signed and checked on the server. Every rule is enforced on the server, not in the browser.
- The website is in English. Names appear as written in the class list, including Arabic.

## What it does not stop
- A student who sets up their account on a friend's phone in advance.
- Fake location apps.
- Scanning and then leaving.
- A friend who signs up with the ID of someone who never signs up, with that student's agreement.

The optional name check catches some of these.

## Success
A demonstrator runs a session with no help, a student at home is rejected, and one subject's pilot matches a paper headcount for a few weeks before the rest join.

## Confirmed by the owner
- There is no Wi-Fi in the labs, but there is mobile signal and students have data.
- The labs have a projector or screen connected to a computer. The QR code is shown there.
- The class list has name and ID only, no sections.
- The admin is the owner (a student) or a demonstrator.

## Choices made for you (correct any)
- Students pick their section at sign-up. A teacher or the admin can correct it.
- The admin role can be given to more than one person. It covers setup and account resets, not editing attendance. Every reset and setup change is logged where teachers can see it, because the admin may be a student. Whoever maintains the site can still reach the database directly.
- Weeks start on Saturday. This is a setting.
- The ticking of names replaces the Excel upload.
- Sessions close by themselves after 30 minutes.
- All teachers of a subject see its "Other students".

## Left to the builder
Screen layout, database tables, libraries and code structure.

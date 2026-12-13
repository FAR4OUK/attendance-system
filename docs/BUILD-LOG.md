# Build log

What was built, what was decided along the way, and what is still open. Written on 2026-12-12.

## How it was built
1. The owner described the project ([context.md](context.md)).
2. A red-team pass looked for ways to cheat ([anti-cheating-review.md](anti-cheating-review.md)).
3. A design was agreed and approved by the owner ([design](superpowers/specs/2026-12-12-attendance-design.md)).
4. A build plan of eight tasks was accepted ([plan](superpowers/plans/2026-12-12-attendance-system.md)).
5. An AI assistant (Claude Code) wrote the code, writing each test before the code it checks.
6. A second, fresh AI reviewer read the whole build. What it found is below.

## State
| | |
|---|---|
| Automated tests | All pass (`npm test`), type check passes |
| Tried in a browser on a computer | Sessions, lab screen, password sign-up, a scan with a made-up location, student page, table, setup |
| Hosted online | **No** |
| Tried on a real iPhone or Android phone | **No** |
| Location tried inside the real labs | **No** |

**Publishing was attempted and stopped:** this computer is not signed in to Cloudflare or GitHub, and creating accounts or entering passwords is the owner's to do. Follow [HOSTING.md](HOSTING.md).

## What the review found and what was done
| Found | Fix |
|---|---|
| The table pages needed far more server time than the free plan allows (seconds, limit 10 ms) | The server now only reads the records; the teacher's browser works out the table |
| A mistaken session could not be deleted once its absences appeared | Sessions can be deleted in any week, from the table |
| A lab screen stayed on a closed session for up to 2 hours | It shows a new code a minute after the session closes |
| A forgotten lab screen kept using the free request allowance | It stops after 30 minutes and waits for a tap |
| A double tap on the record button failed the scan | The second tap is ignored |
| iPhone might refuse the unlock prompt if location was slow | The prompt now follows the tap at once. **Still needs a real iPhone** |
| Invisible marks in Arabic text could reject class list lines | They are removed |
| Searching with Arabic digits found nothing | It does now |
| A semicolon in a typed name could start a new cell in the export | Such text is quoted |

## Decisions taken while building
Each was made without asking the owner. The last column is what it costs if the decision was wrong.

| Decision | Why | If wrong |
|---|---|---|
| Built scanning before the lab location test | Owner asked to go straight to building. **The test now comes before launch** | The location step is reworked |
| Sign-up links are `/signup#invite=…` | The secret part stays out of server logs | Nothing |
| Password sign-in is for students only | Teachers have no ID to sign in with | A teacher with a very old phone needs another device |
| 10 wrong passwords pause that ID for 15 minutes | Stops guessing | Someone can lock a classmate out for 15 minutes |
| Resetting a teacher keeps their account and gives a new link | Past sessions keep their name | The only admin losing their phone needs a command (in HOSTING.md) |
| Students can never be made teachers | A student admin should not edit attendance | A student admin could still invite a made-up teacher; the change log shows it |
| Teachers can also show the QR on their own phone | Covers a broken lab screen | Nothing |
| Deleting a session or a scan is logged | Every teacher change is recorded | Nothing |
| Every teacher and the admin can view all subjects | Teachers need a student's whole history | Only subject teachers can change anything |
| A subject's teacher can delete its sessions from any week | Mistakes show up late | A real session can be wiped later, with no undo; it is in the change log |
| Scanning twice is answered "recorded" | A retry after a lost reply must not fail | Nothing |
| A newer testing tool than planned (`@cloudflare/vitest-plugin`) | The planned one is renamed and no longer updated | Nothing |
| Warnings from development tools left in place | Nothing that runs online is affected (`npm audit --omit=dev` is clean) | Revisit when updating tools |

## Redesign (2026-12-13)
Asked for by the owner: a design in Claude Design, planned by one AI model (Opus) and carried out by another (Sonnet), with dark and light mode.

- Six screens in both themes are on the [design canvas](https://claude.ai/artifact/Y4YESUzmgc3SfHjhWppHPJ), and the pages were restyled to match.
- Looked at in a browser here: home, setup, teacher session, lab screen, tables with the details panel, the success stamp. **Not looked at on a real phone or projector.**
- Differences from the canvas: none intended in layout; the stamp shrinks into place but does not fade, so it can never be invisible.

A second check the same day tried every screen at phone and projector sizes. Fixed: the lab screen grew a long scrollbar with a big section; signed-out and empty pages showed the key of marks; the history panel ran two phrases together.

**Sign-up limit** (asked for by the owner): one connection may try 40 different IDs an hour, and a registered student's name is never returned. Counting different IDs means a student retrying their own uses one. If honest students are refused, raise `MAX_IDS` in `src/routes/auth.ts`. Someone who changes connection gets a new count, so names of students not yet registered can still be collected slowly.

## Known and left as they are
**Small**
- A scan arriving in the same instant a session is ended or deleted can still be saved.
- A student already recorded who scans again after the end is told the session has ended.
- A teacher with technical skill can add meaningless lines to the change log through one setup address.

**By design**
- Fake location apps, setting up on a friend's phone in advance, scanning then leaving, and signing up with a willing student's ID are not stopped.
- A private browser tab gets around the one-phone check.
- The "may be one phone" warning can be wrong on mobile data.
- Uploading a class list adds and updates, never removes (see HOSTING.md to remove an entry).
- There is no button to remove a teacher: reset their sign-in without sending the new link, and untick their subjects.
- Linking an unknown ID to a listed student moves their attendance in every subject.

## Not yet proven
- Fingerprint and face sign-in on real phones.
- The in-site camera scanner.
- Location accuracy indoors with no Wi-Fi.
- Server time on Cloudflare itself (measured on a computer only).
- The real class list, after converting it from PDF.

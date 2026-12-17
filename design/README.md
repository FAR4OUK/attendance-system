# Attendance redesign — design prototype

An interactive design prototype for the Attendance System (Faculty of Agriculture, Ain Shams University). It shows the proposed redesign of every flow in the app at the repo root. **It is a design reference, not the production app**: it has no backend, uses fictional records only, and does not change the Worker in `../src`.

Built with React 19, Vite, Tailwind CSS v4, `lucide-react` icons and `qrcode.react`.

## Run it

```sh
cd design
pnpm install
pnpm dev        # http://localhost:8443 (or $PORT)
pnpm build      # static build in design/dist
```

Use the sidebar to move between pages. Light / Dark / Auto is at the bottom of the sidebar.

## Pages

| # | Page | What it shows |
|---|---|---|
| 00 | Directions | The two explored directions (A Ledger, B Field). **B Field was chosen** and applied everywhere else. |
| 01 | Sign-in & setup | Passkey sign-in, password fallback, student registration, teacher invite, first-admin setup (token never shown after submit). |
| 02 | Signed-in home | Student, teacher, and student + admin homes (phone and desktop). |
| 03 | Mobile check-in | Permission, camera, confirm, location, receipt, and six recovery states. |
| 04 | My attendance | Subjects, week-by-week list, history, first-use and empty states. |
| 05 | Sessions & projector | Start, six-digit pairing, live session, end confirmation; full-screen projector states. |
| 06 | Attendance register | Desktop table with in-context editing and record drawer; mobile drill-down. |
| 07 | Admin & roster import | Subjects, teachers, and the four-step PDF roster import with every state. |
| 08 | Campus location | Save vs. test, kept visibly separate. |
| 09 | Prototype journeys | Three clickable journeys: student check-in, teacher + projector, admin import. |
| 10 | Handoff | What already exists, what needs frontend changes, what needs new backend behaviour. |

## Where things live

```text
src/App.tsx              page sidebar and theme switch
src/theme.tsx            Light / Dark / Auto, persisted, applied to <html data-theme>
src/index.css            colour tokens (light + dark), fonts, keyframes
src/data.ts              fictional subjects, students, weeks, import rows
src/ui.tsx               shared primitives: Id, Ar, Mark, StatusPill, Btn, Field, Phone/Desktop frames
src/product/shell.tsx    BottomNav, TopBar, Sheet, StaffShell, ThemeToggle
src/product/Auth.tsx     sign-in, register, teacher invite, first admin
src/product/Home.tsx     student / dual-role / teacher phone homes
src/product/StaffHome.tsx desktop homes
src/product/CheckIn.tsx  the check-in state machine and all result screens
src/product/MyAttendance.tsx
src/product/Teacher.tsx  TeacherSession and Projector
src/product/Register.tsx RegisterDesktop and RegisterMobile
src/product/Admin.tsx    AdminDesktop, ImportFlow, CampusLocation, MapPreview
src/pages/               the canvas pages that lay out frames and handoff notes
```

Each product screen is a self-contained component with an `initial` (or `step`) prop, so a single state can be rendered on its own or clicked through.

## Rules to keep when implementing this in the real app

- Keep the existing passkey, enrollment and attendance rules exactly as they are in `../src`.
- Each subject has its own roster. One student account works across subjects. A student enrolled in a subject may attend any section of that subject.
- Nothing is recorded before the student is signed in and confirms.
- Every check-in result must say clearly whether attendance was recorded. Only "Attendance recorded" is green.
- Student IDs are shown left to right in a mono face (`<bdi dir="ltr">`) so leading zeros stay visible. Arabic names are isolated right to left (`<bdi dir="rtl" lang="ar">`).
- Status is never colour-only: Present ✓, Absent ✕, Excused (shield), Pending (dashed clock), always with a word.
- Touch targets at least 44 px; visible focus ring in both themes.
- Never commit real student data. The repo's `.gitignore` blocks rosters, CSVs and PDFs.

The Handoff page (10) lists, per area, what exists today, what is frontend-only, and what needs new backend behaviour.

## Decisions made after the prototype (not yet drawn)

1. **Sign in before scanning.** The "Scan a lab QR" shortcut on the sign-in screen should ask the student to sign in first, then open the camera, because codes expire within seconds. Exception: if the student opened the site by scanning the projector with their phone's own camera, keep the scanned code, ask them to sign in, then go to confirm if the code is still valid, otherwise show the existing "code expired — scan again" screen.
2. **Date absences by week, not by day.** An absence means no check-in at any section that week, so show the week range (e.g. "Week 3 · 14–20 Feb") with "No check-in this week". When the student's own section held a session, add "Section 2 met Sat 14 Feb". Present rows show the actual check-in time; Excused rows show when the change was made. The prototype currently shows a single Saturday per week and should be updated.

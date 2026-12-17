import { Phone, Desktop, Section, Row, Notes, Mini, FrameLabel } from '../ui'
import { SignIn, Register, TeacherInvite, FirstAdmin } from '../product/Auth'
import { StudentHome, DualHome, TeacherHome } from '../product/Home'
import CheckIn from '../product/CheckIn'
import MyAttendance from '../product/MyAttendance'
import { TeacherSession, Projector } from '../product/Teacher'
import { RegisterDesktop, RegisterMobile } from '../product/Register'
import { AdminDesktop, CampusLocation } from '../product/Admin'
import { StaffHome } from '../product/StaffHome'
import { StaffShell } from '../product/shell'

export function SignInPage() {
  return (
    <Section kicker="01 · Sign-in and account setup" title="Passkey first, password as a fallback" intro="Student flows at 390 px. The password option stays one tap away for phones without passkeys, exactly as the current app allows.">
      <Row>
        <Phone label="Sign in · passkey"><SignIn /></Phone>
        <Phone label="Sign in · password fallback · dark" theme="dark"><SignIn passwordOpen /></Phone>
        <Phone label="Sign in · cancelled passkey"><SignIn error="Sign-in was cancelled. Please try again." /></Phone>
        <Notes items={[
          ['exists', 'Passkey sign-in, password fallback (PBKDF2 key), "New here?" link, scan and projector shortcuts.'],
          ['frontend', 'New layout and hero; passkey error shown inline instead of a bare alert line.'],
        ]} />
      </Row>
      <Row>
        <Phone label="Register · 1 · college ID"><Register /></Phone>
        <Phone label="Register · 2 · found on roster"><Register step="details" /></Phone>
        <Phone label="Teacher invite acceptance"><TeacherInvite /></Phone>
        <Notes items={[
          ['exists', 'ID lookup against rosters, name + section, passkey or password, teacher invite link that creates a passkey.'],
          ['frontend', 'Two-step progress, roster match card showing Arabic name and ID, invite card naming the person and role.'],
          ['backend', 'Invite card needs the invited name and roles returned by the invite lookup (if not already exposed).'],
        ]} />
      </Row>
      <Row>
        <Phone label="First admin · setup form"><FirstAdmin /></Phone>
        <Phone label="First admin · created · token cleared" theme="dark"><FirstAdmin done /></Phone>
        <Notes items={[
          ['exists', 'One-time setup code, name, optional college ID, administrator passkey.'],
          ['frontend', 'Own screen with a one-time badge. Token field is a password input with autocomplete off; it is cleared from state on submit and never rendered afterwards.'],
        ]} />
      </Row>
    </Section>
  )
}

export function HomePage() {
  return (
    <Section kicker="02 · Signed-in home" title="Each role sees what it can do — check-in stays on top" intro="Content is real product data: latest recorded attendance, enrolled subjects with absence counts, live and recent sessions. No invented schedules or charts.">
      <Row>
        <Phone label="Student"><StudentHome /></Phone>
        <Phone label="Student + admin · My attendance"><DualHome /></Phone>
        <Phone label="Student + admin · Staff tools · dark" theme="dark"><DualHome initialTab="staff" /></Phone>
        <Notes items={[
          ['exists', 'Role-based home: student check-in + My attendance; staff links filtered by isTeacher / isAdmin.'],
          ['frontend', 'Scan action floats above the tabs so it stays prominent in both views. Tab panels stay mounted, so switching keeps scroll and selections.'],
          ['backend', '"Latest recorded" and per-subject absence counts on the home need a lightweight summary endpoint (or reuse /me data).'],
          ['frontend', '"Pick up where you left off" stores the last staff location locally (no backend).'],
        ]} />
      </Row>
      <Row>
        <Phone label="Teacher · live session"><TeacherHome /></Phone>
        <Phone label="Teacher · no live session · dark" theme="dark"><TeacherHome live={false} /></Phone>
        <Notes items={[
          ['exists', 'Teacher start form and "This week" session list.'],
          ['frontend', 'Resume card for an open session with count and projector status.'],
          ['backend', 'Expose the teacher\u2019s currently open session (if any) on sign-in so the home can offer Resume.'],
        ]} />
      </Row>
      <Row>
        <Desktop label="Student + admin · desktop 1440"><StaffHome /></Desktop>
      </Row>
      <Row>
        <Mini label="Teacher + admin · desktop · dark"><Desktop theme="dark"><StaffHome roles="teacher-admin" /></Desktop></Mini>
      </Row>
    </Section>
  )
}

export function CheckInPage() {
  return (
    <Section kicker="03 · Mobile check-in" title="Scan, confirm, share location — then a clear answer" intro={<>Every result opens with a status badge that answers one question: <strong>was my attendance recorded?</strong> Green "Attendance recorded" means stop. Red "Not recorded" always comes with one primary next action; when that action is to scan again, the button says so.</>}>
      <Row>
        <Phone label="1 · Camera permission"><CheckIn initial="permission" /></Phone>
        <Phone label="2 · Camera" dark><CheckIn initial="camera" /></Phone>
        <Phone label="3 · Confirm identity"><CheckIn initial="confirm" /></Phone>
        <Phone label="4 · Checking location"><CheckIn initial="locating" outcome="success" /></Phone>
      </Row>
      <Row>
        <Phone label="5 · Recorded receipt"><CheckIn initial="success" /></Phone>
        <Phone label="5 · Recorded receipt · dark" theme="dark"><CheckIn initial="success" /></Phone>
        <Phone label="Already recorded (duplicate)"><CheckIn initial="duplicate" /></Phone>
        <Notes items={[
          ['exists', 'Scanner, passkey or password confirmation, location check (checked not stored), "P" stamp result, link to My attendance.'],
          ['frontend', 'Three-step indicator, identity card with Arabic name + ID, cross-section notice, receipt with subject, section, time and week.'],
          ['backend', 'Result payload should include subject, section, week and timestamp for the receipt, and a distinct "already recorded" response with the original time.'],
        ]} />
      </Row>
      <div className="flex flex-col gap-2">
        <FrameLabel label="Recovery" note="Each error has one primary action. Amber/red badge = not recorded. Only the duplicate screen is green." />
      </div>
      <Row>
        <Phone label="Camera blocked"><CheckIn initial="blocked" /></Phone>
        <Phone label="QR expired → scan again"><CheckIn initial="expired" /></Phone>
        <Phone label="Outside campus area"><CheckIn initial="outside" /></Phone>
      </Row>
      <Row>
        <Phone label="Not enrolled in this subject"><CheckIn initial="not-enrolled" /></Phone>
        <Phone label="Network interrupted → retry" theme="dark"><CheckIn initial="network" /></Phone>
        <Notes items={[
          ['exists', 'Server rejects expired tokens, out-of-radius locations, non-enrolled students and duplicates; messages are plain error strings today.'],
          ['backend', 'Return machine-readable error codes (expired, outside, not_enrolled, duplicate) plus distance/accuracy for "outside" and the subject name for "not enrolled".'],
          ['frontend', 'Map codes to these screens. Network retry re-sends the same signed scan while it is valid; a countdown shows when a rescan is needed.'],
        ]} />
      </Row>
    </Section>
  )
}

export function MyAttendancePage() {
  return (
    <Section kicker="04 · My attendance" title="Absences up front, weeks as a list — not a wide grid" intro="Statuses always pair colour with an icon and a word: ✓ Present, ✕ Absent, shield Excused, dashed-clock Pending.">
      <Row>
        <Phone label="Subjects overview"><MyAttendance /></Phone>
        <Phone label="Subject · week by week"><MyAttendance initial="subject" /></Phone>
        <Phone label="Check-in history · dark" theme="dark"><MyAttendance initial="history" /></Phone>
      </Row>
      <Row>
        <Phone label="First use · enrolled, nothing yet"><MyAttendance initial="first-use" /></Phone>
        <Phone label="Empty · on no roster"><MyAttendance initial="empty" /></Phone>
        <Notes items={[
          ['exists', '/me lists subjects with P/A/E/blank marks per week and a key.'],
          ['frontend', 'Vertical week list, status counts, cross-section and manual-entry tags, first-use guide and empty state with the student ID.'],
          ['backend', 'History needs per-check-in time, section and method (scan vs. teacher-added) in the /me response.'],
        ]} />
      </Row>
    </Section>
  )
}

export function TeacherPage() {
  return (
    <Section kicker="05 · Teacher sessions and projector" title="Start, pair with six digits, run the room" intro="The teacher drives everything from a phone. The projector is a separate full-screen page that only shows what the room needs.">
      <Row>
        <Phone label="1 · Pick subject and section"><TeacherSession step="start" /></Phone>
        <Phone label="2 · Pair projector"><TeacherSession step="pair" /></Phone>
        <Phone label="3 · Live · manual attendance"><TeacherSession step="live" /></Phone>
        <Phone label="4 · Confirm end"><TeacherSession step="end-confirm" /></Phone>
      </Row>
      <Row>
        <Phone label="Live · projector disconnected · dark" theme="dark"><TeacherSession step="live" projector="disconnected" /></Phone>
        <Phone label="Ended"><TeacherSession step="ended" /></Phone>
        <Notes items={[
          ['exists', 'Start form, /screen pairing code, "Show QR here", live count, name check, manual add by name or ID, end and delete session.'],
          ['frontend', 'Numeric keypad pairing, projector status chip, eligible-only suggestions, cross-section tags, end confirmation sheet.'],
          ['backend', 'Push projector connected/disconnected state to the teacher view (e.g. heartbeat over the existing channel).'],
        ]} />
      </Row>
      <div id="projector" className="flex flex-col gap-6">
        <Desktop label="Projector · connected · rotating QR" height={810} url="attendance.practical-asu.workers.dev/screen"><Projector state="connected" /></Desktop>
        <Row className="gap-6">
          <Mini label="Projector · waiting for pairing"><Desktop height={810} url="…/screen"><Projector state="waiting" /></Desktop></Mini>
          <Mini label="Projector · disconnected"><Desktop height={810} url="…/screen"><Projector state="disconnected" /></Desktop></Mini>
          <Mini label="Projector · session ended"><Desktop height={810} url="…/screen"><Projector state="ended" /></Desktop></Mini>
        </Row>
      </div>
    </Section>
  )
}

export function RegisterPage() {
  return (
    <Section kicker="06 · Staff attendance register" title="Dense on desktop, drill-down on phones" intro="Subject and term come first. While editing, the row and week column stay highlighted and the editor repeats both, so context never scrolls away.">
      <Desktop label="Desktop · editing week 5 in context"><RegisterDesktop edit={{ row: '0021437', week: 4 }} /></Desktop>
      <Desktop label="Desktop · student record drawer · dark" theme="dark"><RegisterDesktop drawer="0021437" /></Desktop>
      <Row>
        <Mini label="Read-only for non-teaching admin"><Desktop><RegisterDesktop readOnly roles="student-admin" /></Desktop></Mini>
        <Notes items={[
          ['exists', 'Subject tabs, search, notices filter, CSV download, edit for the subject\u2019s teachers, read-only for others, warning corner for absences.'],
          ['frontend', 'Subject + term selectors, sticky ID/name columns, highlighted current week, in-cell editor with reason, student record drawer.'],
          ['backend', 'Term filter and per-edit reason in the change log, if not already stored.'],
        ]} />
      </Row>
      <Row>
        <Phone label="Narrow staff · roster list"><RegisterMobile /></Phone>
        <Phone label="Narrow staff · student"><RegisterMobile initial="student" /></Phone>
        <Phone label="Narrow staff · edit with context · dark" theme="dark"><RegisterMobile initial="edit" /></Phone>
      </Row>
    </Section>
  )
}

export function AdminPage() {
  return (
    <Section kicker="07 · Admin setup and roster import" title="Subject first, then the PDF, then a careful review" intro="IDs are shown left to right in a mono face so leading zeros are obvious. Arabic names are isolated right to left at a larger size, with optional visible spaces so doubled spacing stands out.">
      <Desktop label="Review · flagged rows · show spaces on"><AdminDesktop importStep="review" /></Desktop>
      <Row className="gap-6">
        <Mini label="1 · Choose subject"><Desktop><AdminDesktop importStep="subject" /></Desktop></Mini>
        <Mini label="1 · Missing subject"><Desktop><AdminDesktop importStep="missing-subject" /></Desktop></Mini>
        <Mini label="2 · Upload PDF"><Desktop><AdminDesktop importStep="upload" /></Desktop></Mini>
      </Row>
      <Row className="gap-6">
        <Mini label="2 · Reading"><Desktop><AdminDesktop importStep="reading" /></Desktop></Mini>
        <Mini label="2 · Unreadable PDF"><Desktop><AdminDesktop importStep="unreadable" /></Desktop></Mini>
        <Mini label="4 · Confirm save · names subject and count"><Desktop><AdminDesktop importStep="confirm" /></Desktop></Mini>
      </Row>
      <Row className="gap-6">
        <Mini label="Saved · success · dark"><Desktop theme="dark"><AdminDesktop importStep="saved" /></Desktop></Mini>
        <Mini label="Subjects section"><Desktop><AdminDesktop tab="subjects" /></Desktop></Mini>
        <Mini label="Teachers section"><Desktop><AdminDesktop tab="teachers" /></Desktop></Mini>
      </Row>
      <Notes items={[
        ['exists', 'Roster subject select, PDF/text upload, paste box, preview, "Save these students", invites, subjects with term start, sign-in reset, change log.'],
        ['frontend', 'Four-step wizard with sticky action naming subject + count, column detection chips, flagged-row filter, show-spaces toggle, per-row fixes with undo.'],
        ['backend', 'Preview must return detected columns, per-row flags (duplicate, short ID, spacing, Latin letters) and new vs. already-enrolled counts; commit accepts per-row resolutions.'],
      ]} />
    </Section>
  )
}

export function LocationPage() {
  return (
    <Section kicker="08 · Campus location" title="Saving and testing are separate on purpose" intro="The left card changes what students are checked against and needs an explicit Save. The dashed right card only tests your current position against the saved area and never changes it.">
      <Desktop label="Saved area · test result inside">
        <StaffShell active="location" title="Admin setup" crumbs="Staff · Admin · Campus location"><div className="p-8"><CampusLocation testResult="inside" /></div></StaffShell>
      </Desktop>
      <Row className="gap-6">
        <Mini label="Test result · outside"><Desktop><StaffShell active="location" title="Admin setup" crumbs="Staff · Admin · Campus location"><div className="p-8"><CampusLocation testResult="outside" /></div></StaffShell></Desktop></Mini>
        <Mini label="No location saved yet"><Desktop><StaffShell active="location" title="Admin setup" crumbs="Staff · Admin · Campus location"><div className="p-8"><CampusLocation empty /></div></StaffShell></Desktop></Mini>
        <Mini label="Dark"><Desktop theme="dark"><StaffShell active="location" title="Admin setup" crumbs="Staff · Admin · Campus location"><div className="p-8"><CampusLocation testResult="inside" /></div></StaffShell></Desktop></Mini>
      </Row>
      <Notes items={[
        ['exists', '"Use where I am now", latitude, longitude, radius 20–5000 m, time zone, week start, Save settings, missing-location warning.'],
        ['frontend', 'Map/radius preview is a proposal to implement (needs a map tile provider or static SVG). Radius slider with number input; unsaved-changes badge.'],
        ['backend', 'Admin "test my location" endpoint that runs the same distance check as check-in and returns distance + inside/outside without recording anything.'],
      ]} />
    </Section>
  )
}

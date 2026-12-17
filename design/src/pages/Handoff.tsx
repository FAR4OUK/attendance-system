import type { ReactNode } from 'react'
import { Section, Tag, Mark, StatusPill, Btn, Id, Ar, type Scope } from '../ui'
import { ScanLine } from 'lucide-react'

const MATRIX: [string, [Scope, string][]][] = [
  ['Sign-in & setup', [
    ['exists', 'Passkey login, password fallback with salted key, student signup by college ID, teacher invite passkey, one-time first admin.'],
    ['frontend', 'New screens, inline errors, one-time badge, token cleared from memory after submit.'],
    ['backend', 'Invite lookup returns invited name + roles for the invite card.'],
  ]],
  ['Home', [
    ['exists', 'Role-aware home with student check-in and filtered staff links.'],
    ['frontend', 'Floating scan action, Me / Staff tabs that stay mounted, local "resume where you left off".'],
    ['backend', 'Summary endpoint: latest recorded check-in, per-subject absence counts, teacher\u2019s open session.'],
  ]],
  ['Check-in', [
    ['exists', 'QR token validation, enrollment check, cross-section within a subject, location radius check, duplicate prevention.'],
    ['frontend', 'Permission pre-prompt, 3-step indicator, identity confirm, receipt, six recovery screens with one primary action.'],
    ['backend', 'Typed error codes; distance + accuracy for outside; original time for duplicate; receipt fields in the success payload.'],
  ]],
  ['My attendance', [
    ['exists', 'Per-subject weekly marks with P / A / E / not decided.'],
    ['frontend', 'Vertical week list, counts, history tab, first-use and empty states.'],
    ['backend', 'Per-check-in time, section and method in /me.'],
  ]],
  ['Teacher & projector', [
    ['exists', 'Start session, six-digit screen pairing, rotating QR, show QR on phone, live count, name check, manual add, end/delete.'],
    ['frontend', 'Keypad pairing, end confirmation sheet, eligible-only manual suggestions, projector waiting/connected/disconnected/ended views.'],
    ['backend', 'Projector heartbeat so the teacher sees connected / disconnected.'],
  ]],
  ['Register', [
    ['exists', 'Tables per subject, search, notice filter, CSV export, teacher-only edits, change log.'],
    ['frontend', 'Subject + term pickers, sticky columns, current-week highlight, in-context editor, record drawer, mobile drill-down.'],
    ['backend', 'Term filter; optional reason stored with each edit.'],
  ]],
  ['Admin & import', [
    ['exists', 'Subject-scoped roster upload (PDF / text / paste), preview, commit, invites, subjects, sign-in reset.'],
    ['frontend', 'Wizard, column chips, flag filter, show-spaces, per-row resolution, confirm dialog naming subject + count.'],
    ['backend', 'Preview returns detected columns + row flags + new/existing counts; commit accepts resolutions.'],
  ]],
  ['Campus location', [
    ['exists', 'Use current position, lat/lon, radius 20–5000 m, timezone, week start, save.'],
    ['frontend', 'Separate Save vs. Test cards; map + radius preview (proposed — to implement).'],
    ['backend', 'Dry-run location test endpoint that records nothing.'],
  ]],
]

const TOKENS = ['bg', 'surface', 'surface-2', 'ink', 'muted', 'line', 'brand', 'brand-soft', 'accent', 'present', 'absent', 'excused', 'pending', 'focus']

function Swatches({ theme }: { theme: 'light' | 'dark' }) {
  return (
    <div data-theme={theme} className="grid grid-cols-7 gap-2 rounded-2xl bg-bg p-4 text-ink">
      {TOKENS.map((t) => (
        <div key={t} className="flex flex-col gap-1.5">
          <span className="h-12 rounded-xl ring-1 ring-line" style={{ background: `var(--${t})` }} />
          <span className="font-mono text-[10px]">color/{t}</span>
        </div>
      ))}
    </div>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-cv-card p-5 ring-1 ring-cv-line">
      <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-cv-ink2">{title}</p>
      {children}
    </div>
  )
}

export default function Handoff() {
  return (
    <>
      <Section kicker="10 · Handoff" title="What exists, what changes, what's new" intro="Existing passkey, enrollment and attendance rules are kept as they are. Frontend items need no new server behaviour. Backend items are additions, not rule changes.">
        <div className="flex gap-2"><Tag scope="exists" /><Tag scope="frontend" /><Tag scope="backend" /></div>
        <div className="overflow-hidden rounded-2xl bg-cv-card ring-1 ring-cv-line">
          <table className="w-full text-[13px] text-cv-ink">
            <thead className="bg-cv-panel text-xs text-cv-muted">
              <tr>
                <th scope="col" className="w-44 px-4 py-3 text-start font-semibold">Area</th>
                <th scope="col" className="px-4 py-3 text-start font-semibold"><Tag scope="exists" /></th>
                <th scope="col" className="px-4 py-3 text-start font-semibold"><Tag scope="frontend" /></th>
                <th scope="col" className="px-4 py-3 text-start font-semibold"><Tag scope="backend" /></th>
              </tr>
            </thead>
            <tbody>
              {MATRIX.map(([area, items]) => (
                <tr key={area} className="border-t border-cv-line align-top">
                  <th scope="row" className="px-4 py-3 text-start font-semibold">{area}</th>
                  {items.map(([s, t]) => <td key={s} className="px-4 py-3 leading-snug">{t}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      <Section kicker="10 · Handoff" title="Variables, type and components" intro="Colour variables have light and dark modes; every frame switches mode with one attribute. Component names match the source files so design and code stay in step.">
        <div className="grid grid-cols-2 gap-4">
          <Card title="color · light"><Swatches theme="light" /></Card>
          <Card title="color · dark"><Swatches theme="dark" /></Card>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <Card title="Type · IBM Plex Sans Arabic + Plex Mono">
            <p className="text-[32px] font-semibold leading-tight">Display 32 / 600</p>
            <p className="text-[22px] font-semibold">Title 22 / 600</p>
            <p className="text-[15px]">Body 15 / 400 · <Ar>نص عربي بنفس الخط</Ar></p>
            <p className="text-xs text-cv-muted">Caption 12 / 400</p>
            <p className="text-lg"><Id>0021437</Id> <span className="text-xs text-cv-muted">ID · Mono 500, always LTR</span></p>
          </Card>
          <Card title="Status/Mark · Status/Pill">
            <div className="flex gap-2"><Mark s="present" /><Mark s="absent" /><Mark s="excused" /><Mark s="pending" /></div>
            <div className="flex flex-wrap gap-2"><StatusPill s="present" /><StatusPill s="absent" /><StatusPill s="excused" /><StatusPill s="pending" /></div>
            <p className="text-xs text-cv-muted">Icon + word + colour. Pending adds a dashed outline so it never depends on colour.</p>
          </Card>
          <Card title="Button · min 44 px">
            <div className="flex flex-wrap gap-2">
              <Btn variant="accent"><ScanLine size={17} />Accent</Btn>
              <Btn>Primary</Btn>
              <Btn variant="secondary">Secondary</Btn>
              <Btn variant="danger">Danger</Btn>
            </div>
            <p className="text-xs text-cv-muted">Lime accent is reserved for the one "do this now" action per screen. Focus ring: 3 px color/focus, 2 px offset.</p>
          </Card>
        </div>
        <Card title="Component inventory → source">
          <ul className="grid grid-cols-3 gap-x-6 gap-y-1.5 font-mono text-xs text-cv-ink">
            {[
              'Shell/BottomNav · product/shell.tsx', 'Shell/StaffShell · product/shell.tsx', 'Shell/TopBar · product/shell.tsx', 'Shell/Sheet · product/shell.tsx',
              'Home/ScanCTA · product/Home.tsx', 'CheckIn/RecordBadge · product/CheckIn.tsx', 'CheckIn/ResultLayout · product/CheckIn.tsx', 'Teacher/CodeBoxes · product/Teacher.tsx',
              'Teacher/ManualAdd · product/Teacher.tsx', 'Teacher/Projector · product/Teacher.tsx', 'Register/Editor · product/Register.tsx', 'Register/Drawer · product/Register.tsx',
              'Import/Stepper · product/Admin.tsx', 'Import/ShowSpaces · product/Admin.tsx', 'Location/MapPreview · product/Admin.tsx', 'Text/Id · Text/Ar · ui.tsx',
            ].map((c) => <li key={c}>{c}</li>)}
          </ul>
        </Card>
        <Card title="Accessibility & bidi rules">
          <ul className="grid grid-cols-2 gap-x-8 gap-y-2 text-[13px] text-cv-ink">
            <li>Touch targets ≥ 44 px on phones; desktop register cells are 40 px inside 44 px rows.</li>
            <li>Visible 3 px focus ring on every interactive element in both themes.</li>
            <li>Student IDs: <code>&lt;bdi dir="ltr"&gt;</code> + mono so leading zeros read correctly in any context.</li>
            <li>Arabic names: <code>&lt;bdi dir="rtl" lang="ar"&gt;</code> so mixed lines like "<Ar>مريم عادل</Ar> · <Id>0021437</Id>" never reorder.</li>
            <li>Results announce via role="status"; errors via role="alert".</li>
            <li>Reduced motion disables the scan line, pulse and pop animations.</li>
          </ul>
        </Card>
      </Section>
    </>
  )
}

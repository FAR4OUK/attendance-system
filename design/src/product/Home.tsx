import { useState, type ReactNode } from 'react'
import { ScanLine, ChevronRight, Check, Table2, Settings2, Presentation, MonitorPlay, Play, Radio, Users, History, Bookmark } from 'lucide-react'
import { Id, Ar, cx, Mark } from '../ui'
import { BottomNav, type NavKey } from './shell'
import { useTheme } from '../theme'
import { Moon, Sun } from 'lucide-react'
import { SUBJECTS, MY_WEEKS, absences, subjectById, STUDENT, DUAL, TEACHER } from '../data'

// Flips the app-wide theme. Icon follows the frame's own theme so forced-dark frames show the right one.
function ModeButton() {
  const { setPref } = useTheme()
  return (
    <>
      <button onClick={() => setPref('dark')} aria-label="Switch to dark theme" className="grid size-11 place-items-center rounded-full bg-white/12 ring-1 ring-white/25 dark:hidden"><Moon size={18} /></button>
      <button onClick={() => setPref('light')} aria-label="Switch to light theme" className="hidden size-11 place-items-center rounded-full bg-white/12 ring-1 ring-white/25 dark:grid"><Sun size={18} /></button>
    </>
  )
}

function Header({ name, sub, initials, children }: { name: string; sub: ReactNode; initials: string; children?: ReactNode }) {
  return (
    <div data-bar="light" className="relative shrink-0 overflow-hidden rounded-b-[32px] bg-brand px-5 pt-12 pb-20 text-white dark:bg-brand-soft">
      <svg className="absolute -end-10 -top-8 opacity-[.14]" width="220" height="220" viewBox="0 0 100 100" aria-hidden>
        <path d="M50 95C50 60 20 45 8 40c20-2 36 6 42 22 6-16 22-24 42-22-12 5-42 20-42 55Z" fill="var(--accent)" />
      </svg>
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-white/85">Attendance · Agriculture</span>
        <span className="flex items-center gap-2">
          <ModeButton />
          <button aria-label="Account" className="grid size-11 place-items-center rounded-full bg-white/12 text-sm font-semibold ring-1 ring-white/25">{initials}</button>
        </span>
      </div>
      <p className="mt-4 text-sm text-white/70">Welcome back</p>
      <h1 className="text-[28px] font-semibold leading-tight">{name}</h1>
      <p className="mt-0.5 text-sm text-white/75">{sub}</p>
      {children}
    </div>
  )
}

export function ScanCTA({ onClick }: { onClick?: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-4 rounded-[28px] bg-accent p-4 text-start text-accent-ink shadow-[0_18px_40px_-18px_rgba(15,74,54,.6)]">
      <span className="pulse-ring grid size-[72px] shrink-0 place-items-center rounded-full bg-[#15201b] text-accent">
        <ScanLine size={34} />
      </span>
      <span className="flex-1">
        <span className="block text-xl font-semibold leading-tight">Scan to check in</span>
        <span className="block text-sm opacity-75">Point at the QR on the lab projector</span>
      </span>
      <ChevronRight size={22} aria-hidden />
    </button>
  )
}

function LatestCard() {
  return (
    <a href="#" className="flex items-center gap-3 rounded-2xl bg-surface p-4">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-present-soft text-present"><Check size={24} strokeWidth={3} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold uppercase tracking-wider text-present">Latest recorded · Present</span>
        <span className="block font-semibold">Soil Chemistry Lab</span>
        <span className="block text-sm text-muted">Section 2 · Mon 16 Mar, 10:42</span>
      </span>
      <ChevronRight size={18} className="text-muted" />
    </a>
  )
}

function SubjectsMini() {
  return (
    <div className="rounded-2xl bg-surface">
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <h2 className="text-sm font-semibold">My subjects</h2>
        <a href="#" className="flex min-h-9 items-center text-sm font-semibold text-brand dark:text-accent">My record</a>
      </div>
      <ul className="divide-y divide-line">
        {Object.entries(MY_WEEKS).map(([id, w]) => {
          const s = subjectById(id)
          const a = absences(w)
          return (
            <li key={id} className="flex min-h-16 items-center gap-3 px-4 py-2">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{s.en}</span>
                <span className="flex gap-1 pt-1">{w.slice(-4).map((x, i) => <Mark key={i} s={x} size="sm" />)}</span>
              </span>
              <span className={cx('flex flex-col items-end leading-tight', a >= 2 ? 'text-absent' : 'text-muted')}>
                <span className="font-mono text-xl font-semibold">{a}</span>
                <span className="text-[11px] font-semibold">{a === 1 ? 'absence' : 'absences'}</span>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function StudentHome({ onScan }: { onScan?: () => void }) {
  return (
    <>
      <div className="-mt-11 flex-1 overflow-auto no-scrollbar">
        <Header name={STUDENT.nameEn} initials="MA" sub={<><Ar>{STUDENT.nameAr}</Ar> · <Id>{STUDENT.id}</Id></>} />
        <div className="relative z-10 -mt-14 flex flex-col gap-3 px-5 pb-6">
          <ScanCTA onClick={onScan} />
          <LatestCard />
          <SubjectsMini />
        </div>
      </div>
      <BottomNav roles="student" active="home" />
    </>
  )
}

function ToolTile({ icon: Icon, title, sub, href }: { icon: typeof Table2; title: string; sub: string; href?: string }) {
  return (
    <a href={href ?? '#'} className="flex min-h-[104px] flex-col justify-between rounded-2xl bg-surface p-3.5">
      <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand dark:text-accent"><Icon size={20} /></span>
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs text-muted">{sub}</span>
      </span>
    </a>
  )
}

export function DualHome({ initialTab = 'me' }: { initialTab?: 'me' | 'staff' }) {
  const [tab, setTab] = useState<'me' | 'staff'>(initialTab)
  const [nav, setNav] = useState<NavKey>(initialTab === 'staff' ? 'staff' : 'home')
  const go = (t: 'me' | 'staff') => { setTab(t); setNav(t === 'staff' ? 'staff' : 'home') }
  return (
    <>
      <div className="-mt-11 flex-1 overflow-auto no-scrollbar">
        <Header name={DUAL.nameEn} initials="YH" sub={<><Id>{DUAL.id}</Id> · Student + Admin</>} />
        <div className="relative z-10 -mt-14 flex flex-col gap-3 px-5 pb-6">
          {/* Check-in stays on top in both tabs: the student role is primary. */}
          <ScanCTA />
          <div role="tablist" aria-label="View" className="grid grid-cols-2 rounded-2xl bg-surface-2 p-1">
            {(['me', 'staff'] as const).map((t) => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => go(t)} className={cx('min-h-11 rounded-xl text-sm font-semibold', tab === t ? 'bg-surface shadow-sm' : 'text-muted')}>
                {t === 'me' ? 'My attendance' : 'Staff tools'}
              </button>
            ))}
          </div>
          {/* Both panes stay mounted so switching keeps scroll position and selections. */}
          <div role="tabpanel" hidden={tab !== 'me'} className="flex flex-col gap-3">
            <LatestCard />
            <SubjectsMini />
          </div>
          <div role="tabpanel" hidden={tab !== 'staff'} className="flex flex-col gap-3">
            <a href="#" className="flex items-center gap-3 rounded-2xl border-[1.5px] border-dashed border-line-strong p-3.5">
              <Bookmark size={18} className="shrink-0 text-brand dark:text-accent" />
              <span className="min-w-0 flex-1 text-sm">
                <span className="block text-xs font-semibold text-muted">Pick up where you left off</span>
                <span className="block truncate font-semibold">Roster import · Plant Physiology Lab</span>
              </span>
              <ChevronRight size={18} className="text-muted" />
            </a>
            <div className="grid grid-cols-2 gap-3">
              <ToolTile icon={Table2} title="Attendance register" sub="View by subject" />
              <ToolTile icon={Settings2} title="Admin setup" sub="Subjects, rosters, location" />
            </div>
            <p className="px-1 text-xs text-muted">Lab sessions appear here when an admin also makes you a teacher.</p>
          </div>
        </div>
      </div>
      <BottomNav roles="dual" active={nav} onNav={(k) => (k === 'staff' ? go('staff') : k === 'home' ? go('me') : setNav(k))} />
    </>
  )
}

export function TeacherHome({ live = true }: { live?: boolean }) {
  return (
    <>
      <div className="-mt-11 flex-1 overflow-auto no-scrollbar">
        <Header name={TEACHER.nameEn} initials="HM" sub={<>Teacher · 2 subjects</>} />
        <div className="relative z-10 -mt-14 flex flex-col gap-3 px-5 pb-6">
          {live ? (
            <a href="#" className="flex flex-col gap-3 rounded-[28px] bg-accent p-4 text-accent-ink shadow-[0_18px_40px_-18px_rgba(15,74,54,.6)]">
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider">
                <span className="relative flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-[#15201b] opacity-50" /><span className="relative size-2.5 rounded-full bg-[#15201b]" /></span>
                Live now · started 10:05
              </span>
              <span>
                <span className="block text-xl font-semibold leading-tight">Plant Physiology Lab</span>
                <span className="block text-sm opacity-75">Section 2 · projector connected</span>
              </span>
              <span className="flex items-center justify-between">
                <span className="flex items-baseline gap-1.5"><span className="font-mono text-3xl font-semibold">23</span><span className="text-sm font-semibold">checked in</span></span>
                <span className="flex min-h-11 items-center gap-1.5 rounded-full bg-[#15201b] px-4 text-sm font-semibold text-accent">Resume <ChevronRight size={16} /></span>
              </span>
            </a>
          ) : (
            <a href="#" className="flex items-center gap-4 rounded-[28px] bg-accent p-4 text-accent-ink shadow-[0_18px_40px_-18px_rgba(15,74,54,.6)]">
              <span className="grid size-[72px] shrink-0 place-items-center rounded-full bg-[#15201b] text-accent"><Play size={30} /></span>
              <span className="flex-1">
                <span className="block text-xl font-semibold leading-tight">Start a session</span>
                <span className="block text-sm opacity-75">Pick subject and section</span>
              </span>
              <ChevronRight size={22} />
            </a>
          )}
          <div className="grid grid-cols-2 gap-3">
            <ToolTile icon={MonitorPlay} title="Lab projector" sub="Pair with 6-digit code" />
            <ToolTile icon={Table2} title="Register" sub="Weekly marks & CSV" />
          </div>
          <div className="rounded-2xl bg-surface">
            <h2 className="flex items-center gap-2 px-4 pt-4 pb-2 text-sm font-semibold"><History size={16} />This week's sessions</h2>
            <ul className="divide-y divide-line">
              {[
                [SUBJECTS[0].en, 'Section 2 · today 10:05', live ? 'Live' : 'Ended', live ? 23 : 31],
                [SUBJECTS[2].en, 'Section 3 · Sun 12:00', 'Ended', 38],
                [SUBJECTS[2].en, 'Section 1 · Sun 09:00', 'Ended', 41],
              ].map(([t, s, st, n], i) => (
                <li key={i} className="flex min-h-16 items-center gap-3 px-4 py-2">
                  <span className={cx('grid size-9 place-items-center rounded-xl', st === 'Live' ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted')}>
                    {st === 'Live' ? <Radio size={17} /> : <Presentation size={17} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{t}</span>
                    <span className="block text-xs text-muted">{s} · {st}</span>
                  </span>
                  <span className="flex items-center gap-1 font-mono text-sm font-semibold"><Users size={14} className="text-muted" />{n}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <BottomNav roles="teacher" active="home" />
    </>
  )
}

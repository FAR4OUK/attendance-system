import type { ReactNode } from 'react'
import {
  ArrowLeft,
  Home,
  ScanLine,
  CalendarCheck2,
  BriefcaseBusiness,
  Presentation,
  Table2,
  Settings2,
  LogOut,
  Sun,
  Moon,
  Leaf,
  MonitorPlay,
} from 'lucide-react'
import { cx, Id } from '../ui'
import { useTheme } from '../theme'

export function Brand({ light, compact }: { light?: boolean; compact?: boolean }) {
  return (
    <span className={cx('flex items-center gap-2 font-semibold', light ? 'text-white' : 'text-ink')}>
      <span className={cx('grid size-8 place-items-center rounded-xl', light ? 'bg-white/14 ring-1 ring-white/25' : 'bg-brand text-brand-ink')}>
        <Leaf size={17} />
      </span>
      {!compact && (
        <span className="flex flex-col leading-tight">
          <span className="text-sm">Attendance</span>
          <span className={cx('text-[11px] font-medium', light ? 'text-white/65' : 'text-muted')}>Agriculture · Ain Shams</span>
        </span>
      )}
    </span>
  )
}

export function TopBar({ title, sub, onBack, right }: { title: string; sub?: ReactNode; onBack?: () => void; right?: ReactNode }) {
  return (
    <div className="flex min-h-14 shrink-0 items-center gap-2 px-3 pb-2">
      <button onClick={onBack} aria-label="Back" className="grid size-11 place-items-center rounded-full text-ink hover:bg-surface-2">
        <ArrowLeft size={20} />
      </button>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[17px] font-semibold leading-tight">{title}</h1>
        {sub && <p className="truncate text-xs text-muted">{sub}</p>}
      </div>
      {right}
    </div>
  )
}

export type NavKey = 'home' | 'scan' | 'record' | 'staff' | 'sessions' | 'register'

export function BottomNav({ roles, active, onNav }: { roles: 'student' | 'dual' | 'teacher'; active: NavKey; onNav?: (k: NavKey) => void }) {
  const items: [NavKey, string, typeof Home][] =
    roles === 'teacher'
      ? [['home', 'Home', Home], ['sessions', 'Sessions', Presentation], ['register', 'Register', Table2]]
      : roles === 'dual'
        ? [['home', 'Home', Home], ['record', 'My record', CalendarCheck2], ['scan', 'Scan', ScanLine], ['staff', 'Staff', BriefcaseBusiness]]
        : [['home', 'Home', Home], ['scan', 'Scan', ScanLine], ['record', 'My record', CalendarCheck2]]
  return (
    <nav aria-label="Main" className="flex shrink-0 items-stretch justify-around border-t border-line bg-surface px-2 pt-1.5 pb-5">
      {items.map(([k, label, Icon]) => {
        const on = active === k
        if (k === 'scan')
          return (
            <button key={k} onClick={() => onNav?.(k)} className="flex min-w-16 flex-col items-center gap-1 text-[11px] font-semibold text-ink">
              <span className="-mt-5 grid size-14 place-items-center rounded-2xl bg-accent text-accent-ink shadow-[0_10px_24px_-10px_rgba(60,90,10,.7)] ring-4 ring-surface">
                <ScanLine size={26} />
              </span>
              {label}
            </button>
          )
        return (
          <button
            key={k}
            onClick={() => onNav?.(k)}
            aria-current={on ? 'page' : undefined}
            className={cx('flex min-h-12 min-w-16 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold', on ? 'text-brand dark:text-accent' : 'text-muted')}
          >
            <span className={cx('grid h-7 w-12 place-items-center rounded-full', on && 'bg-brand-soft')}>
              <Icon size={20} />
            </span>
            {label}
          </button>
        )
      })}
    </nav>
  )
}

export function Sheet({ children, onClose, title }: { children: ReactNode; onClose?: () => void; title?: string }) {
  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-end bg-black/45" onClick={onClose}>
      <div role="dialog" aria-modal aria-label={title} className="rounded-t-[28px] bg-surface p-5 pb-8 text-ink" onClick={(e) => e.stopPropagation()}>
        <span className="mx-auto mb-4 block h-1.5 w-10 rounded-full bg-line-strong/60" aria-hidden />
        {children}
      </div>
    </div>
  )
}

/* ---------- Theme toggle (sets the app-wide theme) ---------- */

// Highlight follows the frame's own theme via dark: variants, so a forced-dark frame still reads correctly.
export function ThemeToggle({ compact }: { compact?: boolean }) {
  const { setPref } = useTheme()
  return (
    <div className="flex rounded-xl bg-surface-2 p-1" role="group" aria-label="Theme">
      <button onClick={() => setPref('light')} className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-surface text-xs font-semibold text-ink shadow-sm dark:bg-transparent dark:text-muted dark:shadow-none">
        <Sun size={14} />{!compact && 'Light'}<span className="sr-only">{compact && 'Light theme'}</span>
      </button>
      <button onClick={() => setPref('dark')} className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold text-muted dark:bg-surface dark:text-ink dark:shadow-sm">
        <Moon size={14} />{!compact && 'Dark'}<span className="sr-only">{compact && 'Dark theme'}</span>
      </button>
    </div>
  )
}

/* ---------- Staff desktop shell ---------- */

export type StaffPage = 'home' | 'sessions' | 'register' | 'admin' | 'location' | 'mine'

export function StaffShell({
  active,
  children,
  title,
  crumbs,
  actions,
  roles = 'teacher-admin',
  onNav,
}: {
  active: StaffPage
  children: ReactNode
  title: string
  crumbs?: string
  actions?: ReactNode
  roles?: 'teacher' | 'teacher-admin' | 'student-admin'
  onNav?: (p: StaffPage) => void
}) {
  const nav: [StaffPage, string, typeof Home, boolean][] = [
    ['home', 'Home', Home, true],
    ['sessions', 'Lab sessions', Presentation, roles !== 'student-admin'],
    ['register', 'Attendance register', Table2, true],
    ['admin', 'Admin setup', Settings2, roles !== 'teacher'],
  ]
  const person = roles === 'student-admin' ? { n: 'Youssef Hamdy', i: 'YH', r: 'Student · Admin' } : { n: 'Dr. Hebatallah Mostafa', i: 'HM', r: roles === 'teacher' ? 'Teacher' : 'Teacher · Admin' }
  return (
    <div className="flex h-full">
      <aside className="flex w-[248px] shrink-0 flex-col gap-6 border-e border-line bg-surface p-4">
        <div className="px-2 pt-1"><Brand /></div>
        <nav aria-label="Staff" className="flex flex-col gap-1">
          {nav.filter((n) => n[3]).map(([k, label, Icon]) => {
            const on = active === k || (k === 'admin' && active === 'location')
            return (
              <button
                key={k}
                onClick={() => onNav?.(k)}
                aria-current={on ? 'page' : undefined}
                className={cx('flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold', on ? 'bg-brand text-brand-ink' : 'text-ink hover:bg-surface-2')}
              >
                <Icon size={18} />
                {label}
              </button>
            )
          })}
          <a className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-ink hover:bg-surface-2" href="#projector">
            <MonitorPlay size={18} />
            Open lab projector
          </a>
        </nav>
        {roles === 'student-admin' && (
          <button onClick={() => onNav?.('mine')} className={cx('flex min-h-12 items-center gap-3 rounded-xl border-[1.5px] border-dashed border-line-strong px-3 text-start text-sm font-semibold', active === 'mine' && 'border-solid border-brand bg-brand-soft')}>
            <CalendarCheck2 size={18} className="text-brand dark:text-accent" />
            <span className="flex flex-col leading-tight">My attendance<span className="text-xs font-medium text-muted">Your own student record</span></span>
          </button>
        )}
        <div className="mt-auto flex flex-col gap-3">
          <ThemeToggle />
          <div className="flex items-center gap-3 rounded-xl p-2">
            <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand dark:text-accent">{person.i}</span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-semibold">{person.n}</span>
              <span className="block text-xs text-muted">{roles === 'student-admin' ? <><Id>0020815</Id> · {person.r}</> : person.r}</span>
            </span>
            <button aria-label="Sign out" className="grid size-10 place-items-center rounded-lg text-muted hover:bg-surface-2"><LogOut size={17} /></button>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-[76px] shrink-0 items-center justify-between gap-4 border-b border-line bg-bg px-8">
          <div>
            {crumbs && <p className="text-xs font-semibold text-muted">{crumbs}</p>}
            <h1 className="text-[22px] font-semibold leading-tight tracking-tight">{title}</h1>
          </div>
          <div className="flex items-center gap-2">{actions}</div>
        </header>
        <main className="min-h-0 flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  )
}

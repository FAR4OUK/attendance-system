import type { ReactNode, ButtonHTMLAttributes } from 'react'
import { Check, X, ShieldCheck, Clock3 } from 'lucide-react'
import type { Status } from './data'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/* ---------- Text direction helpers ---------- */

// Student IDs are always rendered left to right in a mono face so leading zeros stay visible.
export function Id({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <bdi dir="ltr" className={cx('font-mono tabular-nums tracking-wide', className)}>
      {children}
    </bdi>
  )
}

// Arabic names are isolated so they never reorder surrounding English text.
export function Ar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <bdi dir="rtl" lang="ar" className={className}>
      {children}
    </bdi>
  )
}

/* ---------- Status ---------- */

export const STATUS_META: Record<Status, { label: string; letter: string; Icon: typeof Check; fg: string; bg: string }> = {
  present: { label: 'Present', letter: 'P', Icon: Check, fg: 'text-present', bg: 'bg-present-soft' },
  absent: { label: 'Absent', letter: 'A', Icon: X, fg: 'text-absent', bg: 'bg-absent-soft' },
  excused: { label: 'Excused', letter: 'E', Icon: ShieldCheck, fg: 'text-excused', bg: 'bg-excused-soft' },
  pending: { label: 'Pending', letter: '?', Icon: Clock3, fg: 'text-pending', bg: 'bg-pending-soft' },
}

// Square mark: icon + color, with a dashed border for Pending so it never relies on color alone.
export function Mark({ s, size = 'md', className }: { s: Status; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const m = STATUS_META[s]
  const dims = size === 'sm' ? 'size-6 rounded-md' : size === 'lg' ? 'size-11 rounded-xl' : 'size-8 rounded-lg'
  const ic = size === 'sm' ? 14 : size === 'lg' ? 22 : 17
  return (
    <span
      role="img"
      aria-label={m.label}
      title={m.label}
      className={cx(
        'inline-flex shrink-0 items-center justify-center',
        dims,
        m.bg,
        m.fg,
        s === 'pending' && 'border-[1.5px] border-dashed border-current',
        className,
      )}
    >
      <m.Icon size={ic} strokeWidth={2.6} aria-hidden />
    </span>
  )
}

export function StatusPill({ s, className }: { s: Status; className?: string }) {
  const m = STATUS_META[s]
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full py-1 ps-1.5 pe-2.5 text-xs font-semibold', m.bg, m.fg, className)}>
      <m.Icon size={13} strokeWidth={2.8} aria-hidden />
      {m.label}
    </span>
  )
}

export function Legend({ className }: { className?: string }) {
  return (
    <div className={cx('flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted', className)}>
      {(Object.keys(STATUS_META) as Status[]).map((s) => (
        <span key={s} className="inline-flex items-center gap-1.5">
          <Mark s={s} size="sm" />
          {STATUS_META[s].label}
        </span>
      ))}
    </div>
  )
}

/* ---------- Buttons ---------- */

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger'
  size?: 'md' | 'lg'
  block?: boolean
}

export function Btn({ variant = 'primary', size = 'md', block, className, children, ...rest }: BtnProps) {
  const v = {
    primary: 'bg-brand text-brand-ink hover:brightness-110',
    accent: 'bg-accent text-accent-ink hover:brightness-105',
    secondary: 'bg-surface text-ink ring-1 ring-inset ring-line-strong hover:bg-surface-2',
    ghost: 'text-ink hover:bg-surface-2',
    danger: 'bg-absent text-white hover:brightness-110 dark:text-[#2a0f0c]',
  }[variant]
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-45',
        size === 'lg' ? 'min-h-14 px-6 text-base' : 'min-h-11 px-4 text-sm',
        block && 'w-full',
        v,
        className,
      )}
    >
      {children}
    </button>
  )
}

/* ---------- Form field ---------- */

export function Field({
  label,
  hint,
  children,
  error,
}: {
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
  children: ReactNode
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-ink">{label}</span>
      {children}
      {hint && !error && <span className="text-xs text-muted">{hint}</span>}
      {error && <span className="text-xs font-semibold text-absent">{error}</span>}
    </label>
  )
}

export const inputCls =
  'min-h-12 w-full rounded-xl border-[1.5px] border-line-strong bg-surface px-3.5 text-base text-ink placeholder:text-muted/70 focus:border-brand focus:outline-none'

/* ---------- Frames for the design canvas ---------- */

export function Phone({
  children,
  theme,
  label,
  note,
  className,
  dark: darkChrome,
}: {
  children: ReactNode
  theme?: 'light' | 'dark'
  label?: string
  note?: ReactNode
  className?: string
  dark?: boolean
}) {
  return (
    <figure className={cx('flex w-[390px] shrink-0 flex-col gap-3', className)}>
      {label && <FrameLabel label={label} note={note} />}
      <div data-theme={theme} className="overflow-hidden rounded-[40px] bg-[#0c0f0e] p-2.5 shadow-[0_30px_60px_-30px_rgba(10,30,20,.45)] ring-1 ring-black/5 [:root[data-theme=dark]_&]:ring-white/15">
        <div
          className={cx(
            'phone-screen relative flex h-[780px] flex-col overflow-hidden rounded-[31px]',
            darkChrome ? 'bg-black text-white' : 'bg-bg text-ink',
          )}
        >
          <StatusBar light={darkChrome} />
          <div className="relative flex min-h-0 flex-1 flex-col pt-11">{children}</div>
        </div>
      </div>
    </figure>
  )
}

function StatusBar({ light }: { light?: boolean }) {
  return (
    <div className={cx('status-bar pointer-events-none absolute inset-x-0 top-0 z-40 flex h-11 items-center justify-between px-7 text-[13px] font-semibold', light ? 'text-white' : 'text-ink')} aria-hidden>
      <span className="font-mono">10:41</span>
      <span className="h-6 w-24 rounded-full bg-black" />
      <span className="flex items-center gap-1">
        <span className="h-2.5 w-4 rounded-[3px] border border-current" />
      </span>
    </div>
  )
}

export function Desktop({
  children,
  theme,
  label,
  note,
  width = 1440,
  height = 900,
  url = 'attendance.practical-asu.workers.dev',
}: {
  children: ReactNode
  theme?: 'light' | 'dark'
  label?: string
  note?: ReactNode
  width?: number
  height?: number
  url?: string
}) {
  return (
    <figure className="flex shrink-0 flex-col gap-3" style={{ width }}>
      {label && <FrameLabel label={label} note={note} />}
      <div data-theme={theme} className="overflow-hidden rounded-2xl bg-[#1b1f1d] shadow-[0_30px_60px_-30px_rgba(10,30,20,.45)] ring-1 ring-black/5 [:root[data-theme=dark]_&]:ring-white/15">
        <div className="flex h-9 items-center gap-2 px-4" aria-hidden>
          <span className="size-3 rounded-full bg-[#ff5f57]" />
          <span className="size-3 rounded-full bg-[#febc2e]" />
          <span className="size-3 rounded-full bg-[#28c840]" />
          <span className="mx-auto rounded-md bg-white/10 px-24 py-1 font-mono text-[11px] text-white/60">{url}</span>
        </div>
        <div className="relative overflow-hidden bg-bg text-ink" style={{ height }}>
          {children}
        </div>
      </div>
    </figure>
  )
}

export function FrameLabel({ label, note }: { label: string; note?: ReactNode }) {
  return (
    <figcaption className="flex flex-col gap-0.5 px-1">
      <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-cv-ink2">{label}</span>
      {note && <span className="text-[13px] leading-snug text-cv-muted">{note}</span>}
    </figcaption>
  )
}

/* ---------- Canvas section ---------- */

export function Section({
  id,
  kicker,
  title,
  intro,
  children,
}: {
  id?: string
  kicker?: string
  title: string
  intro?: ReactNode
  children: ReactNode
}) {
  return (
    <section id={id} className="flex flex-col gap-8 border-t border-cv-line py-14 first:border-t-0 first:pt-4">
      <header className="flex max-w-3xl flex-col gap-2">
        {kicker && <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-cv-brand">{kicker}</span>}
        <h2 className="text-[28px] font-semibold leading-tight tracking-tight text-cv-ink">{title}</h2>
        {intro && <div className="text-[15px] leading-relaxed text-cv-muted">{intro}</div>}
      </header>
      {children}
    </section>
  )
}

export function Row({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('flex flex-wrap items-start gap-10', className)}>{children}</div>
}

/* ---------- Handoff tags ---------- */

export type Scope = 'exists' | 'frontend' | 'backend'

export const SCOPE_META: Record<Scope, { label: string; cls: string }> = {
  exists: { label: 'Exists in app', cls: 'bg-[#e3eee7] text-[#17573a] ring-[#9cc7ad] dark:bg-[#173428] dark:text-[#8fdcae] dark:ring-[#2f6b4c]' },
  frontend: { label: 'Frontend change', cls: 'bg-[#e6ebfb] text-[#2c3f97] ring-[#a9b6ec] dark:bg-[#1e2647] dark:text-[#b4c0ff] dark:ring-[#3b4a8c]' },
  backend: { label: 'New backend', cls: 'bg-[#fbe9dc] text-[#9a3f0c] ring-[#efb48d] dark:bg-[#3a2414] dark:text-[#f5b98f] dark:ring-[#7a4a2a]' },
}

export function Tag({ scope, children }: { scope: Scope; children?: ReactNode }) {
  const m = SCOPE_META[scope]
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset', m.cls)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {children ?? m.label}
    </span>
  )
}

export function Notes({ items }: { items: [Scope, ReactNode][] }) {
  return (
    <ul className="flex max-w-[390px] flex-col gap-2 rounded-xl border border-dashed border-cv-line-strong bg-cv-card p-4 text-[13px] leading-snug text-cv-ink2">
      {items.map(([s, t], i) => (
        <li key={i} className="flex flex-col items-start gap-1">
          <Tag scope={s} />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  )
}

/* Scaled-down frame for secondary states. Uses CSS zoom so layout space shrinks too. */
export function Mini({ label, note, z = 0.5, children }: { label: string; note?: ReactNode; z?: number; children: ReactNode }) {
  return (
    <figure className="flex shrink-0 flex-col gap-3">
      <FrameLabel label={label} note={note} />
      <div style={{ zoom: z }}>{children}</div>
    </figure>
  )
}

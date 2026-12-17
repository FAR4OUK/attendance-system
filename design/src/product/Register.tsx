import { useState } from 'react'
import { Download, ChevronDown, Search, X, Lock, Hand, ChevronRight, Filter, History, Pencil, Info } from 'lucide-react'
import { Btn, Id, Ar, cx, Mark, STATUS_META, Legend, inputCls } from '../ui'
import { StaffShell, TopBar, Sheet, type StaffPage } from './shell'
import { ROSTER, absences, CURRENT_WEEK, WEEKS, type Status, type RosterRow } from '../data'

const WEEK_DATES = ['31 Jan', '7 Feb', '14 Feb', '21 Feb', '28 Feb', '7 Mar', '14 Mar', '21 Mar', '28 Mar', '4 Apr', '11 Apr', '18 Apr']
const ORDER: Status[] = ['present', 'absent', 'excused', 'pending']

type Sel = { row: string; week: number } | null

function SubjectBar({ compact }: { compact?: boolean }) {
  return (
    <div className={cx('flex flex-wrap items-center gap-2', compact && 'flex-nowrap')}>
      <button className="flex min-h-12 items-center gap-3 rounded-xl bg-surface px-3.5 text-start ring-1 ring-inset ring-line-strong">
        <span className="rounded-md bg-brand px-1.5 py-0.5 font-mono text-[11px] font-semibold text-brand-ink">AGR 214</span>
        <span className="leading-tight">
          <span className="block text-sm font-semibold">Plant Physiology Lab</span>
          {!compact && <span className="block text-xs text-muted"><Ar>فسيولوجيا النبات — عملي</Ar> · 142 students</span>}
        </span>
        <ChevronDown size={17} className="text-muted" />
      </button>
      {!compact && (
        <button className="flex min-h-12 items-center gap-2 rounded-xl bg-surface px-3.5 text-sm font-semibold ring-1 ring-inset ring-line-strong">
          <span className="text-xs font-medium text-muted">Term</span>Spring 2026<ChevronDown size={17} className="text-muted" />
        </button>
      )}
    </div>
  )
}

function Editor({ r, week, onClose, onSet }: { r: RosterRow; week: number; onClose: () => void; onSet: (s: Status) => void }) {
  const cur = r.weeks[week] ?? 'pending'
  const [pick, setPick] = useState<Status>(cur === 'absent' ? 'excused' : cur)
  return (
    <div role="dialog" aria-label={`Edit week ${week + 1} for ${r.en}`} className="w-[320px] rounded-2xl bg-surface p-4 text-start shadow-[0_24px_50px_-20px_rgba(0,0,0,.45)] ring-1 ring-line">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-brand dark:text-accent">Week {week + 1} · Sat {WEEK_DATES[week]}</p>
          <p className="mt-1 truncate text-[15px] font-semibold"><Ar>{r.ar}</Ar></p>
          <p className="text-xs text-muted"><Id>{r.id}</Id> · Section {r.section}</p>
        </div>
        <button onClick={onClose} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-surface-2"><X size={17} /></button>
      </div>
      <p className="mt-3 flex items-center gap-2 rounded-lg bg-surface-2 px-2.5 py-1.5 text-xs"><span className="text-muted">Now</span><Mark s={cur} size="sm" />{STATUS_META[cur].label}{cur === 'absent' && <span className="text-muted">· no check-in</span>}</p>
      <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="New mark">
        {ORDER.map((s) => (
          <button key={s} role="radio" aria-checked={pick === s} onClick={() => setPick(s)} className={cx('flex min-h-11 items-center gap-2 rounded-xl px-2.5 text-sm font-semibold ring-1 ring-inset', pick === s ? 'bg-brand-soft ring-2 ring-brand' : 'ring-line')}>
            <Mark s={s} size="sm" />
            {STATUS_META[s].label}
          </button>
        ))}
      </div>
      <label className="mt-3 flex flex-col gap-1 text-xs font-semibold">
        Reason <span className="sr-only">(optional)</span>
        <input className={cx(inputCls, 'min-h-11 text-sm')} defaultValue="Medical note received" />
      </label>
      <div className="mt-3 flex items-center gap-2">
        <Btn className="flex-1" onClick={() => onSet(pick)}>Save mark</Btn>
        <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted"><History size={12} />Saved to the change log with your name.</p>
    </div>
  )
}

function Drawer({ r, onClose, readOnly }: { r: RosterRow; onClose: () => void; readOnly?: boolean }) {
  return (
    <aside aria-label="Student record" className="flex w-[400px] shrink-0 flex-col border-s border-line bg-surface">
      <div className="flex items-start gap-3 border-b border-line p-5">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Student record</p>
          <p className="mt-1 text-xl font-semibold leading-snug"><Ar>{r.ar}</Ar></p>
          <p className="text-sm text-muted">{r.en} · <Id>{r.id}</Id> · Section {r.section}</p>
        </div>
        <button onClick={onClose} aria-label="Close record" className="grid size-10 place-items-center rounded-lg hover:bg-surface-2"><X size={18} /></button>
      </div>
      <div className="flex-1 overflow-auto p-5">
        <div className="grid grid-cols-4 gap-1.5">
          {ORDER.map((s) => (
            <div key={s} className={cx('rounded-xl py-2 text-center', STATUS_META[s].bg, STATUS_META[s].fg)}>
              <p className="font-mono text-lg font-semibold">{r.weeks.filter((x) => x === s).length}</p>
              <p className="text-[11px] font-semibold">{STATUS_META[s].label}</p>
            </div>
          ))}
        </div>
        <ol className="mt-4 flex flex-col gap-1.5">
          {r.weeks.map((w, i) => (
            <li key={i} className={cx('flex min-h-12 items-center gap-3 rounded-xl px-3', i === 4 ? 'bg-brand-soft ring-2 ring-brand' : 'bg-bg')}>
              <span className="w-16 text-sm font-semibold">Week {i + 1}</span>
              <Mark s={w} size="sm" />
              <span className="flex-1 text-sm">{STATUS_META[w].label}<span className="text-xs text-muted">{w === 'present' ? (i === 3 ? ' · added by teacher' : ' · QR 09:1' + i) : ''}</span></span>
              {!readOnly && <button aria-label={`Edit week ${i + 1}`} className="grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2"><Pencil size={15} /></button>}
            </li>
          ))}
        </ol>
        <h3 className="mt-5 text-sm font-semibold">Change log</h3>
        <ul className="mt-2 flex flex-col gap-2 text-xs text-muted">
          <li className="flex gap-2"><History size={13} className="mt-px shrink-0" />Week 5 Absent → Excused · Dr. Hebatallah · 2 Mar</li>
          <li className="flex gap-2"><Hand size={13} className="mt-px shrink-0" />Week 4 added as Present (scan failed) · 21 Feb</li>
        </ul>
      </div>
    </aside>
  )
}

export function RegisterDesktop({
  edit: editInit = null,
  drawer: drawerInit = null,
  readOnly = false,
  roles = 'teacher-admin',
  onNav,
}: {
  edit?: Sel
  drawer?: string | null
  readOnly?: boolean
  roles?: 'teacher' | 'teacher-admin' | 'student-admin'
  onNav?: (p: StaffPage) => void
}) {
  const [rows, setRows] = useState(ROSTER)
  const [sel, setSel] = useState<Sel>(editInit)
  const [drawer, setDrawer] = useState<string | null>(drawerInit)
  const dr = rows.find((r) => r.id === drawer)

  const setMark = (id: string, week: number, s: Status) => {
    setRows(rows.map((r) => (r.id === id ? { ...r, weeks: r.weeks.map((w, i) => (i === week ? s : w)) } : r)))
    setSel(null)
  }

  return (
    <StaffShell
      active="register"
      roles={roles}
      onNav={onNav}
      title="Attendance register"
      crumbs="Staff · Register"
      actions={<Btn variant="secondary"><Download size={17} />Export CSV</Btn>}
    >
      <div className="flex h-full">
        <div className="flex min-w-0 flex-1 flex-col gap-4 p-8 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SubjectBar />
            <div className="flex items-center gap-2">
              <label className="flex min-h-11 w-64 items-center gap-2 rounded-xl bg-surface px-3 ring-1 ring-inset ring-line-strong focus-within:ring-2 focus-within:ring-brand">
                <Search size={16} className="text-muted" />
                <span className="sr-only">Search by name or ID</span>
                <input dir="auto" placeholder="Search name or ID" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
              </label>
              <button className="flex min-h-11 items-center gap-2 rounded-xl bg-surface px-3 text-sm font-semibold ring-1 ring-inset ring-line-strong"><Filter size={16} />All sections</button>
              <button aria-pressed="false" className="min-h-11 rounded-xl bg-surface px-3 text-sm font-semibold ring-1 ring-inset ring-line-strong">3+ absences · 1</button>
            </div>
          </div>
          {readOnly && (
            <p className="flex items-center gap-2 rounded-xl bg-surface-2 px-4 py-2.5 text-sm"><Lock size={16} className="text-muted" />You can view this subject. Only its teachers can change marks.</p>
          )}
          <div className={cx('rounded-2xl bg-surface ring-1 ring-line', dr ? 'overflow-x-auto' : '')}>
            <table className="w-full border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="text-xs text-muted">
                  <th scope="col" className="sticky start-0 z-10 rounded-ss-2xl border-b border-line bg-surface px-4 py-3 text-start font-semibold">Student ID</th>
                  <th scope="col" className="sticky start-[104px] z-10 border-b border-e border-line bg-surface px-3 py-3 text-start font-semibold">Name</th>
                  <th scope="col" className="border-b border-line px-2 py-3 font-semibold">Sec</th>
                  {Array.from({ length: WEEKS }).map((_, i) => {
                    const active = sel?.week === i
                    const now = i === CURRENT_WEEK - 1
                    return (
                      <th key={i} scope="col" className={cx('border-b border-line px-0.5 py-2 text-center font-semibold', active && 'bg-brand text-brand-ink', !active && now && 'bg-accent/35 text-ink', i >= CURRENT_WEEK && 'opacity-45')}>
                        <span className="block font-mono text-[13px]">W{i + 1}</span>
                        <span className="block text-[10px] font-medium">{now && !active ? 'This wk' : WEEK_DATES[i]}</span>
                      </th>
                    )
                  })}
                  <th scope="col" className="rounded-se-2xl border-b border-s border-line px-3 py-3 text-center font-semibold">Absences</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const rowOn = sel?.row === r.id || drawer === r.id
                  const a = absences(r.weeks)
                  return (
                    <tr key={r.id} className={cx('group', rowOn ? 'bg-brand-soft/70' : 'hover:bg-surface-2/60')}>
                      <td className={cx('sticky start-0 z-[1] border-b border-line px-4 py-1.5', rowOn ? 'bg-brand-soft' : 'bg-surface group-hover:bg-surface-2')}>
                        <Id className="text-[13px] font-semibold">{r.id}</Id>
                      </td>
                      <td className={cx('sticky start-[104px] z-[1] max-w-[290px] border-b border-e border-line px-3 py-1.5', rowOn ? 'bg-brand-soft' : 'bg-surface group-hover:bg-surface-2')}>
                        <button onClick={() => { setDrawer(r.id); setSel(null) }} className="flex min-h-10 w-full flex-col items-start justify-center rounded-md text-start">
                          <span className="w-full truncate text-[15px] font-semibold leading-tight"><Ar>{r.ar}</Ar></span>
                          <span className="text-xs text-muted">{r.en}</span>
                        </button>
                      </td>
                      <td className="border-b border-line px-2 text-center font-mono text-muted">{r.section}</td>
                      {Array.from({ length: WEEKS }).map((_, i) => {
                        const w = r.weeks[i]
                        const on = sel?.row === r.id && sel.week === i
                        const colOn = sel?.week === i
                        return (
                          <td key={i} className={cx('relative border-b border-line p-0.5 text-center', colOn && !on && 'bg-brand-soft/60')}>
                            {w ? (
                              <button
                                disabled={readOnly}
                                onClick={() => { setSel(on ? null : { row: r.id, week: i }); setDrawer(null) }}
                                aria-label={`${r.en}, week ${i + 1}: ${STATUS_META[w].label}${readOnly ? '' : '. Edit'}`}
                                className={cx('grid size-10 place-items-center rounded-lg', on ? 'bg-surface ring-2 ring-brand' : !readOnly && 'hover:bg-surface-2')}
                              >
                                <Mark s={w} size="sm" />
                              </button>
                            ) : (
                              <span className="text-line-strong" aria-label="Upcoming">·</span>
                            )}
                            {on && !dr && (
                              <div className={cx('absolute top-full z-30 mt-1', i > 7 ? 'end-0' : 'start-0')}>
                                <Editor r={r} week={i} onClose={() => setSel(null)} onSet={(s) => setMark(r.id, i, s)} />
                              </div>
                            )}
                          </td>
                        )
                      })}
                      <td className="border-b border-s border-line px-3 text-center">
                        <span className={cx('inline-flex min-w-9 items-center justify-center gap-1 rounded-lg px-2 py-1 font-mono font-semibold', a >= 3 ? 'bg-absent text-white dark:text-[#2a0f0c]' : a > 0 ? 'bg-absent-soft text-absent' : 'text-muted')}>
                          {a >= 3 && <Info size={13} aria-label="Warning" />}
                          {a}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between">
            <Legend />
            <p className="text-xs text-muted">Showing 10 of 142 · 3 or more absences is highlighted</p>
          </div>
        </div>
        {dr && <Drawer r={dr} readOnly={readOnly} onClose={() => setDrawer(null)} />}
      </div>
    </StaffShell>
  )
}

/* ---------------- Narrow-screen staff register ---------------- */

export function RegisterMobile({ initial = 'list' }: { initial?: 'list' | 'student' | 'edit' }) {
  const [v, setV] = useState(initial)
  const r = ROSTER[2]
  if (v === 'list')
    return (
      <>
        <TopBar title="Attendance register" sub="Plant Physiology Lab · Spring 2026" right={<button aria-label="Export CSV" className="me-1 grid size-11 place-items-center rounded-full hover:bg-surface-2"><Download size={19} /></button>} />
        <div className="flex flex-1 flex-col gap-3 overflow-auto px-4 pb-6 no-scrollbar">
          <SubjectBar compact />
          <label className="flex min-h-12 items-center gap-2 rounded-xl bg-surface px-3 ring-1 ring-inset ring-line-strong">
            <Search size={17} className="text-muted" />
            <span className="sr-only">Search</span>
            <input dir="auto" placeholder="Search name or ID" className="min-w-0 flex-1 bg-transparent outline-none" />
          </label>
          <ul className="flex flex-col divide-y divide-line rounded-2xl bg-surface">
            {ROSTER.slice(0, 7).map((x) => {
              const a = absences(x.weeks)
              return (
                <li key={x.id}>
                  <button onClick={() => setV('student')} className="flex min-h-[68px] w-full items-center gap-3 px-3.5 py-2 text-start">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold"><Ar>{x.ar}</Ar></span>
                      <span className="flex items-center gap-2 text-xs text-muted"><Id>{x.id}</Id> · Sec {x.section}</span>
                      <span className="mt-1 flex gap-1">{x.weeks.slice(-4).map((w, i) => <Mark key={i} s={w} size="sm" />)}</span>
                    </span>
                    <span className={cx('flex flex-col items-center rounded-xl px-2.5 py-1 leading-none', a >= 3 ? 'bg-absent text-white dark:text-[#2a0f0c]' : a ? 'bg-absent-soft text-absent' : 'bg-surface-2 text-muted')}>
                      <span className="font-mono text-lg font-semibold">{a}</span>
                      <span className="text-[9px] font-bold uppercase">Abs</span>
                    </span>
                    <ChevronRight size={18} className="text-muted" />
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </>
    )
  return (
    <>
      <TopBar title={r.en ?? r.id} sub={<><Id>{r.id}</Id> · Section {r.section}</>} onBack={() => setV('list')} />
      <div className="flex flex-1 flex-col gap-3 overflow-auto px-4 pb-6 no-scrollbar">
        <div className="rounded-2xl bg-surface p-4">
          <p className="text-lg font-semibold leading-snug"><Ar>{r.ar}</Ar></p>
          <p className="text-xs text-muted">Plant Physiology Lab · {absences(r.weeks)} absences</p>
        </div>
        <ol className="flex flex-col gap-1.5">
          {r.weeks.map((w, i) => (
            <li key={i}>
              <button onClick={() => setV('edit')} className={cx('flex min-h-14 w-full items-center gap-3 rounded-xl bg-surface px-3 text-start', v === 'edit' && i === 4 && 'ring-2 ring-brand')}>
                <span className="w-[72px]"><span className="block text-sm font-semibold">Week {i + 1}</span><span className="text-[11px] text-muted">{WEEK_DATES[i]}</span></span>
                <Mark s={w} />
                <span className="flex-1 text-sm font-semibold">{STATUS_META[w].label}</span>
                <Pencil size={15} className="text-muted" />
              </button>
            </li>
          ))}
        </ol>
      </div>
      {v === 'edit' && (
        <Sheet onClose={() => setV('student')} title="Edit mark">
          <p className="text-xs font-bold uppercase tracking-wider text-brand dark:text-accent">Week 5 · Sat 28 Feb</p>
          <p className="mt-1 text-lg font-semibold"><Ar>{r.ar}</Ar></p>
          <p className="text-xs text-muted"><Id>{r.id}</Id> · now <strong>Excused</strong></p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {ORDER.map((s) => (
              <button key={s} className={cx('flex min-h-12 items-center gap-2 rounded-xl px-3 text-sm font-semibold ring-1 ring-inset', s === 'excused' ? 'bg-brand-soft ring-2 ring-brand' : 'ring-line')}>
                <Mark s={s} size="sm" />{STATUS_META[s].label}
              </button>
            ))}
          </div>
          <Btn size="lg" block className="mt-4" onClick={() => setV('student')}>Save mark</Btn>
        </Sheet>
      )}
    </>
  )
}


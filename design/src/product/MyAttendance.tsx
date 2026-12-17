import { useState } from 'react'
import { ChevronRight, ScanLine, Hand, ArrowRightLeft, BookOpen, Fingerprint, MapPin, Inbox } from 'lucide-react'
import { Id, Ar, cx, Mark, STATUS_META, Legend, Btn } from '../ui'
import { TopBar, BottomNav } from './shell'
import { MY_WEEKS, MY_HISTORY, absences, subjectById, STUDENT, type Status } from '../data'

const WEEK_DATES = ['Sat 31 Jan', 'Sat 7 Feb', 'Sat 14 Feb', 'Sat 21 Feb', 'Sat 28 Feb', 'Sat 7 Mar', 'Sat 14 Mar']
const DETAIL: Record<Status, string> = {
  present: 'Checked in by QR',
  absent: 'No check-in recorded',
  excused: 'Excused by teacher',
  pending: 'Session not marked yet',
}

export type MyView = 'overview' | 'subject' | 'history' | 'first-use' | 'empty'

function Counts({ w }: { w: Status[] }) {
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {(['present', 'absent', 'excused', 'pending'] as Status[]).map((s) => (
        <div key={s} className={cx('flex flex-col items-center gap-0.5 rounded-xl py-2', STATUS_META[s].bg)}>
          <span className={cx('flex items-center gap-1 font-mono text-lg font-semibold', STATUS_META[s].fg)}>{w.filter((x) => x === s).length}</span>
          <span className={cx('text-[11px] font-semibold', STATUS_META[s].fg)}>{STATUS_META[s].label}</span>
        </div>
      ))}
    </div>
  )
}

function SubjectCard({ id, onOpen, fresh }: { id: string; onOpen?: () => void; fresh?: boolean }) {
  const s = subjectById(id)
  const w = fresh ? [] : MY_WEEKS[id]
  const a = absences(w)
  return (
    <button onClick={onOpen} className="flex flex-col gap-3 rounded-3xl bg-surface p-4 text-start">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-tight">{s.en}</p>
          <p className="text-sm text-muted"><Ar>{s.ar}</Ar></p>
        </div>
        <div className={cx('flex shrink-0 flex-col items-center rounded-2xl px-3 py-1.5 leading-none', a >= 2 ? 'bg-absent-soft text-absent' : 'bg-surface-2 text-ink')}>
          <span className="font-mono text-2xl font-semibold">{a}</span>
          <span className="mt-1 text-[10px] font-bold uppercase tracking-wider">{a === 1 ? 'Absence' : 'Absences'}</span>
        </div>
      </div>
      {fresh ? (
        <p className="rounded-xl bg-surface-2 px-3 py-2 text-xs text-muted">No sessions marked yet. Your weeks appear after the first lab.</p>
      ) : (
        <div className="flex items-center gap-1.5">
          <div className="flex flex-1 flex-wrap gap-1">
            {w.map((x, i) => <Mark key={i} s={x} size="sm" />)}
          </div>
          <span className="flex items-center gap-0.5 text-xs font-semibold text-muted">Weeks <ChevronRight size={15} /></span>
        </div>
      )}
    </button>
  )
}

export default function MyAttendance({ initial = 'overview' }: { initial?: MyView }) {
  const [v, setV] = useState<MyView>(initial)
  const [tab, setTab] = useState<'subjects' | 'history'>(initial === 'history' ? 'history' : 'subjects')
  const subj = 'phys'

  if (v === 'subject') {
    const s = subjectById(subj)
    const w = MY_WEEKS[subj]
    return (
      <>
        <TopBar title={s.en} sub={<Ar>{s.ar}</Ar>} onBack={() => setV('overview')} />
        <div className="flex flex-1 flex-col gap-4 overflow-auto px-5 pb-6 no-scrollbar">
          <div className="flex items-center gap-4 rounded-3xl bg-brand p-5 text-white dark:bg-brand-soft">
            <div className="flex-1">
              <p className="text-sm text-white/75">Absences this term</p>
              <p className="font-mono text-5xl font-semibold leading-none">{absences(w)}</p>
            </div>
            <div className="text-end text-sm text-white/80">
              <p>Section 2 · {s.code}</p>
              <p>Week 7 of term</p>
            </div>
          </div>
          <Counts w={w} />
          <h2 className="pt-1 text-sm font-semibold">Week by week</h2>
          <ol className="flex flex-col gap-2">
            {w.map((x, i) => ({ x, i })).reverse().map(({ x, i }) => (
              <li key={i} className={cx('flex min-h-16 items-center gap-3 rounded-2xl bg-surface p-3', x === 'absent' && 'ring-1 ring-inset ring-absent/30')}>
                <Mark s={x} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline gap-2"><span className="font-semibold">Week {i + 1}</span><span className="text-xs text-muted">{WEEK_DATES[i]}</span></p>
                  <p className="truncate text-sm text-muted">{i === 1 ? 'Added by teacher · scan failed' : DETAIL[x]}{x === 'present' && i !== 1 ? ` · ${['09:12', '09:15', '', '09:08', '', '09:15'][i]}` : ''}</p>
                </div>
                <span className={cx('text-sm font-semibold', STATUS_META[x].fg)}>{STATUS_META[x].label}</span>
              </li>
            ))}
          </ol>
          <Legend className="pt-2" />
        </div>
        <BottomNav roles="student" active="record" />
      </>
    )
  }

  if (v === 'empty') {
    return (
      <>
        <TopBar title="My attendance" sub={<Id>{STUDENT.id}</Id>} />
        <div className="flex flex-1 flex-col items-center gap-4 px-6 pt-10 text-center">
          <span className="grid size-24 place-items-center rounded-[30px] bg-surface-2 text-muted"><Inbox size={44} /></span>
          <h2 className="text-[24px] font-semibold leading-tight">You're not on any subject roster yet</h2>
          <p className="text-[15px] text-muted">Rosters are imported from college lists by the faculty admin. Until then, scanning won't record attendance.</p>
          <div className="w-full rounded-2xl border-[1.5px] border-dashed border-line-strong p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Your ID — show this to the admin</p>
            <Id className="text-3xl font-semibold">{STUDENT.id}</Id>
          </div>
        </div>
        <BottomNav roles="student" active="record" />
      </>
    )
  }

  const fresh = v === 'first-use'
  return (
    <>
      <TopBar title="My attendance" sub={<><Ar>{STUDENT.nameAr}</Ar> · <Id>{STUDENT.id}</Id></>} />
      <div className="flex flex-1 flex-col gap-3 overflow-auto px-5 pb-6 no-scrollbar">
        <div role="tablist" className="grid grid-cols-2 rounded-2xl bg-surface-2 p-1">
          {(['subjects', 'history'] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cx('min-h-11 rounded-xl text-sm font-semibold capitalize', tab === t ? 'bg-surface shadow-sm' : 'text-muted')}>
              {t === 'subjects' ? 'Subjects · 3' : 'Check-in history'}
            </button>
          ))}
        </div>
        {fresh && (
          <div className="rounded-3xl bg-brand p-5 text-white dark:bg-brand-soft">
            <p className="text-lg font-semibold">Welcome — here's how check-in works</p>
            <ol className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
              {[[ScanLine, 'Scan the lab screen'], [Fingerprint, 'Confirm it\u2019s you'], [MapPin, 'Share location']].map(([I, t], i) => {
                const Icon = I as typeof ScanLine
                return (
                  <li key={i} className="flex flex-col items-center gap-2 rounded-2xl bg-white/10 p-3">
                    <Icon size={22} className="text-accent" />
                    {t as string}
                  </li>
                )
              })}
            </ol>
            <Btn variant="accent" block className="mt-4"><ScanLine size={18} />Scan in your next lab</Btn>
          </div>
        )}
        {tab === 'subjects' ? (
          <>
            {Object.keys(MY_WEEKS).map((id) => <SubjectCard key={id} id={id} fresh={fresh} onOpen={() => !fresh && setV('subject')} />)}
            {!fresh && <Legend className="px-1 pt-1" />}
          </>
        ) : fresh ? (
          <div className="flex flex-col items-center gap-2 rounded-3xl bg-surface p-8 text-center">
            <BookOpen size={28} className="text-muted" />
            <p className="font-semibold">No check-ins yet</p>
            <p className="text-sm text-muted">Each recorded check-in appears here with its time and section.</p>
          </div>
        ) : (
          <ol className="flex flex-col gap-2">
            {MY_HISTORY.map((h, i) => {
              const s = subjectById(h.subject)
              return (
                <li key={i} className="flex items-center gap-3 rounded-2xl bg-surface p-3.5">
                  <span className="flex w-14 shrink-0 flex-col items-center rounded-xl bg-present-soft py-1.5 text-present">
                    <span className="font-mono text-sm font-bold">{h.time}</span>
                    <span className="text-[10px] font-semibold uppercase">Wk {h.week}</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{s.en}</p>
                    <p className="text-xs text-muted">{h.date} · Section {h.section}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <span className="inline-flex items-center gap-1 rounded-md bg-surface-2 px-1.5 py-0.5 text-[11px] font-semibold">
                        {h.how === 'scan' ? <ScanLine size={11} /> : <Hand size={11} />}
                        {h.how === 'scan' ? 'QR scan' : 'Added by teacher'}
                      </span>
                      {h.section !== h.enrolledSection && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-brand-soft px-1.5 py-0.5 text-[11px] font-semibold text-brand dark:text-accent"><ArrowRightLeft size={11} />Other section</span>
                      )}
                    </div>
                  </div>
                  <Mark s="present" />
                </li>
              )
            })}
          </ol>
        )}
      </div>
      <BottomNav roles="student" active="record" />
    </>
  )
}

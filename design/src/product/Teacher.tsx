import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  Play,
  MonitorPlay,
  Smartphone,
  Users,
  Search,
  UserPlus,
  ScanLine,
  Hand,
  ArrowRightLeft,
  Square,
  Check,
  WifiOff,
  Radio,
  Wifi,
  Loader2,
  CircleStop,
  Info,
  Leaf,
  ChevronRight,
} from 'lucide-react'
import { Btn, Id, Ar, cx } from '../ui'
import { TopBar, Sheet, BottomNav } from './shell'
import { SUBJECTS, ROSTER } from '../data'

export type TeachStep = 'start' | 'pair' | 'live' | 'end-confirm' | 'ended'
export type ProjState = 'waiting' | 'connected' | 'disconnected' | 'ended'

const CHECKINS = [
  { id: '0021856', ar: 'هاجر أشرف عبد الباسط', t: '10:31', how: 'scan' as const },
  { id: '0021633', ar: 'سلمى خالد فؤاد', t: '10:30', how: 'scan' as const, other: 3 },
  { id: '0021744', ar: 'فاطمة الزهراء حسن عبد المنعم', t: '10:29', how: 'scan' as const },
  { id: '0019284', ar: 'أحمد سمير عبد الحميد', t: '10:27', how: 'manual' as const },
  { id: '0021590', ar: 'نور الهدى إبراهيم السيد', t: '10:26', how: 'scan' as const },
]

const ELIGIBLE = ROSTER.filter((r) => ['0021718', '0021502', '0020815'].includes(r.id))

function SubjectPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold">Subject</legend>
      {SUBJECTS.filter((s) => s.teacher.includes('Hebatallah')).map((s) => (
        <label key={s.id} className={cx('flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border-[1.5px] bg-surface p-3.5', value === s.id ? 'border-brand ring-2 ring-brand/20' : 'border-line')}>
          <input type="radio" name="subj" className="sr-only" checked={value === s.id} onChange={() => onChange(s.id)} />
          <span className={cx('grid size-6 shrink-0 place-items-center rounded-full border-2', value === s.id ? 'border-brand bg-brand text-brand-ink' : 'border-line-strong')}>{value === s.id && <Check size={13} strokeWidth={3} />}</span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold leading-tight">{s.en}</span>
            <span className="block text-sm text-muted"><Ar>{s.ar}</Ar> · {s.code}</span>
          </span>
        </label>
      ))}
    </fieldset>
  )
}

function SectionPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">Section</legend>
      <div className="flex flex-wrap gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-pressed={value === n} onClick={() => onChange(n)} className={cx('grid size-12 place-items-center rounded-xl font-mono text-lg font-semibold', value === n ? 'bg-brand text-brand-ink' : 'bg-surface ring-1 ring-inset ring-line-strong')}>
            {n}
          </button>
        ))}
        <button type="button" className="min-h-12 rounded-xl px-3 text-sm font-semibold text-muted ring-1 ring-inset ring-line">Other…</button>
      </div>
    </fieldset>
  )
}

export function CodeBoxes({ value, size = 'md' }: { value: string; size?: 'md' | 'xl' }) {
  return (
    <div className={cx('flex justify-center', size === 'xl' ? 'gap-4' : 'gap-2')} dir="ltr">
      {Array.from({ length: 6 }).map((_, i) => (
        <span key={i} className={cx('grid place-items-center font-mono font-semibold', size === 'xl' ? 'h-36 w-28 rounded-3xl bg-white/8 text-[88px] ring-2 ring-white/20' : 'h-16 w-12 rounded-xl bg-surface text-3xl ring-[1.5px] ring-inset', size === 'md' && (value[i] ? 'ring-brand' : 'ring-line-strong'), i === 2 && (size === 'xl' ? 'me-8' : 'me-3'))}>
          {value[i] ?? ''}
        </span>
      ))}
    </div>
  )
}

function ProjectorChip({ state }: { state: ProjState }) {
  const m = {
    waiting: ['bg-surface-2 text-muted', Loader2, 'Projector not paired'],
    connected: ['bg-present-soft text-present', Wifi, 'Projector connected'],
    disconnected: ['bg-absent-soft text-absent', WifiOff, 'Projector disconnected'],
    ended: ['bg-surface-2 text-muted', CircleStop, 'Session ended'],
  }[state] as [string, typeof Wifi, string]
  const I = m[1]
  return <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', m[0])}><I size={13} className={state === 'waiting' ? 'animate-spin' : ''} />{m[2]}</span>
}

export function CheckinList({ extra = [] as typeof CHECKINS }) {
  return (
    <ol className="flex flex-col divide-y divide-line rounded-2xl bg-surface">
      {[...extra, ...CHECKINS].map((c) => (
        <li key={c.id} className="flex min-h-14 items-center gap-3 px-3.5 py-2">
          <span className={cx('grid size-9 shrink-0 place-items-center rounded-xl', c.how === 'scan' ? 'bg-present-soft text-present' : 'bg-brand-soft text-brand dark:text-accent')}>
            {c.how === 'scan' ? <ScanLine size={16} /> : <Hand size={16} />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold"><Ar>{c.ar}</Ar></span>
            <span className="flex items-center gap-2 text-xs text-muted">
              <Id>{c.id}</Id>
              {c.how === 'manual' && <span>· added by you</span>}
              {'other' in c && c.other && <span className="inline-flex items-center gap-1 font-semibold text-brand dark:text-accent"><ArrowRightLeft size={11} />from Section {c.other}</span>}
            </span>
          </span>
          <span className="font-mono text-xs text-muted">{c.t}</span>
        </li>
      ))}
    </ol>
  )
}

export function ManualAdd({ onAdd }: { onAdd?: (id: string) => void }) {
  const [q, setQ] = useState('محمود')
  const [added, setAdded] = useState<string[]>([])
  const list = ELIGIBLE.filter((r) => !added.includes(r.id))
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-surface p-3.5">
      <p className="flex items-center gap-2 text-sm font-semibold"><UserPlus size={16} />Add a student whose scan failed</p>
      <label className="flex min-h-12 items-center gap-2 rounded-xl border-[1.5px] border-line-strong bg-bg px-3 focus-within:border-brand">
        <Search size={17} className="shrink-0 text-muted" />
        <span className="sr-only">Name or ID</span>
        <input dir="auto" value={q} onChange={(e) => setQ(e.target.value)} className="min-w-0 flex-1 bg-transparent text-base outline-none" placeholder="Name or ID" />
      </label>
      <p className="text-xs text-muted">Only students on this subject's roster who haven't checked in are listed.</p>
      <ul className="flex flex-col gap-1.5">
        {list.map((r) => (
          <li key={r.id} className="flex min-h-14 items-center gap-2 rounded-xl bg-surface-2 px-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold"><Ar>{r.ar}</Ar></span>
              <span className="text-xs text-muted"><Id>{r.id}</Id> · Section {r.section}</span>
            </span>
            <Btn variant="secondary" onClick={() => { setAdded([...added, r.id]); onAdd?.(r.id) }}>Mark present</Btn>
          </li>
        ))}
      </ul>
    </div>
  )
}

function EndSheet({ onCancel, onEnd, count }: { onCancel: () => void; onEnd: () => void; count: number }) {
  return (
    <Sheet onClose={onCancel} title="End session">
      <span className="grid size-14 place-items-center rounded-2xl bg-absent-soft text-absent"><Square size={24} /></span>
      <h2 className="mt-4 text-[22px] font-semibold leading-tight">End Plant Physiology Lab, Section 2?</h2>
      <ul className="mt-3 flex flex-col gap-2 text-sm text-muted">
        <li className="flex gap-2"><Users size={16} className="mt-0.5 shrink-0" /><span><strong className="text-ink">{count} students</strong> checked in will stay recorded.</span></li>
        <li className="flex gap-2"><ScanLine size={16} className="mt-0.5 shrink-0" />The projector QR stops working immediately.</li>
        <li className="flex gap-2"><Info size={16} className="mt-0.5 shrink-0" />You can still correct marks later in the register.</li>
      </ul>
      <div className="mt-5 flex flex-col gap-2">
        <Btn variant="danger" size="lg" block onClick={onEnd}>End session for everyone</Btn>
        <Btn variant="secondary" size="lg" block onClick={onCancel}>Keep session running</Btn>
      </div>
    </Sheet>
  )
}

export function TeacherSession({
  step: stepProp,
  onStep,
  projector = 'connected',
}: {
  step?: TeachStep
  onStep?: (s: TeachStep) => void
  projector?: ProjState
}) {
  const [stepLocal, setLocal] = useState<TeachStep>(stepProp ?? 'start')
  useEffect(() => { if (stepProp) setLocal(stepProp) }, [stepProp])
  const step = stepLocal
  const go = (s: TeachStep) => { setLocal(s); onStep?.(s) }
  const [subject, setSubject] = useState('phys')
  const [section, setSection] = useState(2)
  const [code, setCode] = useState('')
  const [added, setAdded] = useState(0)

  if (step === 'start')
    return (
      <>
        <TopBar title="Start a session" sub="Students scan the projector to check in" />
        <div className="flex flex-1 flex-col gap-5 overflow-auto px-5 pb-4 no-scrollbar">
          <SubjectPicker value={subject} onChange={setSubject} />
          <SectionPicker value={section} onChange={setSection} />
          <p className="flex items-start gap-2 rounded-xl bg-surface-2 p-3 text-xs text-muted"><ArrowRightLeft size={15} className="mt-px shrink-0" />Any student on this subject's roster can check in, even from another section.</p>
        </div>
        <div className="p-5 pt-2">
          <Btn variant="accent" size="lg" block onClick={() => go('pair')}><Play size={20} />Start Section {section}</Btn>
        </div>
        <BottomNav roles="teacher" active="sessions" />
      </>
    )

  if (step === 'pair')
    return (
      <>
        <TopBar title="Connect the projector" sub="Plant Physiology Lab · Section 2" onBack={() => go('start')} right={<span className="me-2"><ProjectorChip state="waiting" /></span>} />
        <div className="flex flex-1 flex-col gap-5 overflow-auto px-5 pb-4 no-scrollbar">
          <div className="flex items-start gap-3 rounded-2xl bg-surface p-4">
            <MonitorPlay size={22} className="mt-0.5 shrink-0 text-brand dark:text-accent" />
            <p className="text-sm">On the lab computer, open <strong className="font-mono">attendance…/screen</strong>. Type the six-digit code it shows.</p>
          </div>
          <div className="flex flex-col gap-3">
            <p className="text-sm font-semibold">Code on the projector</p>
            <CodeBoxes value={code} />
            <div className="grid grid-cols-3 gap-2" dir="ltr">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) => (
                <button key={i} disabled={!k} onClick={() => setCode(k === '⌫' ? code.slice(0, -1) : (code + k).slice(0, 6))} className={cx('min-h-12 rounded-xl font-mono text-xl font-semibold', k ? 'bg-surface ring-1 ring-inset ring-line active:bg-surface-2' : 'invisible')} aria-label={k === '⌫' ? 'Delete' : k}>
                  {k}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-2 p-5 pt-2">
          <Btn variant="accent" size="lg" block onClick={() => { if (code.length < 6) setCode('482913'); else go('live') }}>
            {code.length < 6 ? 'Fill demo code 482 913' : <><MonitorPlay size={19} />Connect projector</>}
          </Btn>
          <Btn variant="ghost" block onClick={() => go('live')}><Smartphone size={17} />No projector — show the QR on this phone</Btn>
        </div>
      </>
    )

  const ended = step === 'ended'
  const count = 23 + added
  return (
    <>
      <TopBar title="Plant Physiology Lab" sub={<>Section 2 · started 10:05{ended && ' · ended 11:48'}</>} onBack={() => go('start')} />
      <div className="flex flex-1 flex-col gap-3 overflow-auto px-5 pb-4 no-scrollbar">
        <div className={cx('flex items-center gap-4 rounded-3xl p-5', ended ? 'bg-surface' : 'bg-brand text-white dark:bg-brand-soft')}>
          <div className="flex-1">
            <p className={cx('flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider', ended ? 'text-muted' : 'text-accent')}>
              {ended ? <CircleStop size={14} /> : <Radio size={14} />}{ended ? 'Session ended' : 'Live · scanning open'}
            </p>
            <p className="mt-1 flex items-baseline gap-2"><span className="font-mono text-5xl font-semibold leading-none">{count}</span><span className={ended ? 'text-muted' : 'text-white/80'}>checked in</span></p>
          </div>
          {!ended && <ProjectorChip state={projector} />}
        </div>
        {projector === 'disconnected' && !ended && (
          <div className="flex items-start gap-3 rounded-2xl bg-absent-soft p-3.5 text-sm text-absent">
            <WifiOff size={18} className="mt-0.5 shrink-0" />
            <span className="flex-1"><strong className="block">Projector lost connection</strong>It reconnects by itself. Students can't scan until it does.</span>
          </div>
        )}
        {!ended && <ManualAdd onAdd={() => setAdded((n) => n + 1)} />}
        <h2 className="flex items-center justify-between pt-1 text-sm font-semibold">Latest check-ins<span className="text-xs font-medium text-muted">newest first</span></h2>
        <CheckinList />
      </div>
      <div className="p-5 pt-2">
        {ended ? (
          <Btn size="lg" block>Open in register <ChevronRight size={18} /></Btn>
        ) : (
          <Btn variant="secondary" size="lg" block onClick={() => go('end-confirm')} className="text-absent ring-absent/40"><Square size={18} />End session</Btn>
        )}
      </div>
      {step === 'end-confirm' && <EndSheet count={count} onCancel={() => go('live')} onEnd={() => go('ended')} />}
    </>
  )
}

/* ---------------- Projector: separate full-screen view ---------------- */

export function Projector({ state, count = 23 }: { state: ProjState; count?: number }) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (state !== 'connected') return
    const t = setInterval(() => setTick((n) => n + 1), 4000)
    return () => clearInterval(t)
  }, [state])

  return (
    <div className="flex h-full flex-col bg-[#070b09] text-white">
      <div className="flex items-center justify-between px-12 pt-8">
        <span className="flex items-center gap-3 text-xl font-semibold"><span className="grid size-10 place-items-center rounded-xl bg-white/10"><Leaf size={20} className="text-[#c6e85a]" /></span>Attendance · Faculty of Agriculture</span>
        {state === 'connected' && <span className="flex items-center gap-2 rounded-full bg-[#163825] px-4 py-2 text-lg font-semibold text-[#6fd394]"><Wifi size={20} />Connected</span>}
        {state === 'disconnected' && <span className="flex items-center gap-2 rounded-full bg-[#3d1c19] px-4 py-2 text-lg font-semibold text-[#ff8f84]"><WifiOff size={20} />Reconnecting…</span>}
      </div>

      {state === 'waiting' && (
        <div className="flex flex-1 flex-col items-center justify-center gap-10 text-center">
          <div>
            <p className="text-3xl font-semibold">Lab screen</p>
            <p className="mt-3 text-2xl text-white/70">Teacher: start a session on your phone, then type this code</p>
          </div>
          <CodeBoxes value="482913" size="xl" />
          <p className="flex items-center gap-3 text-xl text-white/60"><Loader2 size={22} className="animate-spin" />Waiting for a teacher to connect · new code in 4:32</p>
        </div>
      )}

      {(state === 'connected' || state === 'disconnected') && (
        <div className="flex flex-1 items-center gap-16 px-16 pb-10">
          <div className="relative shrink-0 rounded-[36px] bg-white p-8">
            <QRCodeSVG value={`https://attendance.practical-asu.workers.dev/s/PH2-${tick}`} size={500} level="M" bgColor="#ffffff" fgColor="#000000" className={state === 'disconnected' ? 'opacity-10 blur-sm' : ''} />
            {state === 'disconnected' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-[36px] text-center text-[#15201b]">
                <WifiOff size={72} />
                <p className="text-4xl font-semibold">Scanning paused</p>
                <p className="max-w-sm text-xl text-[#55605a]">This screen lost its connection. It reconnects automatically — keep it open.</p>
              </div>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-8">
            <div>
              <p className="text-2xl font-semibold text-[#c6e85a]">Scan to check in</p>
              <h1 className="mt-2 text-[64px] font-semibold leading-[1.05] tracking-tight">Plant Physiology Lab</h1>
              <p className="mt-2 text-4xl text-white/80" dir="rtl" lang="ar">فسيولوجيا النبات — عملي</p>
            </div>
            <div className="flex gap-4">
              <div className="rounded-3xl bg-white/8 px-8 py-5">
                <p className="text-xl text-white/60">Section</p>
                <p className="font-mono text-7xl font-semibold">2</p>
              </div>
              <div className="flex-1 rounded-3xl bg-[#c6e85a] px-8 py-5 text-[#15201b]">
                <p className="text-xl font-semibold opacity-75">Checked in</p>
                <p className="font-mono text-7xl font-semibold">{count}</p>
              </div>
            </div>
            {state === 'connected' && (
              <div className="flex items-center gap-4 text-xl text-white/60">
                <span className="h-2 w-60 overflow-hidden rounded-full bg-white/15"><span key={tick} className="block h-full origin-left animate-[shrink_4s_linear] rounded-full bg-[#c6e85a]" /></span>
                Code refreshes every few seconds
              </div>
            )}
          </div>
        </div>
      )}

      {state === 'ended' && (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
          <span className="grid size-28 place-items-center rounded-full bg-white/10"><CircleStop size={56} /></span>
          <p className="text-6xl font-semibold">Session ended</p>
          <p className="text-3xl text-white/70">Plant Physiology Lab · Section 2 · <span className="font-mono">31</span> checked in</p>
          <p className="text-2xl text-white/50">Scanning is closed. Ask your teacher if your check-in is missing.</p>
        </div>
      )}
    </div>
  )
}

import { useEffect, useState, type ReactNode } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  ArrowLeft,
  X,
  Flashlight,
  ScanLine,
  Fingerprint,
  MapPin,
  Camera,
  CameraOff,
  Check,
  CheckCheck,
  TimerOff,
  WifiOff,
  UserX,
  Loader2,
  Info,
  RotateCcw,
  ArrowRightLeft,
  Settings,
  CircleSlash,
} from 'lucide-react'
import { Btn, Id, Ar, cx } from '../ui'
import { STUDENT } from '../data'

export type CheckState =
  | 'permission'
  | 'camera'
  | 'blocked'
  | 'confirm'
  | 'locating'
  | 'success'
  | 'expired'
  | 'outside'
  | 'not-enrolled'
  | 'duplicate'
  | 'network'

export type Outcome = 'success' | 'outside' | 'duplicate' | 'network' | 'expired' | 'not-enrolled'

/* A projected QR seen through the phone camera. Built from layers, not a photo. */
export function CameraScene({ dim }: { dim?: boolean }) {
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: 'radial-gradient(120% 80% at 50% 38%, #34423b 0%, #050807 72%)' }} aria-hidden>
      <div className="absolute inset-x-0 top-[16%] mx-auto flex h-[290px] w-[320px] items-center justify-center rounded-sm bg-[#e9ece6] shadow-[0_0_80px_20px_rgba(230,240,230,.16)]" style={{ transform: 'perspective(600px) rotateX(8deg) rotateZ(-3deg)', opacity: dim ? 0.35 : 0.92 }}>
        <QRCodeSVG value="https://attendance.practical-asu.workers.dev/s/7QX2-PH2" size={180} bgColor="#e9ece6" fgColor="#111" />
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(transparent_55%,rgba(0,0,0,.6))]" />
    </div>
  )
}

/* Every result screen starts with this: it answers "was I recorded?" before anything else. */
export function RecordBadge({ kind }: { kind: 'recorded' | 'not-recorded' | 'checking' }) {
  const m = {
    recorded: { t: 'Attendance recorded', I: CheckCheck, c: 'bg-present-soft text-present' },
    'not-recorded': { t: 'Not recorded', I: CircleSlash, c: 'bg-absent-soft text-absent' },
    checking: { t: 'Not recorded yet', I: Loader2, c: 'bg-pending-soft text-pending' },
  }[kind]
  return (
    <span role="status" className={cx('inline-flex items-center gap-1.5 self-start rounded-full py-1.5 ps-2 pe-3 text-xs font-bold uppercase tracking-wider', m.c)}>
      <m.I size={15} strokeWidth={2.6} className={kind === 'checking' ? 'animate-spin' : ''} />
      {m.t}
    </span>
  )
}

function Steps({ at }: { at: 0 | 1 | 2 }) {
  return (
    <ol className="flex items-center gap-2 text-xs font-semibold" aria-label={`Step ${at + 1} of 3`}>
      {[
        [ScanLine, 'Scan'],
        [Fingerprint, 'You'],
        [MapPin, 'Place'],
      ].map(([I, t], i) => {
        const Icon = I as typeof ScanLine
        return (
          <li key={i} className={cx('flex flex-1 items-center justify-center gap-1.5 rounded-full px-2 py-2', i < at ? 'bg-present-soft text-present' : i === at ? 'bg-brand text-brand-ink' : 'bg-surface-2 text-muted')}>
            {i < at ? <Check size={14} strokeWidth={3} /> : <Icon size={14} />}
            {t as string}
          </li>
        )
      })}
    </ol>
  )
}

function ResultLayout({
  badge,
  icon,
  tone,
  title,
  children,
  primary,
  secondary,
  onClose,
}: {
  badge: 'recorded' | 'not-recorded' | 'checking'
  icon: ReactNode
  tone: 'absent' | 'pending' | 'present' | 'neutral'
  title: string
  children: ReactNode
  primary: ReactNode
  secondary?: ReactNode
  onClose?: () => void
}) {
  const toneCls = { absent: 'bg-absent-soft text-absent', pending: 'bg-pending-soft text-pending', present: 'bg-present-soft text-present', neutral: 'bg-surface-2 text-ink' }[tone]
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center justify-between px-3">
        <button onClick={onClose} aria-label="Close" className="grid size-11 place-items-center rounded-full hover:bg-surface-2"><X size={20} /></button>
        <span className="text-sm font-semibold text-muted">Check in</span>
        <span className="size-11" />
      </div>
      <div className="flex flex-1 flex-col gap-4 overflow-auto px-6 pt-4 no-scrollbar">
        <RecordBadge kind={badge} />
        <span className={cx('pop grid size-20 place-items-center rounded-[26px]', toneCls)}>{icon}</span>
        <h1 className="text-[27px] font-semibold leading-[1.15] tracking-tight">{title}</h1>
        {children}
      </div>
      <div className="flex flex-col gap-2 p-5 pb-7">
        {primary}
        {secondary}
      </div>
    </div>
  )
}

export default function CheckIn({
  initial = 'permission',
  outcome = 'success',
  auto = false,
  onState,
}: {
  initial?: CheckState
  outcome?: Outcome
  auto?: boolean
  onState?: (s: CheckState) => void
}) {
  const [s, setS] = useState<CheckState>(initial)
  const go = (n: CheckState) => { setS(n); onState?.(n) }

  useEffect(() => setS(initial), [initial])
  useEffect(() => {
    if (s === 'camera' && auto) {
      const t = setTimeout(() => go(outcome === 'expired' ? 'expired' : outcome === 'not-enrolled' ? 'not-enrolled' : 'confirm'), 2200)
      return () => clearTimeout(t)
    }
    if (s === 'locating') {
      const t = setTimeout(() => go(outcome === 'expired' || outcome === 'not-enrolled' ? 'success' : outcome), 1900)
      return () => clearTimeout(t)
    }
  }, [s, auto, outcome])

  const scanAgain = (
    <Btn variant="accent" size="lg" block onClick={() => go('camera')}>
      <ScanLine size={20} />
      Scan the code again
    </Btn>
  )

  switch (s) {
    case 'permission':
      return (
        <div className="flex flex-1 flex-col">
          <div className="flex items-center px-3"><button aria-label="Back" className="grid size-11 place-items-center rounded-full hover:bg-surface-2"><ArrowLeft size={20} /></button></div>
          <div className="flex flex-1 flex-col gap-5 px-6 pt-2">
            <Steps at={0} />
            <div className="relative mx-auto mt-6 grid size-44 place-items-center">
              <span className="absolute inset-0 rounded-[48px] bg-brand-soft" />
              <span className="absolute inset-5 rounded-[36px] bg-brand" />
              <Camera size={56} className="relative text-accent" />
            </div>
            <h1 className="mt-2 text-center text-[27px] font-semibold leading-tight tracking-tight">Allow the camera to scan the lab code</h1>
            <p className="text-center text-[15px] text-muted">Your browser asks next. Choose <strong className="text-ink">Allow</strong>. The camera is only used on this screen.</p>
          </div>
          <div className="flex flex-col gap-2 p-5 pb-7">
            <Btn variant="accent" size="lg" block onClick={() => go('camera')}><Camera size={20} />Continue</Btn>
            <Btn variant="ghost" block onClick={() => go('blocked')}>Preview: camera denied</Btn>
          </div>
        </div>
      )

    case 'camera':
      return (
        <div data-bar="light" className="relative -mt-11 flex flex-1 flex-col pt-11 text-white" style={{ background: '#050807' }}>
          <CameraScene />
          <div className="relative flex items-center justify-between px-4">
            <button onClick={() => go('permission')} aria-label="Back" className="grid size-11 place-items-center rounded-full bg-black/50 backdrop-blur"><ArrowLeft size={18} /></button>
            <span className="rounded-full bg-black/50 px-3 py-1.5 text-xs font-semibold backdrop-blur">Step 1 of 3 · Scan</span>
            <button aria-label="Torch" className="grid size-11 place-items-center rounded-full bg-black/50 backdrop-blur"><Flashlight size={18} /></button>
          </div>
          <button
            onClick={() => go(outcome === 'expired' ? 'expired' : outcome === 'not-enrolled' ? 'not-enrolled' : 'confirm')}
            aria-label="Viewfinder — tap to simulate a successful scan"
            className="relative mx-auto mt-14 size-[260px]"
            style={{ ['--scan-h' as string]: '252px' }}
          >
            {['top-0 start-0 border-t-4 border-s-4 rounded-ss-3xl', 'top-0 end-0 border-t-4 border-e-4 rounded-se-3xl', 'bottom-0 start-0 border-b-4 border-s-4 rounded-es-3xl', 'bottom-0 end-0 border-b-4 border-e-4 rounded-ee-3xl'].map((c) => (
              <span key={c} className={`absolute size-14 border-accent ${c}`} />
            ))}
            <span className="scanline absolute inset-x-3 top-1 h-0.5 rounded-full bg-accent shadow-[0_0_14px_3px_var(--accent)]" />
          </button>
          <div className="relative mt-auto rounded-t-[28px] bg-bg p-5 pb-7 text-ink">
            <p className="text-xl font-semibold">Point at the lab screen</p>
            <p className="mt-1 text-sm text-muted">The code changes every few seconds — scan the one showing now. Hold 20–40 cm away.</p>
            <div className="mt-4"><Steps at={0} /></div>
          </div>
        </div>
      )

    case 'blocked':
      return (
        <ResultLayout
          badge="not-recorded"
          tone="absent"
          icon={<CameraOff size={38} />}
          title="The camera is blocked for this site"
          onClose={() => go('permission')}
          primary={<Btn variant="accent" size="lg" block onClick={() => go('camera')}><RotateCcw size={19} />I've allowed it — try again</Btn>}
          secondary={<Btn variant="ghost" block>Can't fix it? Ask your teacher to mark you</Btn>}
        >
          <p className="text-[15px] text-muted">Turn the camera back on, then come back here.</p>
          <ol className="flex flex-col gap-2">
            {[
              ['iPhone · Safari', 'Tap aA in the address bar → Website Settings → Camera → Allow'],
              ['Android · Chrome', 'Tap the icon left of the address → Permissions → Camera → Allow'],
            ].map(([t, d]) => (
              <li key={t} className="flex gap-3 rounded-2xl bg-surface p-3.5">
                <Settings size={18} className="mt-0.5 shrink-0 text-brand dark:text-accent" />
                <span className="text-sm"><strong className="block">{t}</strong><span className="text-muted">{d}</span></span>
              </li>
            ))}
          </ol>
        </ResultLayout>
      )

    case 'confirm':
      return (
        <div className="flex flex-1 flex-col">
          <div className="flex items-center px-3"><button onClick={() => go('camera')} aria-label="Back to camera" className="grid size-11 place-items-center rounded-full hover:bg-surface-2"><ArrowLeft size={20} /></button></div>
          <div className="flex flex-1 flex-col gap-4 overflow-auto px-5 no-scrollbar">
            <Steps at={1} />
            <div className="flex items-center gap-2 rounded-2xl bg-present-soft p-3 text-sm font-semibold text-present"><Check size={18} strokeWidth={3} />Code read. Confirm it's you to finish.</div>
            <div className="rounded-3xl bg-surface p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">You are</p>
              <p className="mt-2 text-[22px] font-semibold leading-snug"><Ar>{STUDENT.nameAr}</Ar></p>
              <p className="text-sm text-muted">{STUDENT.nameEn}</p>
              <p className="mt-3 inline-flex items-center gap-2 rounded-lg bg-surface-2 px-2.5 py-1 text-sm"><span className="text-muted">ID</span><Id className="font-semibold">{STUDENT.id}</Id></p>
            </div>
            <div className="rounded-3xl bg-surface p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Checking in to</p>
              <p className="mt-1 text-lg font-semibold">Soil Chemistry Lab</p>
              <p className="text-sm text-muted"><Ar>كيمياء الأراضي — عملي</Ar></p>
              <div className="mt-3 flex items-start gap-2 rounded-xl bg-brand-soft p-3 text-sm">
                <ArrowRightLeft size={17} className="mt-0.5 shrink-0 text-brand dark:text-accent" />
                <span><strong>Section 3.</strong> Your usual section is 2 — attending another section of the same subject is allowed.</span>
              </div>
            </div>
            <p className="flex items-start gap-2 px-1 text-xs text-muted"><MapPin size={15} className="mt-px shrink-0" />Next, your phone asks to share your location and unlock. Location is checked against the campus area, not stored.</p>
          </div>
          <div className="flex flex-col gap-2 p-5 pb-7">
            <Btn variant="accent" size="lg" block onClick={() => go('locating')}><Fingerprint size={20} />Record my attendance</Btn>
            <Btn variant="ghost" block>Not you? Sign out</Btn>
          </div>
        </div>
      )

    case 'locating':
      return (
        <div className="flex flex-1 flex-col px-6 pt-4">
          <Steps at={2} />
          <div className="flex flex-1 flex-col items-center justify-center gap-6">
            <div className="relative grid size-40 place-items-center">
              <span className="absolute inset-0 animate-ping rounded-full bg-brand-soft" />
              <span className="relative grid size-28 place-items-center rounded-full bg-brand text-accent"><MapPin size={44} /></span>
            </div>
            <RecordBadge kind="checking" />
            <ul className="flex w-full flex-col gap-2 text-sm">
              {[['Passkey confirmed', true], ['Checking you are on campus…', false], ['Saving your attendance', false]].map(([t, d], i) => (
                <li key={i} className="flex min-h-11 items-center gap-3 rounded-xl bg-surface px-3.5">
                  {d ? <Check size={18} strokeWidth={3} className="text-present" /> : i === 1 ? <Loader2 size={18} className="animate-spin text-pending" /> : <span className="size-[18px] rounded-full border-2 border-line-strong" />}
                  <span className={d ? '' : i === 1 ? 'font-semibold' : 'text-muted'}>{t as string}</span>
                </li>
              ))}
            </ul>
            <p className="text-center text-xs text-muted">Keep this screen open.</p>
          </div>
        </div>
      )

    case 'success':
      return (
        <div data-bar="light" className="-mt-11 flex flex-1 flex-col bg-brand pt-11 text-white dark:bg-brand-soft">
          <div className="flex flex-1 flex-col items-center justify-center px-6">
            <span className="pop grid size-32 place-items-center rounded-full bg-accent text-accent-ink"><Check size={64} strokeWidth={3} /></span>
            <p className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-white/14 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em]"><CheckCheck size={14} />Present</p>
            <h1 className="mt-3 text-center text-[32px] font-semibold leading-tight">Attendance recorded</h1>
            <p className="mt-1 text-center text-white/80">You're done — no need to scan again.</p>
          </div>
          <div className="m-4 rounded-[24px] bg-surface p-5 text-ink" aria-label="Receipt">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-semibold leading-tight">Soil Chemistry Lab</p>
                <p className="text-sm text-muted"><Ar>كيمياء الأراضي — عملي</Ar></p>
              </div>
              <span className="rounded-lg bg-surface-2 px-2 py-1 font-mono text-xs font-semibold">SOIL 231</span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[['Section', '3'], ['Time', '10:42'], ['Week', '7']].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-bg py-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{k}</p>
                  <p className="font-mono text-lg font-semibold">{v}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 flex justify-between text-xs text-muted"><span>Mon 16 Mar 2026</span><span><Id>{STUDENT.id}</Id></span></p>
            <Btn block className="mt-4">View my attendance</Btn>
          </div>
        </div>
      )

    case 'duplicate':
      return (
        <ResultLayout
          badge="recorded"
          tone="present"
          icon={<CheckCheck size={40} />}
          title="You're already checked in"
          primary={<Btn size="lg" block>Done</Btn>}
          secondary={<Btn variant="ghost" block>View my attendance</Btn>}
        >
          <p className="text-[15px] text-muted">Your attendance for this session was saved earlier. <strong className="text-ink">Don't scan again.</strong></p>
          <div className="flex items-center gap-3 rounded-2xl bg-surface p-4">
            <span className="grid size-11 place-items-center rounded-xl bg-present-soft font-mono text-sm font-bold text-present">10:42</span>
            <span className="text-sm"><strong className="block">Soil Chemistry Lab · Section 3</strong><span className="text-muted">Recorded today at 10:42</span></span>
          </div>
        </ResultLayout>
      )

    case 'expired':
      return (
        <ResultLayout
          badge="not-recorded"
          tone="pending"
          icon={<TimerOff size={38} />}
          title="That code has expired"
          onClose={() => go('camera')}
          primary={scanAgain}
        >
          <p className="text-[15px] text-muted">Lab codes refresh every few seconds so they can't be shared. Scan the code showing on the screen now.</p>
          <div className="flex items-center gap-4 rounded-2xl bg-surface p-4">
            <div className="relative shrink-0 opacity-40 grayscale"><QRCodeSVG value="expired" size={64} bgColor="transparent" fgColor="currentColor" /></div>
            <ArrowRightLeft size={18} className="text-muted" />
            <div className="shrink-0 rounded-lg ring-2 ring-accent"><QRCodeSVG value="fresh-code" size={64} bgColor="transparent" fgColor="currentColor" /></div>
            <p className="text-xs text-muted">Old code → the one on screen now</p>
          </div>
        </ResultLayout>
      )

    case 'outside':
      return (
        <ResultLayout
          badge="not-recorded"
          tone="absent"
          icon={<MapPin size={38} />}
          title="You seem to be outside the campus area"
          primary={<Btn variant="accent" size="lg" block onClick={() => go('locating')}><RotateCcw size={19} />Check my location again</Btn>}
          secondary={<Btn variant="ghost" block>I'm in the lab — ask teacher to mark me</Btn>}
        >
          <div className="rounded-2xl bg-surface p-4">
            <svg viewBox="0 0 300 120" className="w-full" role="img" aria-label="You are 1.4 kilometres from the campus centre, outside the 300 metre area">
              <circle cx="80" cy="60" r="46" fill="var(--present-soft)" stroke="var(--present)" strokeWidth="2" strokeDasharray="5 4" />
              <circle cx="80" cy="60" r="6" fill="var(--present)" />
              <text x="80" y="20" textAnchor="middle" fontSize="11" fill="var(--muted)" fontWeight="600">Campus · 300 m</text>
              <line x1="128" y1="60" x2="240" y2="60" stroke="var(--absent)" strokeWidth="2" strokeDasharray="4 4" />
              <text x="184" y="52" textAnchor="middle" fontSize="12" fill="var(--absent)" fontWeight="700">1.4 km</text>
              <circle cx="252" cy="60" r="16" fill="var(--absent-soft)" />
              <circle cx="252" cy="60" r="7" fill="var(--absent)" />
              <text x="252" y="96" textAnchor="middle" fontSize="11" fill="var(--muted)" fontWeight="600">You</text>
            </svg>
          </div>
          <p className="text-[15px] text-muted">If you're in the lab, step near a window, turn on precise location and try again. Accuracy now: ±85 m.</p>
        </ResultLayout>
      )

    case 'not-enrolled':
      return (
        <ResultLayout
          badge="not-recorded"
          tone="neutral"
          icon={<UserX size={38} />}
          title="You're not on the roster for this subject"
          primary={<Btn size="lg" block>See my enrolled subjects</Btn>}
          secondary={<Btn variant="ghost" block onClick={() => go('camera')}>Wrong lab? Scan again</Btn>}
        >
          <p className="text-[15px] text-muted">This code is for <strong className="text-ink">Food Science Practical</strong>. Rosters come from the college list, so an admin must add you before you can check in.</p>
          <div className="rounded-2xl border-[1.5px] border-dashed border-line-strong p-4 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Show this to the admin</p>
            <p className="mt-1 text-lg font-semibold"><Ar>{STUDENT.nameAr}</Ar></p>
            <Id className="text-[28px] font-semibold">{STUDENT.id}</Id>
          </div>
        </ResultLayout>
      )

    case 'network':
      return (
        <ResultLayout
          badge="checking"
          tone="pending"
          icon={<WifiOff size={38} />}
          title="Connection lost before saving"
          primary={<Btn variant="accent" size="lg" block onClick={() => go('locating')}><RotateCcw size={19} />Try again — no need to rescan</Btn>}
          secondary={<Btn variant="ghost" block onClick={() => go('camera')}>Scan again instead</Btn>}
        >
          <p className="text-[15px] text-muted">Your check-in did not reach the server. Reconnect to Wi-Fi or mobile data, then try again.</p>
          <div className="flex items-center gap-3 rounded-2xl bg-surface p-4">
            <div className="relative grid size-12 shrink-0 place-items-center">
              <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90"><circle cx="18" cy="18" r="15" fill="none" stroke="var(--line)" strokeWidth="4" /><circle cx="18" cy="18" r="15" fill="none" stroke="var(--pending)" strokeWidth="4" strokeDasharray="94" strokeDashoffset="38" strokeLinecap="round" /></svg>
              <span className="font-mono text-sm font-semibold">18s</span>
            </div>
            <p className="text-sm"><strong className="block">Your scan is still valid for 18 s</strong><span className="text-muted">After that, you'll need to scan the screen again.</span></p>
          </div>
          <p className="flex items-start gap-2 text-xs text-muted"><Info size={14} className="mt-px shrink-0" />Nothing is saved on your phone. It counts only after "Attendance recorded".</p>
        </ResultLayout>
      )
  }
}

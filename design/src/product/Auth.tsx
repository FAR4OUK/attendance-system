import { useState } from 'react'
import { Fingerprint, ChevronDown, KeyRound, ScanLine, MonitorPlay, ShieldCheck, Check, EyeOff, Lock, UserRoundPlus, Info } from 'lucide-react'
import { Btn, Field, inputCls, Id, Ar, cx } from '../ui'
import { Brand } from './shell'

function Hero({ title, sub }: { title: string; sub: string }) {
  return (
    <div data-bar="light" className="relative overflow-hidden rounded-b-[32px] bg-brand px-6 pt-14 pb-8 text-white dark:bg-brand-soft">
      <svg className="absolute -end-12 -top-6 opacity-15" width="230" height="230" viewBox="0 0 100 100" aria-hidden>
        <path d="M50 95C50 60 20 45 8 40c20-2 36 6 42 22 6-16 22-24 42-22-12 5-42 20-42 55Z" fill="var(--accent)" />
      </svg>
      <Brand light />
      <h1 className="mt-10 text-[30px] font-semibold leading-[1.1] tracking-tight">{title}</h1>
      <p className="mt-2 text-[15px] text-white/75">{sub}</p>
    </div>
  )
}

export function SignIn({ passwordOpen = false, error }: { passwordOpen?: boolean; error?: string }) {
  const [open, setOpen] = useState(passwordOpen)
  return (
    <div className="-mt-11 flex flex-1 flex-col overflow-auto no-scrollbar">
      <Hero title="Sign in to record your lab attendance" sub="One account for every subject you're enrolled in." />
      <div className="flex flex-col gap-4 p-5">
        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-xl bg-absent-soft p-3 text-sm font-semibold text-absent">
            <Info size={17} className="mt-0.5 shrink-0" />
            {error}
          </p>
        )}
        <Btn size="lg" block>
          <Fingerprint size={22} />
          Sign in with fingerprint or face
        </Btn>
        <p className="-mt-1 text-center text-xs text-muted">Uses your phone's passkey. Screen lock PIN also works.</p>
        <div className="rounded-2xl border border-line bg-surface">
          <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-14 w-full items-center gap-3 px-4 text-start text-sm font-semibold">
            <KeyRound size={18} className="text-muted" />
            <span className="flex-1">My phone uses a password</span>
            <ChevronDown size={18} className={cx('transition', open && 'rotate-180')} />
          </button>
          {open && (
            <form className="flex flex-col gap-3 border-t border-line p-4" onSubmit={(e) => e.preventDefault()}>
              <Field label="College ID">
                <input className={cx(inputCls, 'font-mono tracking-wider')} dir="ltr" inputMode="numeric" defaultValue="0021437" autoComplete="username" />
              </Field>
              <Field label="Password">
                <input className={inputCls} type="password" defaultValue="password1" autoComplete="current-password" />
              </Field>
              <Btn variant="secondary" block>Sign in with password</Btn>
            </form>
          )}
        </div>
        <a href="#signup" className="flex min-h-12 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-brand dark:text-accent">
          <UserRoundPlus size={17} />
          New here? Create your student account
        </a>
        <div className="grid grid-cols-2 gap-2 pt-1">
          {[
            [ScanLine, 'Scan a lab QR'],
            [MonitorPlay, 'Open lab projector'],
          ].map(([I, t]) => {
            const Icon = I as typeof ScanLine
            return (
              <a key={t as string} href="#" className="flex min-h-14 items-center gap-2 rounded-xl bg-surface-2 px-3 text-sm font-semibold">
                <Icon size={18} className="text-brand dark:text-accent" />
                {t as string}
              </a>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function Register({ step: initial = 'id' }: { step?: 'id' | 'details' }) {
  const [step, setStep] = useState(initial)
  return (
    <div className="flex flex-1 flex-col overflow-auto no-scrollbar">
      <div className="px-6 pt-2 pb-5">
        <Brand />
        <div className="mt-6 flex gap-1.5" aria-label={`Step ${step === 'id' ? 1 : 2} of 2`}>
          <span className="h-1.5 flex-1 rounded-full bg-brand" />
          <span className={cx('h-1.5 flex-1 rounded-full', step === 'details' ? 'bg-brand' : 'bg-line')} />
        </div>
        <h1 className="mt-5 text-[26px] font-semibold leading-tight tracking-tight">Create your student account</h1>
        <p className="mt-1 text-sm text-muted">{step === 'id' ? 'Start with the ID printed on your college card.' : 'We found you on a college roster.'}</p>
      </div>
      {step === 'id' ? (
        <form className="flex flex-col gap-4 px-6" onSubmit={(e) => { e.preventDefault(); setStep('details') }}>
          <Field label="Your college ID" hint="Include leading zeros, e.g. 0021437">
            <input className={cx(inputCls, 'h-14 font-mono text-xl tracking-[0.2em]')} dir="ltr" inputMode="numeric" defaultValue="0021437" />
          </Field>
          <Btn size="lg" block type="submit">Next</Btn>
        </form>
      ) : (
        <form className="flex flex-col gap-4 px-6 pb-6" onSubmit={(e) => e.preventDefault()}>
          <div className="flex items-center gap-3 rounded-2xl bg-present-soft p-4">
            <span className="grid size-10 place-items-center rounded-full bg-present text-white dark:text-[#0d1411]"><Check size={20} strokeWidth={3} /></span>
            <div className="min-w-0">
              <p className="text-[17px] font-semibold leading-snug"><Ar>مريم عادل عبد الفتاح الشربيني</Ar></p>
              <p className="text-xs text-muted"><Id>0021437</Id> · on 3 subject rosters</p>
            </div>
          </div>
          <Field label="Your section number" hint="You can still attend another section of the same subject.">
            <input className={cx(inputCls, 'font-mono')} type="number" defaultValue={2} min={1} max={99} />
          </Field>
          <div className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3.5 text-sm">
            <Fingerprint size={20} className="mt-0.5 shrink-0 text-brand dark:text-accent" />
            <p>Next, your phone asks for your fingerprint, face or screen lock. That replaces a password.</p>
          </div>
          <Btn size="lg" block>Create account</Btn>
          <button type="button" className="min-h-11 text-sm font-semibold text-muted underline underline-offset-4">My phone can't use a passkey — choose a password</button>
        </form>
      )}
    </div>
  )
}

export function TeacherInvite() {
  return (
    <div className="-mt-11 flex flex-1 flex-col overflow-auto no-scrollbar">
      <Hero title="You've been invited to teach" sub="Set up how you'll sign in to Attendance." />
      <div className="flex flex-col gap-4 p-5">
        <div className="rounded-2xl border border-line bg-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Invitation</p>
          <p className="mt-1 text-lg font-semibold">Dr. Hebatallah Mostafa</p>
          <p className="text-sm text-muted"><Ar>د. هبة الله مصطفى كامل</Ar></p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand dark:text-accent">Teacher</span>
            <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold">Invited by Faculty admin</span>
          </div>
        </div>
        <ol className="flex flex-col gap-3 text-sm">
          {['This phone or computer becomes how you sign in.', 'Your device asks for fingerprint, face or screen lock.', 'The admin assigns your subjects.'].map((t, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-2 font-mono text-xs font-semibold">{i + 1}</span>
              <span className="pt-1">{t}</span>
            </li>
          ))}
        </ol>
        <Btn size="lg" block><Fingerprint size={22} />Set up my sign-in</Btn>
        <p className="text-center text-xs text-muted">This invite link works once and expires in 7 days.</p>
      </div>
    </div>
  )
}

export function FirstAdmin({ done: initialDone = false }: { done?: boolean }) {
  const [done, setDone] = useState(initialDone)
  const [token, setToken] = useState('')
  return (
    <div className="flex flex-1 flex-col overflow-auto no-scrollbar">
      <div className="px-6 pt-2 pb-4">
        <Brand />
        <span className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-pending-soft px-2.5 py-1 text-xs font-semibold text-pending">
          <Lock size={13} />
          One-time setup
        </span>
        <h1 className="mt-3 text-[26px] font-semibold leading-tight tracking-tight">Set up the first administrator</h1>
        <p className="mt-1 text-sm text-muted">This works once. Afterwards, admins are invited from Admin setup.</p>
      </div>
      {done ? (
        <div className="flex flex-col gap-4 px-6 pb-6">
          <div className="flex flex-col items-center rounded-3xl bg-brand p-6 text-center text-white dark:bg-brand-soft">
            <span className="pop grid size-16 place-items-center rounded-full bg-accent text-accent-ink"><ShieldCheck size={32} /></span>
            <p className="mt-4 text-xl font-semibold">Administrator created</p>
            <p className="mt-1 text-sm text-white/75">Passkey saved on this device.</p>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3.5 text-sm">
            <EyeOff size={18} className="mt-0.5 shrink-0 text-muted" />
            <p>The setup token has been used and cleared. It is not shown again and cannot create another admin.</p>
          </div>
          <Btn size="lg" block>Continue to Admin setup</Btn>
        </div>
      ) : (
        <form className="flex flex-col gap-4 px-6 pb-6" onSubmit={(e) => { e.preventDefault(); setToken(''); setDone(true) }}>
          <Field label="Setup token" hint="From the deployment settings. Hidden while you type.">
            <input className={cx(inputCls, 'font-mono')} type="password" autoComplete="off" value={token || '••••••••••••••'} onChange={(e) => setToken(e.target.value)} />
          </Field>
          <Field label="Your name">
            <input className={inputCls} defaultValue="Youssef Hamdy" autoComplete="name" />
          </Field>
          <Field label={<>College ID <span className="font-normal text-muted">(optional — only if you're also a student)</span></>}>
            <input className={cx(inputCls, 'font-mono tracking-wider')} dir="ltr" inputMode="numeric" defaultValue="0020815" />
          </Field>
          <div className="flex items-start gap-3 rounded-xl bg-surface-2 p-3.5 text-sm">
            <Fingerprint size={20} className="mt-0.5 shrink-0 text-brand dark:text-accent" />
            <p>Your device will ask you to confirm with fingerprint, face or screen lock to create the admin passkey.</p>
          </div>
          <Btn size="lg" block type="submit"><Fingerprint size={20} />Create administrator passkey</Btn>
        </form>
      )}
    </div>
  )
}

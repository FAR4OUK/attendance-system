import { useState } from 'react'
import { RotateCcw, Check } from 'lucide-react'
import { Phone, Desktop, Section, cx } from '../ui'
import CheckIn, { type CheckState, type Outcome } from '../product/CheckIn'
import { TeacherSession, Projector, type TeachStep, type ProjState } from '../product/Teacher'
import { AdminDesktop, type ImportStep } from '../product/Admin'

function StepList<T extends string>({ steps, at }: { steps: [T[], string][]; at: T }) {
  const idx = steps.findIndex(([keys]) => keys.includes(at))
  return (
    <ol className="flex flex-col gap-1.5">
      {steps.map(([keys, label], i) => (
        <li key={label} className={cx('flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm', i === idx ? 'bg-[#0f4a36] font-semibold text-white' : i < idx ? 'text-cv-ok' : 'text-cv-muted')}>
          <span className={cx('grid size-6 place-items-center rounded-full text-xs font-semibold', i === idx ? 'bg-[#c6e85a] text-[#15201b]' : i < idx ? 'bg-cv-ok-soft' : 'bg-cv-hover')}>{i < idx ? <Check size={13} strokeWidth={3} /> : i + 1}</span>
          {label}
          {keys.length > 0 && i === idx && keys.length === 1 && null}
        </li>
      ))}
    </ol>
  )
}

function Panel({ title, children, onRestart }: { title: string; children: React.ReactNode; onRestart: () => void }) {
  return (
    <aside className="flex w-[300px] shrink-0 flex-col gap-4 rounded-2xl bg-cv-card p-5 ring-1 ring-cv-line">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-cv-ink2">{title}</p>
        <button onClick={onRestart} className="flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-cv-brand hover:bg-cv-hover"><RotateCcw size={13} />Restart</button>
      </div>
      {children}
    </aside>
  )
}

export function StudentJourney() {
  const [k, setK] = useState(0)
  const [st, setSt] = useState<CheckState>('permission')
  const [outcome, setOutcome] = useState<Outcome>('success')
  const restart = () => { setK(k + 1); setSt('permission') }
  return (
    <div className="flex flex-wrap items-start gap-8">
      <Phone key={k} label="Student scans and confirms"><CheckIn initial="permission" auto outcome={outcome} onState={setSt} /></Phone>
      <Panel title="Journey 1 · Student" onRestart={restart}>
        <StepList<CheckState>
          at={st}
          steps={[
            [['permission', 'blocked'], 'Allow camera'],
            [['camera'], 'Scan projector QR (tap viewfinder or wait)'],
            [['confirm', 'not-enrolled'], 'Confirm identity'],
            [['locating'], 'Share location + unlock'],
            [['success', 'duplicate', 'outside', 'network', 'expired'], 'Result'],
          ]}
        />
        <div className="flex flex-col gap-2 border-t border-cv-line pt-4">
          <p className="text-xs font-semibold text-cv-ink2">Outcome to simulate</p>
          <div className="flex flex-wrap gap-1.5">
            {(['success', 'outside', 'duplicate', 'network', 'expired', 'not-enrolled'] as Outcome[]).map((o) => (
              <button key={o} aria-pressed={outcome === o} onClick={() => { setOutcome(o); restart() }} className={cx('min-h-9 rounded-lg px-2.5 text-xs font-semibold capitalize', outcome === o ? 'bg-[#0f4a36] text-white' : 'bg-cv-hover text-cv-ink2')}>
                {o.replace('-', ' ')}
              </button>
            ))}
          </div>
        </div>
      </Panel>
    </div>
  )
}

export function TeacherJourney() {
  const [k, setK] = useState(0)
  const [step, setStep] = useState<TeachStep>('start')
  const [drop, setDrop] = useState(false)
  const proj: ProjState = step === 'start' || step === 'pair' ? 'waiting' : step === 'ended' ? 'ended' : drop ? 'disconnected' : 'connected'
  return (
    <div className="flex flex-wrap items-start gap-8">
      <Phone key={k} label="Teacher phone"><TeacherSession onStep={setStep} projector={proj} /></Phone>
      <div className="flex flex-col gap-4">
        <figure className="flex flex-col gap-3">
          <p className="px-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-cv-ink">Lab projector · updates live</p>
          <div style={{ zoom: 0.5 }}><Desktop height={810} url="attendance.practical-asu.workers.dev/screen"><Projector state={proj} /></Desktop></div>
        </figure>
        <Panel title="Journey 2 · Teacher" onRestart={() => { setK(k + 1); setStep('start'); setDrop(false) }}>
          <StepList<TeachStep> at={step} steps={[[['start'], 'Pick subject and section, Start'], [['pair'], 'Type the projector\u2019s six digits'], [['live'], 'Students scan; add a failed scan'], [['end-confirm'], 'Confirm ending'], [['ended'], 'Session ended']]} />
          <label className="flex min-h-10 items-center gap-2 border-t border-cv-line pt-4 text-xs font-semibold text-cv-ink2">
            <input type="checkbox" checked={drop} onChange={(e) => setDrop(e.target.checked)} className="size-4 accent-[#0f4a36]" />
            Simulate projector losing connection
          </label>
        </Panel>
      </div>
    </div>
  )
}

export function AdminJourney() {
  const [k, setK] = useState(0)
  const [step, setStep] = useState<ImportStep>('subject')
  return (
    <div className="flex flex-col gap-6">
      <Panel title="Journey 3 · Admin roster import" onRestart={() => { setK(k + 1); setStep('subject') }}>
        <StepList<ImportStep> at={step} steps={[[['subject', 'missing-subject'], 'Choose the subject'], [['upload', 'reading', 'unreadable'], 'Upload the college PDF'], [['review'], 'Resolve 4 flagged rows'], [['confirm'], 'Confirm: Save 11 students to …'], [['saved'], 'Saved']]} />
      </Panel>
      <Desktop key={k} label="Admin desktop"><AdminDesktop importStep="subject" onImportStep={setStep} /></Desktop>
    </div>
  )
}

export default function Journeys() {
  return (
    <>
      <Section kicker="09 · Prototype" title="Journey 1 — student scans and confirms attendance" intro="Fully clickable. Tap the viewfinder (or wait two seconds) to scan. Choose an outcome on the right to rehearse each result.">
        <StudentJourney />
      </Section>
      <Section kicker="09 · Prototype" title="Journey 2 — teacher starts a session and pairs the projector" intro="The projector reacts to the phone: waiting with its code, live QR once paired, paused if the connection drops, and closed when the session ends.">
        <TeacherJourney />
      </Section>
      <Section kicker="09 · Prototype" title="Journey 3 — admin imports and confirms a PDF roster for one subject" intro="Try continuing without a subject, then pick Plant Physiology Lab, choose the PDF, fix each flagged row, and confirm.">
        <AdminJourney />
      </Section>
    </>
  )
}

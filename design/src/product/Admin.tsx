import { useState, type ReactNode } from 'react'
import {
  BookOpen,
  Users,
  UserCog,
  MapPin,
  Check,
  FileText,
  Upload,
  AlertTriangle,
  FileWarning,
  ClipboardPaste,
  Copy,
  Plus,
  Crosshair,
  LocateFixed,
  Save,
  Eye,
  CircleCheck,
  CircleX,
  ArrowRight,
  Loader2,
  Link2,
  Table2,
  Pilcrow,
  Undo2,
  Info,
} from 'lucide-react'
import { Btn, Id, Ar, cx, Field, inputCls, Tag } from '../ui'
import { StaffShell, type StaffPage } from './shell'
import { SUBJECTS, IMPORT_ROWS, type ImportRow } from '../data'

export type AdminTab = 'subjects' | 'rosters' | 'teachers' | 'location'
export type ImportStep = 'subject' | 'missing-subject' | 'upload' | 'reading' | 'unreadable' | 'review' | 'confirm' | 'saved'

function AdminTabs({ tab, onTab }: { tab: AdminTab; onTab: (t: AdminTab) => void }) {
  const items: [AdminTab, string, typeof BookOpen, string][] = [
    ['subjects', 'Subjects', BookOpen, '4'],
    ['rosters', 'Rosters', Users, '427 students'],
    ['teachers', 'Teachers', UserCog, '3'],
    ['location', 'Campus location', MapPin, 'Saved'],
  ]
  return (
    <div role="tablist" aria-label="Admin sections" className="flex gap-1 border-b border-line px-8">
      {items.map(([k, label, Icon, meta]) => (
        <button key={k} role="tab" aria-selected={tab === k} onClick={() => onTab(k)} className={cx('-mb-px flex min-h-12 items-center gap-2 border-b-[3px] px-3 text-sm font-semibold', tab === k ? 'border-brand text-ink dark:border-accent' : 'border-transparent text-muted hover:text-ink')}>
          <Icon size={17} />
          {label}
          <span className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[11px] font-semibold text-muted">{meta}</span>
        </button>
      ))}
    </div>
  )
}

export function AdminDesktop({
  tab: tabInit = 'rosters',
  importStep = 'subject',
  roles = 'teacher-admin',
  testResult,
  onNav,
  onImportStep,
}: {
  tab?: AdminTab
  importStep?: ImportStep
  roles?: 'teacher-admin' | 'student-admin'
  testResult?: 'inside' | 'outside' | null
  onNav?: (p: StaffPage) => void
  onImportStep?: (s: ImportStep) => void
}) {
  const [tab, setTab] = useState<AdminTab>(tabInit)
  return (
    <StaffShell active={tab === 'location' ? 'location' : 'admin'} roles={roles} onNav={onNav} title="Admin setup" crumbs="Staff · Admin">
      <AdminTabs tab={tab} onTab={setTab} />
      <div className="p-8 pt-6">
        {tab === 'subjects' && <Subjects />}
        {tab === 'rosters' && <ImportFlow initial={importStep} onStep={onImportStep} />}
        {tab === 'teachers' && <Teachers />}
        {tab === 'location' && <CampusLocation testResult={testResult} />}
      </div>
    </StaffShell>
  )
}

/* ---------------- Subjects ---------------- */

function Subjects() {
  return (
    <div className="grid grid-cols-[1fr_340px] gap-6">
      <div className="flex flex-col gap-3">
        {SUBJECTS.map((s) => (
          <div key={s.id} className="flex items-center gap-4 rounded-2xl bg-surface p-4 ring-1 ring-line">
            <span className="rounded-lg bg-brand-soft px-2 py-1 font-mono text-xs font-semibold text-brand dark:text-accent">{s.code}</span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{s.en}</p>
              <p className="text-sm text-muted"><Ar>{s.ar}</Ar> · term starts Sat 31 Jan · sections {s.sections.join(', ')}</p>
            </div>
            <div className="text-end text-sm">
              {s.roster ? <p className="font-mono font-semibold">{s.roster} <span className="font-sans font-normal text-muted">students</span></p> : <p className="flex items-center gap-1.5 font-semibold text-pending"><AlertTriangle size={15} />No roster yet</p>}
              <p className="text-xs text-muted">{s.teacher}</p>
            </div>
          </div>
        ))}
      </div>
      <form className="flex flex-col gap-4 self-start rounded-2xl bg-surface p-5 ring-1 ring-line" onSubmit={(e) => e.preventDefault()}>
        <p className="flex items-center gap-2 font-semibold"><Plus size={18} />Add a subject</p>
        <Field label="Subject name (English)"><input className={inputCls} placeholder="e.g. Plant Pathology Lab" /></Field>
        <Field label="Subject name (Arabic)"><input className={inputCls} dir="rtl" lang="ar" placeholder="أمراض النبات — عملي" /></Field>
        <Field label="First day of term"><input className={inputCls} type="date" defaultValue="2026-01-31" /></Field>
        <Btn type="submit">Add subject</Btn>
      </form>
    </div>
  )
}

/* ---------------- Teachers ---------------- */

function Teachers() {
  return (
    <div className="grid grid-cols-[1fr_380px] gap-6">
      <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted"><tr className="border-b border-line">{['Name', 'Roles', 'Subjects', 'Sign-in'].map((h) => <th key={h} scope="col" className="px-4 py-3 text-start font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {[
              ['Dr. Hebatallah Mostafa', 'د. هبة الله مصطفى كامل', ['Teacher', 'Admin'], 'AGR 214, MIC 205', 'Passkey'],
              ['Dr. Karim El-Sayed', 'د. كريم السيد', ['Teacher'], 'SOIL 231', 'Passkey'],
              ['Youssef Hamdy', 'يوسف حمدي عبد العزيز أبو العينين', ['Student', 'Admin'], '—', 'Passkey'],
              ['Eng. Rana Fawzy', 'م. رنا فوزي', ['Teacher'], '—', 'Invite pending'],
            ].map(([n, ar, roles, subj, st]) => (
              <tr key={n as string} className="border-b border-line last:border-0">
                <td className="px-4 py-3"><p className="font-semibold">{n as string}</p><p className="text-xs text-muted"><Ar>{ar as string}</Ar></p></td>
                <td className="px-4 py-3"><span className="flex gap-1">{(roles as string[]).map((r) => <span key={r} className="rounded-md bg-surface-2 px-2 py-0.5 text-xs font-semibold">{r}</span>)}</span></td>
                <td className="px-4 py-3 font-mono text-xs">{subj as string}</td>
                <td className="px-4 py-3">{st === 'Passkey' ? <span className="inline-flex items-center gap-1 text-present"><Check size={14} />Passkey</span> : <span className="text-pending">{st as string}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col gap-4 self-start rounded-2xl bg-surface p-5 ring-1 ring-line">
        <p className="flex items-center gap-2 font-semibold"><Link2 size={18} />Invite a teacher</p>
        <Field label="Teacher name"><input className={inputCls} defaultValue="Eng. Rana Fawzy" /></Field>
        <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-[var(--brand)]" />Also an admin</label>
        <Btn>Create invite link</Btn>
        <div className="rounded-xl bg-surface-2 p-3">
          <p className="text-xs font-semibold text-muted">One-time link · expires in 7 days</p>
          <div className="mt-1 flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate font-mono text-xs" dir="ltr">attendance.practical-asu.workers.dev/signup#inv_8KD2…</code>
            <Btn variant="secondary"><Copy size={15} />Copy</Btn>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------- Roster import ---------------- */

const STEPS = ['Subject', 'Upload PDF', 'Review', 'Save'] as const

function Stepper({ at }: { at: number }) {
  return (
    <ol className="flex items-center gap-2" aria-label={`Step ${at + 1} of 4`}>
      {STEPS.map((s, i) => (
        <li key={s} className="flex flex-1 items-center gap-2">
          <span className={cx('grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold', i < at ? 'bg-present text-white dark:text-[#0d1411]' : i === at ? 'bg-brand text-brand-ink' : 'bg-surface-2 text-muted')}>{i < at ? <Check size={16} strokeWidth={3} /> : i + 1}</span>
          <span className={cx('text-sm font-semibold', i > at && 'text-muted')}>{s}</span>
          {i < 3 && <span className={cx('h-0.5 flex-1 rounded-full', i < at ? 'bg-present' : 'bg-line')} />}
        </li>
      ))}
    </ol>
  )
}

// Makes every space visible; doubled spaces are highlighted so they're easy to catch.
function ShowSpaces({ text, on }: { text: string; on: boolean }) {
  if (!on) return <>{text}</>
  const parts = text.split(/( +)/)
  return (
    <>
      {parts.map((p, i) =>
        /^ +$/.test(p) ? (
          <span key={i} className={cx('mx-[1px] inline-block rounded-sm align-middle', p.length > 1 ? 'h-5 w-4 bg-pending/30 ring-1 ring-pending' : 'h-1 w-1.5 bg-line-strong/70')} aria-label={p.length > 1 ? 'double space' : undefined} />
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  )
}

const FLAG_TEXT: Record<NonNullable<ImportRow['flag']>, string> = {
  duplicate: 'Same ID as row 4',
  spacing: 'Double space in name',
  'short-id': 'ID has 5 digits — college IDs have 7',
  latin: 'Name uses Latin letters',
}

function Footer({ children }: { children: ReactNode }) {
  return <div className="sticky bottom-0 mt-6 flex items-center justify-between gap-4 rounded-2xl bg-surface p-4 ring-1 ring-line">{children}</div>
}

export function ImportFlow({ initial = 'subject', onStep }: { initial?: ImportStep; onStep?: (s: ImportStep) => void }) {
  const [step, setStepLocal] = useState<ImportStep>(initial)
  const setStep = (s: ImportStep) => { setStepLocal(s); onStep?.(s) }
  const [subject, setSubject] = useState<string | null>(initial === 'subject' || initial === 'missing-subject' ? null : 'phys')
  const [resolved, setResolved] = useState<Record<number, string>>(initial === 'confirm' || initial === 'saved' ? { 2: 'fixed', 6: 'skip', 7: 'fixed', 10: 'keep' } : {})
  const [filter, setFilter] = useState<'all' | 'flagged'>('all')
  const [spaces, setSpaces] = useState(true)

  const flagged = IMPORT_ROWS.filter((r) => r.flag)
  const open = flagged.filter((r) => !resolved[r.serial]).length
  const saving = IMPORT_ROWS.filter((r) => resolved[r.serial] !== 'skip').length
  const subj = SUBJECTS.find((s) => s.id === subject)
  const at = { subject: 0, 'missing-subject': 0, upload: 1, reading: 1, unreadable: 1, review: 2, confirm: 3, saved: 4 }[step]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-6">
        <div>
          <h2 className="text-lg font-semibold">Import a subject roster</h2>
          <p className="text-sm text-muted">Each subject has its own roster. A student keeps one account across subjects.</p>
        </div>
        {subj && step !== 'subject' && step !== 'missing-subject' && (
          <span className="flex items-center gap-2 rounded-xl bg-brand-soft px-3 py-2 text-sm"><span className="font-mono text-xs font-semibold">{subj.code}</span><strong>{subj.en}</strong></span>
        )}
      </div>
      <Stepper at={at} />

      {(step === 'subject' || step === 'missing-subject') && (
        <>
          {step === 'missing-subject' && (
            <p role="alert" className="flex items-center gap-2 rounded-xl bg-absent-soft px-4 py-3 text-sm font-semibold text-absent"><AlertTriangle size={17} />Choose a subject first — the roster is saved to that subject only.</p>
          )}
          <fieldset className="grid grid-cols-2 gap-3">
            <legend className="mb-3 text-sm font-semibold">Which subject is this roster for?</legend>
            {SUBJECTS.map((s) => (
              <label key={s.id} className={cx('flex min-h-20 cursor-pointer items-center gap-4 rounded-2xl bg-surface p-4 ring-inset', subject === s.id ? 'ring-2 ring-brand' : step === 'missing-subject' ? 'ring-[1.5px] ring-absent/50' : 'ring-1 ring-line')}>
                <input type="radio" name="roster-subject" className="sr-only" checked={subject === s.id} onChange={() => setSubject(s.id)} />
                <span className={cx('grid size-6 shrink-0 place-items-center rounded-full border-2', subject === s.id ? 'border-brand bg-brand text-brand-ink' : 'border-line-strong')}>{subject === s.id && <Check size={13} strokeWidth={3} />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{s.en} <span className="font-mono text-xs text-muted">{s.code}</span></span>
                  <span className="block text-sm text-muted"><Ar>{s.ar}</Ar></span>
                </span>
                <span className={cx('text-xs font-semibold', s.roster ? 'text-muted' : 'text-pending')}>{s.roster ? `${s.roster} on roster` : 'No roster yet'}</span>
              </label>
            ))}
          </fieldset>
          <Footer>
            <p className="text-sm text-muted">Subject missing? <a href="#" className="font-semibold text-brand underline underline-offset-4 dark:text-accent">Add it in Subjects</a></p>
            <Btn onClick={() => setStep(subject ? 'upload' : 'missing-subject')}>Continue to upload <ArrowRight size={17} /></Btn>
          </Footer>
        </>
      )}

      {(step === 'upload' || step === 'reading') && (
        <>
          <div className="flex flex-col items-center gap-4 rounded-3xl border-2 border-dashed border-line-strong bg-surface px-8 py-14 text-center">
            {step === 'reading' ? (
              <>
                <span className="grid size-16 place-items-center rounded-2xl bg-brand-soft text-brand dark:text-accent"><Loader2 size={30} className="animate-spin" /></span>
                <p className="text-lg font-semibold">Reading kashf_AGR214_level2.pdf</p>
                <div className="h-2 w-80 overflow-hidden rounded-full bg-surface-2"><div className="h-full w-2/3 rounded-full bg-brand" /></div>
                <p className="text-sm text-muted">Page 2 of 3 · finding student IDs and names</p>
              </>
            ) : (
              <>
                <span className="grid size-16 place-items-center rounded-2xl bg-brand-soft text-brand dark:text-accent"><Upload size={30} /></span>
                <p className="text-lg font-semibold">Drop the college PDF for {subj?.en}</p>
                <p className="max-w-md text-sm text-muted">We find the student ID and Arabic name columns. Extra columns like serial number, level and signature are ignored.</p>
                <div className="flex gap-2">
                  <Btn onClick={() => { setStep('reading'); setTimeout(() => setStep('review'), 1400) }}><FileText size={17} />Choose PDF</Btn>
                  <Btn variant="secondary"><ClipboardPaste size={17} />Paste the list instead</Btn>
                </div>
                <button onClick={() => setStep('unreadable')} className="text-xs font-semibold text-muted underline underline-offset-4">Preview: unreadable PDF</button>
              </>
            )}
          </div>
          <Footer>
            <Btn variant="ghost" onClick={() => setStep('subject')}>Change subject</Btn>
            <p className="text-sm text-muted">PDF, up to 10 MB</p>
          </Footer>
        </>
      )}

      {step === 'unreadable' && (
        <div className="flex items-start gap-5 rounded-3xl bg-surface p-6 ring-1 ring-absent/40">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-absent-soft text-absent"><FileWarning size={28} /></span>
          <div className="flex flex-1 flex-col gap-2">
            <p className="text-lg font-semibold">We couldn't read any names in scan_AGR214.pdf</p>
            <p className="text-sm text-muted">The PDF looks like a scanned photo, so it has no text to read. Nothing was saved.</p>
            <ul className="mt-1 flex flex-col gap-1 text-sm">
              <li className="flex gap-2"><Check size={16} className="mt-0.5 text-present" />Download the list from the college system as a PDF (not a scan)</li>
              <li className="flex gap-2"><Check size={16} className="mt-0.5 text-present" />Or copy the rows from Excel and paste them</li>
            </ul>
            <div className="mt-3 flex gap-2">
              <Btn onClick={() => setStep('upload')}><Upload size={17} />Choose another PDF</Btn>
              <Btn variant="secondary"><ClipboardPaste size={17} />Paste the list</Btn>
            </div>
          </div>
        </div>
      )}

      {(step === 'review' || step === 'confirm') && (
        <>
          <div className="grid grid-cols-[1fr_auto] items-start gap-4">
            <div className="flex flex-col gap-2 rounded-2xl bg-surface p-4 ring-1 ring-line">
              <p className="flex items-center gap-2 text-sm font-semibold"><FileText size={16} />kashf_AGR214_level2.pdf · 3 pages · 12 rows</p>
              <div className="flex flex-wrap items-center gap-1.5 text-xs" dir="rtl">
                {[
                  ['م', 'Serial', false],
                  ['رقم الطالب', 'Student ID', true],
                  ['الاسم', 'Name', true],
                  ['الفرقة', 'Level', false],
                  ['التوقيع', 'Signature', false],
                ].map(([ar, en, used]) => (
                  <span key={en as string} className={cx('flex flex-col items-center rounded-lg px-3 py-1.5', used ? 'bg-brand text-brand-ink' : 'bg-surface-2 text-muted line-through decoration-1')}>
                    <span className="font-semibold">{ar as string}</span>
                    <span dir="ltr" className="text-[10px] font-semibold no-underline">{used ? `→ ${en}` : `${en} · ignored`}</span>
                  </span>
                ))}
                <span dir="ltr" className="ms-2 text-muted">Columns as they appear in the PDF (right to left)</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[['Rows', 12, ''], ['Ready', 12 - flagged.length + Object.values(resolved).filter((v) => v !== 'skip').length, 'text-present'], ['To review', open, open ? 'text-pending' : 'text-present']].map(([k, v, c]) => (
                <div key={k as string} className="min-w-24 rounded-2xl bg-surface px-3 py-3 ring-1 ring-line">
                  <p className={cx('font-mono text-2xl font-semibold', c as string)}>{v as number}</p>
                  <p className="text-xs font-semibold text-muted">{k as string}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div role="tablist" className="flex rounded-xl bg-surface-2 p-1">
              {(['all', 'flagged'] as const).map((f) => (
                <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)} className={cx('min-h-10 rounded-lg px-4 text-sm font-semibold', filter === f ? 'bg-surface shadow-sm' : 'text-muted')}>
                  {f === 'all' ? 'All 12 rows' : `Flagged · ${open}`}
                </button>
              ))}
            </div>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={spaces} onChange={(e) => setSpaces(e.target.checked)} className="size-5 accent-[var(--brand)]" />
              <Pilcrow size={16} />Show spaces in names
            </label>
          </div>
          <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
            <table className="w-full text-sm">
              <thead className="bg-surface-2/60 text-xs text-muted">
                <tr>
                  <th scope="col" className="w-14 px-4 py-2.5 text-start font-semibold">Row</th>
                  <th scope="col" className="w-44 px-4 py-2.5 text-start font-semibold">Student ID <span className="font-normal">· left to right</span></th>
                  <th scope="col" className="px-4 py-2.5 text-end font-semibold"><span className="font-normal">right to left · </span>Arabic name</th>
                  <th scope="col" className="w-[380px] px-4 py-2.5 text-start font-semibold">Check</th>
                </tr>
              </thead>
              <tbody>
                {IMPORT_ROWS.filter((r) => filter === 'all' || (r.flag && !resolved[r.serial])).map((r) => {
                  const res = resolved[r.serial]
                  const skip = res === 'skip'
                  const idShown = r.flag === 'short-id' && res ? r.fix! : r.id
                  const nameShown = r.flag === 'spacing' && res ? r.fix! : r.ar
                  return (
                    <tr key={r.serial} className={cx('border-t border-line', r.flag && !res && 'bg-pending-soft/50', skip && 'opacity-55')}>
                      <td className="px-4 py-2.5 font-mono text-muted">{r.serial}</td>
                      <td className="px-4 py-2.5">
                        <Id className={cx('text-[15px] font-semibold', skip && 'line-through', r.flag === 'short-id' && !res && 'text-pending', r.flag === 'duplicate' && !res && 'text-absent')}>{idShown}</Id>
                      </td>
                      <td className="px-4 py-2.5 text-end">
                        <span dir="rtl" lang="ar" className={cx('inline-block text-[18px] leading-relaxed', skip && 'line-through')}>
                          <ShowSpaces text={nameShown} on={spaces} />
                        </span>
                      </td>
                      <td className="px-4 py-2">
                        {!r.flag ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-present"><CircleCheck size={15} />Ready</span>
                        ) : res ? (
                          <span className="flex items-center gap-2 text-xs">
                            <span className={cx('inline-flex items-center gap-1.5 font-semibold', skip ? 'text-muted' : 'text-present')}>{skip ? <CircleX size={15} /> : <CircleCheck size={15} />}{skip ? 'Will be skipped' : res === 'keep' ? 'Kept as written' : 'Fixed'}</span>
                            <button onClick={() => { const n = { ...resolved }; delete n[r.serial]; setResolved(n) }} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 font-semibold text-muted hover:bg-surface-2"><Undo2 size={13} />Undo</button>
                          </span>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={cx('inline-flex items-center gap-1.5 text-xs font-semibold', r.flag === 'duplicate' ? 'text-absent' : 'text-pending')}><AlertTriangle size={14} />{FLAG_TEXT[r.flag]}</span>
                            {r.flag === 'duplicate' && (<><Btn variant="secondary" className="min-h-9 px-3 text-xs" onClick={() => setResolved({ ...resolved, 6: 'skip' })}>Keep row 4</Btn><Btn variant="ghost" className="min-h-9 px-3 text-xs" onClick={() => setResolved({ ...resolved, 6: 'skip' })}>Keep this row</Btn></>)}
                            {r.flag === 'spacing' && <Btn variant="secondary" className="min-h-9 px-3 text-xs" onClick={() => setResolved({ ...resolved, [r.serial]: 'fixed' })}>Fix spacing</Btn>}
                            {r.flag === 'short-id' && <Btn variant="secondary" className="min-h-9 px-3 text-xs" onClick={() => setResolved({ ...resolved, [r.serial]: 'fixed' })}>Use <Id>{r.fix}</Id></Btn>}
                            {r.flag === 'latin' && (<><Btn variant="secondary" className="min-h-9 px-3 text-xs" onClick={() => setResolved({ ...resolved, [r.serial]: 'keep' })}>Keep as written</Btn><Btn variant="ghost" className="min-h-9 px-3 text-xs">Edit</Btn></>)}
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <Footer>
            <div className="flex items-center gap-3">
              <Btn variant="ghost" onClick={() => setStep('upload')}>Upload a different file</Btn>
              <p className={cx('flex items-center gap-1.5 text-sm font-semibold', open ? 'text-pending' : 'text-present')}>{open ? <><AlertTriangle size={16} />Resolve {open} flagged {open === 1 ? 'row' : 'rows'} to save</> : <><CircleCheck size={16} />All rows checked</>}</p>
            </div>
            <Btn size="lg" disabled={open > 0} onClick={() => setStep('confirm')}><Save size={18} />Save {saving} students to {subj?.en}</Btn>
          </Footer>
          {step === 'confirm' && (
            <div className="absolute inset-0 z-50 grid place-items-center bg-black/45 p-6">
              <div role="dialog" aria-modal aria-labelledby="confirm-title" className="w-[480px] rounded-3xl bg-surface p-6 shadow-2xl">
                <span className="grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand dark:text-accent"><Table2 size={26} /></span>
                <h3 id="confirm-title" className="mt-4 text-xl font-semibold leading-snug">Save {saving} students to {subj?.en} ({subj?.code})?</h3>
                <ul className="mt-3 flex flex-col gap-2 text-sm">
                  <li className="flex justify-between rounded-xl bg-bg px-3 py-2"><span>New to this roster</span><span className="font-mono font-semibold">10</span></li>
                  <li className="flex justify-between rounded-xl bg-bg px-3 py-2"><span>Already enrolled · name updated</span><span className="font-mono font-semibold">1</span></li>
                  <li className="flex justify-between rounded-xl bg-bg px-3 py-2 text-muted"><span>Skipped duplicate (row 6)</span><span className="font-mono font-semibold">1</span></li>
                </ul>
                <p className="mt-3 flex items-start gap-2 text-xs text-muted"><Info size={14} className="mt-px shrink-0" />Other subjects' rosters are not changed. Students who already have an account keep it.</p>
                <div className="mt-5 flex flex-col gap-2">
                  <Btn size="lg" block onClick={() => setStep('saved')}><Save size={18} />Save {saving} students to {subj?.en}</Btn>
                  <Btn variant="ghost" block onClick={() => setStep('review')}>Back to review</Btn>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {step === 'saved' && (
        <div className="flex items-center gap-6 rounded-3xl bg-brand p-8 text-white dark:bg-brand-soft">
          <span className="pop grid size-20 shrink-0 place-items-center rounded-full bg-accent text-accent-ink"><Check size={40} strokeWidth={3} /></span>
          <div className="flex-1">
            <p className="text-2xl font-semibold">{saving} students saved to {subj?.en}</p>
            <p className="mt-1 text-white/80">{subj?.code} roster now has <span className="font-mono font-semibold">{(subj?.roster ?? 0) + 10}</span> students. They can check in from their next lab.</p>
          </div>
          <div className="flex flex-col gap-2">
            <Btn variant="accent"><Eye size={17} />View in register</Btn>
            <Btn variant="ghost" className="text-white hover:bg-white/10" onClick={() => { setSubject(null); setResolved({}); setStep('subject') }}>Import another subject</Btn>
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------------- Campus location ---------------- */

export function MapPreview({ radius = 300, test }: { radius?: number; test?: 'inside' | 'outside' | null }) {
  const r = Math.max(30, Math.min(150, radius / 3))
  return (
    <div className="relative overflow-hidden rounded-2xl bg-[#e8ebe3] dark:bg-[#1a2420]">
      <svg viewBox="0 0 520 300" className="block w-full" role="img" aria-label={`Campus centre with a ${radius} metre radius`}>
        <g stroke="currentColor" className="text-white dark:text-[#2a3631]" strokeWidth="14" strokeLinecap="round">
          <path d="M-10 70 L530 40" /><path d="M-10 230 L530 250" /><path d="M120 -10 L150 310" /><path d="M390 -10 L360 310" />
        </g>
        <g fill="currentColor" className="text-[#cfe0c9] dark:text-[#203a2c]">
          <rect x="170" y="85" width="80" height="55" rx="6" /><rect x="265" y="90" width="70" height="80" rx="6" /><rect x="180" y="160" width="65" height="55" rx="6" /><rect x="410" y="80" width="90" height="120" rx="6" /><rect x="20" y="95" width="80" height="110" rx="6" />
        </g>
        <circle cx="260" cy="150" r={r} fill="var(--brand)" fillOpacity=".14" stroke="var(--brand)" strokeWidth="2.5" strokeDasharray="7 5" />
        <line x1="260" y1="150" x2={260 + r} y2="150" stroke="var(--brand)" strokeWidth="2" />
        <rect x={260 + r / 2 - 26} y="128" width="52" height="18" rx="9" fill="var(--brand)" />
        <text x={260 + r / 2} y="141" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--brand-ink)">{radius} m</text>
        <circle cx="260" cy="150" r="7" fill="var(--brand)" stroke="#fff" strokeWidth="3" />
        {test === 'inside' && (<><circle cx="290" cy="178" r="14" fill="var(--present)" fillOpacity=".25" /><circle cx="290" cy="178" r="6" fill="var(--present)" stroke="#fff" strokeWidth="2" /></>)}
        {test === 'outside' && (<><circle cx="470" cy="262" r="14" fill="var(--absent)" fillOpacity=".25" /><circle cx="470" cy="262" r="6" fill="var(--absent)" stroke="#fff" strokeWidth="2" /></>)}
      </svg>
      <span className="absolute start-3 top-3"><Tag scope="frontend">Proposed map preview · to implement</Tag></span>
      <span className="absolute bottom-3 start-3 rounded-lg bg-surface/90 px-2 py-1 text-xs font-semibold">Faculty of Agriculture · Shubra El-Kheima</span>
    </div>
  )
}

export function CampusLocation({ testResult = null, empty = false }: { testResult?: 'inside' | 'outside' | null; empty?: boolean }) {
  const [radius, setRadius] = useState(300)
  const [test, setTest] = useState<'inside' | 'outside' | 'testing' | null>(testResult)
  const dirty = radius !== 300
  return (
    <div className="grid grid-cols-[1fr_400px] gap-6">
      <section aria-labelledby="saved-h" className="flex flex-col gap-4 rounded-3xl bg-surface p-6 ring-1 ring-line">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand dark:text-accent"><Save size={14} />Saved setting</p>
            <h2 id="saved-h" className="mt-1 text-lg font-semibold">Campus area students must be inside</h2>
          </div>
          {empty ? (
            <span className="flex items-center gap-1.5 rounded-full bg-absent-soft px-3 py-1 text-xs font-semibold text-absent"><AlertTriangle size={13} />Not set — scanning is off</span>
          ) : dirty ? (
            <span className="rounded-full bg-pending-soft px-3 py-1 text-xs font-semibold text-pending">Unsaved changes</span>
          ) : (
            <span className="flex items-center gap-1.5 rounded-full bg-present-soft px-3 py-1 text-xs font-semibold text-present"><Check size={13} />Saved 12 Feb · Youssef Hamdy</span>
          )}
        </div>
        <MapPreview radius={radius} test={test === 'inside' || test === 'outside' ? test : null} />
        <div className="grid grid-cols-2 gap-4">
          <Field label="Centre latitude"><input className={cx(inputCls, 'font-mono')} dir="ltr" defaultValue={empty ? '' : '30.113180'} placeholder="30.0000" /></Field>
          <Field label="Centre longitude"><input className={cx(inputCls, 'font-mono')} dir="ltr" defaultValue={empty ? '' : '31.244620'} placeholder="31.0000" /></Field>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="radius" className="flex items-center justify-between text-sm font-semibold">Radius <span className="font-mono text-base">{radius} m</span></label>
          <div className="flex items-center gap-4">
            <input id="radius" type="range" min={20} max={1000} step={10} value={radius} onChange={(e) => setRadius(+e.target.value)} className="h-11 flex-1 accent-[var(--brand)]" />
            <input aria-label="Radius in metres" type="number" min={20} max={5000} value={radius} onChange={(e) => setRadius(+e.target.value)} className={cx(inputCls, 'w-28 font-mono')} />
          </div>
          <p className="text-xs text-muted">Between 20 and 5000 metres. Larger areas are easier to pass from outside the lab.</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Time zone"><input className={inputCls} defaultValue="Africa/Cairo" /></Field>
          <Field label="Week starts on"><select className={inputCls} defaultValue="6"><option value="6">Saturday</option><option value="0">Sunday</option><option value="1">Monday</option></select></Field>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3 border-t border-line pt-4">
          <Btn variant="secondary"><Crosshair size={17} />Fill with where I am now</Btn>
          <Btn size="lg" disabled={!dirty && !empty}><Save size={18} />Save campus area</Btn>
        </div>
      </section>

      <section aria-labelledby="test-h" className="flex flex-col gap-4 self-start rounded-3xl border-2 border-dashed border-line-strong p-6">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted"><LocateFixed size={14} />Test only · nothing is saved</p>
          <h2 id="test-h" className="mt-1 text-lg font-semibold">Would a student here pass?</h2>
          <p className="mt-1 text-sm text-muted">Stand in a lab and check your phone against the saved area — exactly as a student's check-in does.</p>
        </div>
        <Btn variant="accent" size="lg" block onClick={() => { setTest('testing'); setTimeout(() => setTest('inside'), 1200) }} disabled={empty}>
          {test === 'testing' ? <><Loader2 size={18} className="animate-spin" />Getting your location…</> : <><LocateFixed size={18} />Test from where I am</>}
        </Btn>
        {test === 'inside' && (
          <div role="status" className="flex items-start gap-3 rounded-2xl bg-present-soft p-4 text-present">
            <CircleCheck size={24} className="shrink-0" />
            <div className="text-sm"><p className="text-base font-semibold">Inside the campus area</p><p className="text-ink">84 m from the centre · accuracy ±12 m</p><p className="mt-1 text-xs text-muted">A student here would be recorded.</p></div>
          </div>
        )}
        {test === 'outside' && (
          <div role="status" className="flex items-start gap-3 rounded-2xl bg-absent-soft p-4 text-absent">
            <CircleX size={24} className="shrink-0" />
            <div className="text-sm"><p className="text-base font-semibold">Outside the campus area</p><p className="text-ink">1,420 m from the centre · accuracy ±35 m</p><p className="mt-1 text-xs text-muted">A student here would see "outside the campus area". Move closer, or increase the radius and save.</p></div>
          </div>
        )}
        {empty && <p className="text-sm text-absent">Save a campus area first. Students can't check in until one is saved.</p>}
      </section>
    </div>
  )
}

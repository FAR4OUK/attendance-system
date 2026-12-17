import { QRCodeSVG } from 'qrcode.react'
import { Check, ChevronRight, Table2, Settings2, Presentation, MonitorPlay, Bookmark, Smartphone, Radio } from 'lucide-react'
import { Id, Ar, Mark } from '../ui'
import { StaffShell, type StaffPage } from './shell'
import { MY_WEEKS, subjectById, absences } from '../data'

function Tool({ icon: Icon, title, sub, meta }: { icon: typeof Table2; title: string; sub: string; meta?: string }) {
  return (
    <a href="#" className="group flex flex-col gap-6 rounded-3xl bg-surface p-5 ring-1 ring-line hover:ring-brand">
      <span className="flex items-center justify-between">
        <span className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand dark:text-accent"><Icon size={22} /></span>
        <ChevronRight size={18} className="text-muted group-hover:text-ink" />
      </span>
      <span>
        <span className="block text-lg font-semibold">{title}</span>
        <span className="block text-sm text-muted">{sub}</span>
        {meta && <span className="mt-2 inline-block rounded-md bg-surface-2 px-2 py-0.5 text-xs font-semibold">{meta}</span>}
      </span>
    </a>
  )
}

export function StaffHome({ roles = 'student-admin', onNav }: { roles?: 'student-admin' | 'teacher-admin'; onNav?: (p: StaffPage) => void }) {
  const dual = roles === 'student-admin'
  return (
    <StaffShell active="home" roles={roles} onNav={onNav} title={dual ? 'Welcome back, Youssef' : 'Welcome back, Dr. Hebatallah'} crumbs={dual ? 'Student · Admin' : 'Teacher · Admin'}>
      <div className="grid grid-cols-[1.1fr_1fr] gap-6 p-8 pt-6">
        {dual ? (
          <section aria-labelledby="mine" className="flex flex-col gap-4">
            <h2 id="mine" className="text-sm font-semibold text-muted">My attendance</h2>
            <div className="relative flex items-center gap-6 overflow-hidden rounded-[28px] bg-brand p-6 text-white dark:bg-brand-soft">
              <div className="flex-1">
                <p className="flex items-center gap-2 text-sm font-semibold text-accent"><Smartphone size={16} />Check in from your phone</p>
                <p className="mt-2 text-[26px] font-semibold leading-tight">Scan the lab projector to record attendance</p>
                <p className="mt-2 text-sm text-white/75">Scan this with your phone camera to open the scanner, already signed in as <Id>0020815</Id>.</p>
              </div>
              <div className="rounded-2xl bg-white p-3"><QRCodeSVG value="https://attendance.practical-asu.workers.dev/scan" size={120} /></div>
            </div>
            <div className="flex items-center gap-4 rounded-2xl bg-surface p-4 ring-1 ring-line">
              <span className="grid size-12 place-items-center rounded-2xl bg-present-soft text-present"><Check size={24} strokeWidth={3} /></span>
              <span className="flex-1"><span className="block text-xs font-semibold uppercase tracking-wider text-present">Latest recorded · Present</span><span className="block font-semibold">Soil Chemistry Lab · Section 2</span><span className="text-sm text-muted">Mon 16 Mar, 10:42</span></span>
            </div>
            <div className="rounded-2xl bg-surface ring-1 ring-line">
              {Object.entries(MY_WEEKS).map(([id, w]) => (
                <div key={id} className="flex items-center gap-4 border-b border-line px-4 py-3 last:border-0">
                  <span className="min-w-0 flex-1"><span className="block font-semibold">{subjectById(id).en}</span><span className="text-sm text-muted"><Ar>{subjectById(id).ar}</Ar></span></span>
                  <span className="flex gap-1">{w.map((x, i) => <Mark key={i} s={x} size="sm" />)}</span>
                  <span className="w-20 text-end font-mono text-sm font-semibold">{absences(w)} abs.</span>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <section className="flex flex-col gap-4">
            <h2 className="text-sm font-semibold text-muted">Lab sessions</h2>
            <a href="#" className="flex items-center gap-6 rounded-[28px] bg-accent p-6 text-accent-ink">
              <span className="grid size-16 place-items-center rounded-full bg-[#15201b] text-accent"><Radio size={28} /></span>
              <span className="flex-1"><span className="block text-sm font-semibold opacity-75">Live · started 10:05</span><span className="block text-2xl font-semibold">Plant Physiology Lab · Section 2</span><span className="font-mono text-lg font-semibold">23 checked in</span></span>
              <span className="flex min-h-12 items-center gap-1.5 rounded-full bg-[#15201b] px-5 font-semibold text-accent">Resume <ChevronRight size={16} /></span>
            </a>
          </section>
        )}
        <section aria-labelledby="staff" className="flex flex-col gap-4">
          <h2 id="staff" className="text-sm font-semibold text-muted">Staff tools</h2>
          <a href="#" className="flex items-center gap-3 rounded-2xl border-[1.5px] border-dashed border-line-strong p-4">
            <Bookmark size={18} className="text-brand dark:text-accent" />
            <span className="flex-1 text-sm"><span className="block text-xs font-semibold text-muted">Pick up where you left off</span><span className="font-semibold">Roster import · Plant Physiology Lab · step 3 of 4</span></span>
            <ChevronRight size={18} className="text-muted" />
          </a>
          <div className="grid grid-cols-2 gap-4">
            {!dual && <Tool icon={Presentation} title="Lab sessions" sub="Start or manage a session" />}
            {!dual && <Tool icon={MonitorPlay} title="Lab projector" sub="Show the QR in class" />}
            <Tool icon={Table2} title="Attendance register" sub="Review attendance by subject" meta="4 subjects" />
            <Tool icon={Settings2} title="Admin setup" sub="Subjects, rosters, teachers, location" meta="1 subject without roster" />
          </div>
        </section>
      </div>
    </StaffShell>
  )
}

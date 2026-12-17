import { QRCodeSVG } from 'qrcode.react'
import {
  ScanLine,
  CalendarCheck2,
  Table2,
  Settings2,
  ChevronRight,
  Flashlight,
  MapPin,
  Check,
  ArrowLeft,
  Sparkles,
  Fingerprint,
} from 'lucide-react'
import { Phone, Section, Row, Ar, Id, FrameLabel } from '../ui'
import { DUAL } from '../data'

/* A projected QR seen through a phone camera. Built from layers, not a photo. */
function CameraScene({ tint = '#0b1210' }: { tint?: string }) {
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: `radial-gradient(120% 80% at 50% 40%, #33403a 0%, ${tint} 70%)` }} aria-hidden>
      <div className="absolute inset-x-0 top-[18%] mx-auto h-[300px] w-[330px] rotate-[-3deg] rounded-sm bg-[#e9ece6] opacity-90 shadow-[0_0_80px_20px_rgba(230,240,230,.18)]" style={{ transform: 'perspective(600px) rotateX(8deg) rotateZ(-3deg)' }}>
        <div className="flex h-full items-center justify-center">
          <QRCodeSVG value="https://attendance.practical-asu.workers.dev/s/7QX2-PH2" size={190} bgColor="#e9ece6" fgColor="#111" />
        </div>
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(transparent_55%,rgba(0,0,0,.55))]" />
    </div>
  )
}

/* ============================ DIRECTION A — LEDGER ============================ */

const A = {
  paper: '#f4efe3',
  card: '#fffdf7',
  ink: '#1d2340',
  muted: '#5d6075',
  rule: '#ded6c3',
  indigo: '#2b3a9a',
  stamp: '#1c6b3b',
}

function LedgerHome() {
  return (
    <div className="flex flex-1 flex-col" style={{ background: A.paper, color: A.ink }}>
      <div className="flex items-center justify-between px-5 pt-1 pb-3">
        <span className="flex items-center gap-2 text-sm font-semibold"><span className="grid size-7 place-items-center rounded-full border-2" style={{ borderColor: A.indigo, color: A.indigo }}><Check size={14} strokeWidth={3} /></span>Attendance</span>
        <span className="grid size-10 place-items-center rounded-full text-sm font-semibold text-white" style={{ background: A.indigo }}>YH</span>
      </div>
      <div className="px-5">
        <p className="text-sm" style={{ color: A.muted }}>Good morning,</p>
        <h1 className="font-serif text-[40px] leading-[1.05]">Youssef <span className="italic">Hamdy</span></h1>
        <p className="mt-1 text-sm" style={{ color: A.muted }}><Ar>{DUAL.nameAr}</Ar> · <Id>{DUAL.id}</Id></p>
      </div>
      <div role="tablist" className="mt-5 flex gap-6 border-b px-5" style={{ borderColor: A.rule }}>
        <button role="tab" aria-selected className="min-h-11 border-b-[3px] text-sm font-semibold" style={{ borderColor: A.indigo }}>My attendance</button>
        <button role="tab" className="min-h-11 text-sm" style={{ color: A.muted }}>Staff tools · 3</button>
      </div>
      <div className="flex flex-col gap-4 p-5">
        <button className="relative overflow-hidden rounded-2xl p-5 text-start text-white" style={{ background: A.indigo }}>
          <div className="absolute -end-6 -top-6 size-32 rounded-full border-[14px] border-white/10" />
          <ScanLine size={30} />
          <p className="mt-6 font-serif text-[30px] leading-none">Check in to your lab</p>
          <p className="mt-2 text-sm text-white/75">Scan the QR on the lab screen</p>
          <span className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold" style={{ color: A.indigo }}>Open scanner <ChevronRight size={16} /></span>
        </button>
        <div className="relative rounded-2xl border p-4" style={{ background: A.card, borderColor: A.rule }}>
          <div className="absolute start-0 top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: A.paper }} />
          <div className="absolute end-0 top-1/2 size-4 translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: A.paper }} />
          <p className="font-mono text-[11px] uppercase tracking-[0.14em]" style={{ color: A.muted }}>Last recorded</p>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <p className="font-semibold">Soil Chemistry Lab</p>
              <p className="text-sm" style={{ color: A.muted }}>Section 2 · Mon 16 Mar · 10:42</p>
            </div>
            <span className="grid size-14 rotate-[-12deg] place-items-center rounded-full border-[3px] font-serif text-xl" style={{ borderColor: A.stamp, color: A.stamp }}>P</span>
          </div>
        </div>
        <div className="divide-y rounded-2xl border" style={{ background: A.card, borderColor: A.rule }}>
          {[['My attendance', '3 subjects'], ['Check-in history', '18 recorded']].map(([t, s]) => (
            <div key={t} className="flex min-h-14 items-center justify-between px-4" style={{ borderColor: A.rule }}>
              <span className="font-semibold">{t}</span>
              <span className="flex items-center gap-1 text-sm" style={{ color: A.muted }}>{s}<ChevronRight size={16} /></span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function LedgerCamera() {
  return (
    <div className="flex flex-1 flex-col" style={{ background: A.paper, color: A.ink }}>
      <div className="flex items-center gap-3 px-5 pb-3">
        <span className="grid size-11 place-items-center rounded-full border" style={{ borderColor: A.rule }}><ArrowLeft size={18} /></span>
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em]" style={{ color: A.muted }}>Step 1 of 3</p>
          <p className="font-semibold">Scan the lab code</p>
        </div>
      </div>
      <div className="relative mx-5 h-[420px] overflow-hidden rounded-[28px]">
        <CameraScene />
        <div className="absolute inset-x-12 top-[22%] aspect-square rounded-3xl border-[3px] border-white/90 shadow-[0_0_0_999px_rgba(0,0,0,.35)]" />
      </div>
      <div className="flex flex-col gap-3 p-5">
        <p className="font-serif text-[26px] leading-tight">Hold steady on the projector until it reads.</p>
        <div className="flex gap-2 text-sm" style={{ color: A.muted }}>
          {['Scan', 'Confirm', 'Location'].map((s, i) => (
            <span key={s} className="flex flex-1 flex-col gap-1.5">
              <span className="h-1 rounded-full" style={{ background: i === 0 ? A.indigo : A.rule }} />
              {s}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function LedgerSuccess() {
  return (
    <div className="flex flex-1 flex-col items-center px-6 pt-10" style={{ background: A.paper, color: A.ink }}>
      <div className="pop grid size-44 rotate-[-10deg] place-items-center rounded-full border-[6px] border-double" style={{ borderColor: A.stamp, color: A.stamp }}>
        <div className="text-center">
          <p className="font-serif text-[54px] leading-none">Present</p>
          <p className="font-mono text-[11px] tracking-[0.2em]">16·03·2026</p>
        </div>
      </div>
      <h1 className="mt-8 text-center font-serif text-[34px] leading-tight">Attendance recorded</h1>
      <p className="mt-1 text-center text-sm" style={{ color: A.muted }}>You don't need to scan again.</p>
      <dl className="mt-6 w-full divide-y rounded-2xl border text-sm" style={{ background: A.card, borderColor: A.rule }}>
        {[['Subject', 'Soil Chemistry Lab'], ['Section', '2'], ['Time', '10:42 · Mon 16 Mar'], ['Student', '0020815']].map(([k, v]) => (
          <div key={k} className="flex justify-between px-4 py-3" style={{ borderColor: A.rule }}>
            <dt style={{ color: A.muted }}>{k}</dt>
            <dd className={k === 'Student' ? 'font-mono font-semibold' : 'font-semibold'}>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/* ============================ DIRECTION B — FIELD ============================ */

const B = { forest: '#0f4a36', deep: '#0a3527', lime: '#c6e85a', ink: '#15201b', bg: '#f4f2ec', card: '#ffffff', muted: '#55605a', line: '#e2e0d7' }

function FieldHome() {
  return (
    <div className="flex flex-1 flex-col" style={{ background: B.bg, color: B.ink }}>
      <div className="relative overflow-hidden rounded-b-[32px] px-5 pb-20 pt-2 text-white" style={{ background: B.forest }}>
        <svg className="absolute -end-10 -top-8 opacity-[.13]" width="220" height="220" viewBox="0 0 100 100" aria-hidden><path d="M50 95C50 60 20 45 8 40c20-2 36 6 42 22 6-16 22-24 42-22-12 5-42 20-42 55Z" fill={B.lime} /></svg>
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-white/85">Attendance · Agriculture</span>
          <span className="grid size-10 place-items-center rounded-full bg-white/12 text-sm font-semibold ring-1 ring-white/25">YH</span>
        </div>
        <p className="mt-5 text-sm text-white/70">Welcome back</p>
        <h1 className="text-[28px] font-semibold leading-tight">Youssef Hamdy</h1>
        <p className="mt-0.5 text-sm text-white/70"><Id>{DUAL.id}</Id> · Student + Admin</p>
      </div>
      <div className="relative z-10 -mt-14 px-5">
        <button className="flex w-full items-center gap-4 rounded-[28px] p-4 text-start shadow-[0_18px_40px_-18px_rgba(15,74,54,.55)]" style={{ background: B.lime, color: B.ink }}>
          <span className="pulse-ring grid size-[72px] shrink-0 place-items-center rounded-full" style={{ background: B.ink, color: B.lime }}><ScanLine size={34} /></span>
          <span className="flex-1">
            <span className="block text-xl font-semibold leading-tight">Scan to check in</span>
            <span className="block text-sm opacity-75">Point at the lab projector</span>
          </span>
          <ChevronRight size={22} />
        </button>
      </div>
      <div className="mx-5 mt-4 grid grid-cols-2 rounded-2xl p-1" style={{ background: '#e7e5dc' }} role="tablist">
        <button role="tab" aria-selected className="min-h-11 rounded-xl bg-white text-sm font-semibold shadow-sm">Me</button>
        <button role="tab" className="min-h-11 rounded-xl text-sm font-semibold" style={{ color: B.muted }}>Staff tools</button>
      </div>
      <div className="flex flex-col gap-3 p-5 pt-4">
        <div className="flex items-center gap-3 rounded-2xl p-4" style={{ background: B.card }}>
          <span className="grid size-12 place-items-center rounded-2xl" style={{ background: '#ddf1e3', color: '#17703f' }}><Check size={24} strokeWidth={3} /></span>
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#17703f' }}>Recorded · Present</p>
            <p className="font-semibold">Soil Chemistry Lab</p>
            <p className="text-sm" style={{ color: B.muted }}>Section 2 · Mon 16 Mar, 10:42</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            [CalendarCheck2, 'My record'],
            [Table2, 'Register'],
            [Settings2, 'Admin'],
          ].map(([I, t]) => {
            const Icon = I as typeof Table2
            return (
              <button key={t as string} className="flex min-h-[88px] flex-col items-start justify-between rounded-2xl p-3 text-start text-sm font-semibold" style={{ background: B.card }}>
                <Icon size={22} color={B.forest} />
                {t as string}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function FieldCamera() {
  return (
    <div className="relative flex flex-1 flex-col text-white">
      <CameraScene tint="#050807" />
      <div className="relative flex items-center justify-between px-5">
        <span className="grid size-11 place-items-center rounded-full bg-black/45 backdrop-blur"><ArrowLeft size={18} /></span>
        <span className="rounded-full bg-black/45 px-3 py-1.5 text-xs font-semibold backdrop-blur">Step 1 · Scan</span>
        <span className="grid size-11 place-items-center rounded-full bg-black/45 backdrop-blur"><Flashlight size={18} /></span>
      </div>
      <div className="relative mx-auto mt-16 size-[260px]" style={{ ['--scan-h' as string]: '252px' }}>
        {['top-0 start-0 border-t-4 border-s-4 rounded-ss-3xl', 'top-0 end-0 border-t-4 border-e-4 rounded-se-3xl', 'bottom-0 start-0 border-b-4 border-s-4 rounded-es-3xl', 'bottom-0 end-0 border-b-4 border-e-4 rounded-ee-3xl'].map((c) => (
          <span key={c} className={`absolute size-14 ${c}`} style={{ borderColor: B.lime }} />
        ))}
        <span className="scanline absolute inset-x-3 top-1 h-0.5 rounded-full shadow-[0_0_14px_3px_#c6e85a]" style={{ background: B.lime }} />
      </div>
      <div className="relative mt-auto rounded-t-[28px] p-5 pb-7" style={{ background: B.bg, color: B.ink }}>
        <p className="text-xl font-semibold">Point at the lab screen</p>
        <p className="mt-1 text-sm" style={{ color: B.muted }}>The code changes every few seconds. Scan the one showing now.</p>
        <div className="mt-4 flex items-center gap-2 text-xs font-semibold" style={{ color: B.muted }}>
          {[ScanLine, Fingerprint, MapPin].map((I, i) => (
            <span key={i} className="flex flex-1 items-center gap-1.5 rounded-full px-2.5 py-2" style={{ background: i === 0 ? B.forest : '#e7e5dc', color: i === 0 ? '#fff' : B.muted }}>
              <I size={14} />
              {['Scan', 'You', 'Place'][i]}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function FieldSuccess() {
  return (
    <div className="flex flex-1 flex-col text-white" style={{ background: B.forest }}>
      <div className="flex flex-1 flex-col items-center justify-center px-6">
        <span className="pop grid size-32 place-items-center rounded-full" style={{ background: B.lime, color: B.ink }}><Check size={64} strokeWidth={3} /></span>
        <p className="mt-6 rounded-full bg-white/12 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]">Present</p>
        <h1 className="mt-3 text-center text-[32px] font-semibold leading-tight">Attendance recorded</h1>
        <p className="mt-1 text-center text-white/75">You're done. No need to scan again.</p>
      </div>
      <div className="m-4 rounded-[24px] p-5" style={{ background: B.card, color: B.ink }}>
        <p className="text-lg font-semibold">Soil Chemistry Lab</p>
        <p className="text-sm" style={{ color: B.muted }}><Ar>كيمياء الأراضي — عملي</Ar></p>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[['Section', '2'], ['Time', '10:42'], ['Week', '7']].map(([k, v]) => (
            <div key={k} className="rounded-xl py-2.5" style={{ background: B.bg }}>
              <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: B.muted }}>{k}</p>
              <p className="font-mono text-lg font-semibold">{v}</p>
            </div>
          ))}
        </div>
        <button className="mt-4 min-h-12 w-full rounded-xl font-semibold text-white" style={{ background: B.forest }}>View my attendance</button>
      </div>
    </div>
  )
}

export default function Directions() {
  return (
    <>
      <Section
        kicker="00 · Directions"
        title="Two directions for the signed-in home and check-in"
        intro={<p>Both use the same content and rules. They differ in tone, layout and how strongly they lead with the scan action. The chosen direction is applied to every page that follows.</p>}
      >
        <div className="flex flex-col gap-6">
          <div className="flex max-w-3xl items-start gap-4 rounded-2xl bg-[#fffdf7] p-5 text-[#1d2340] ring-1 ring-[#e2dccb]">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#2b3a9a] font-serif text-xl text-white">A</span>
            <div>
              <p className="text-lg font-semibold">Ledger — the paper register, refined</p>
              <p className="text-sm text-[#4a544e]">Continues the current app's "ruled lines and a stamp" idea. Warm paper ground, indigo ink, a serif display face for moments, ticket and stamp metaphors. Calm and familiar; scan action is a large card inside a tabbed page.</p>
            </div>
          </div>
          <Row>
            <Phone theme="light" label="A1 · Home (student + admin)"><LedgerHome /></Phone>
            <Phone theme="light" label="A2 · Scan"><LedgerCamera /></Phone>
            <Phone theme="light" label="A3 · Recorded"><LedgerSuccess /></Phone>
          </Row>
        </div>
        <div className="flex flex-col gap-6 pt-6">
          <div className="flex max-w-3xl items-start gap-4 rounded-2xl bg-[#0f4a36] p-5 text-white">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#c6e85a] text-xl font-semibold text-[#15201b]">B</span>
            <div>
              <p className="flex items-center gap-2 text-lg font-semibold">Field — bold, phone-first, built around one action <span className="inline-flex items-center gap-1 rounded-full bg-[#c6e85a] px-2 py-0.5 text-xs text-[#15201b]"><Sparkles size={12} />Chosen</span></p>
              <p className="text-sm text-white/80">Faculty-of-Agriculture forest green with a lime signal colour reserved for "do this now". A thumb-reach scan button floats over the header, the camera goes full-bleed, and success turns the whole screen green so it reads from across a lab bench.</p>
            </div>
          </div>
          <Row>
            <Phone theme="light" label="B1 · Home (student + admin)"><FieldHome /></Phone>
            <Phone label="B2 · Scan" dark><FieldCamera /></Phone>
            <Phone theme="light" label="B3 · Recorded"><FieldSuccess /></Phone>
          </Row>
        </div>
        <div className="grid max-w-5xl grid-cols-3 gap-4 pt-4 text-sm">
          {[
            ['Scan prominence', 'A: large card under tabs. B: floating action in thumb reach, visible before tabs.'],
            ['Success legibility', 'A: stamp + receipt on paper. B: full-screen green state, readable at arm\u2019s length.'],
            ['Staff dense views', 'A: ledger tables feel native. B: neutral surfaces keep tables calm; green is reserved for actions.'],
          ].map(([t, d]) => (
            <div key={t} className="rounded-xl bg-cv-card p-4 ring-1 ring-cv-line">
              <FrameLabel label={t} />
              <p className="mt-1 px-1 text-cv-muted">{d}</p>
            </div>
          ))}
        </div>
      </Section>
    </>
  )
}

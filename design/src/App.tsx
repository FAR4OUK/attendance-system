import { useEffect, useState } from 'react'
import { Leaf, Sun, Moon, Monitor } from 'lucide-react'
import Directions from './pages/Directions'
import { SignInPage, HomePage, CheckInPage, MyAttendancePage, TeacherPage, RegisterPage, AdminPage, LocationPage } from './pages/Product'
import Journeys from './pages/Journeys'
import Handoff from './pages/Handoff'
import { cx } from './ui'
import { ThemeProvider, useTheme, type ThemePref } from './theme'

const PAGES = [
  ['directions', '00', 'Directions', Directions],
  ['signin', '01', 'Sign-in & setup', SignInPage],
  ['home', '02', 'Signed-in home', HomePage],
  ['checkin', '03', 'Mobile check-in', CheckInPage],
  ['me', '04', 'My attendance', MyAttendancePage],
  ['teacher', '05', 'Sessions & projector', TeacherPage],
  ['register', '06', 'Attendance register', RegisterPage],
  ['admin', '07', 'Admin & roster import', AdminPage],
  ['location', '08', 'Campus location', LocationPage],
  ['journeys', '09', 'Prototype journeys', Journeys],
  ['handoff', '10', 'Handoff', Handoff],
] as const

type Key = (typeof PAGES)[number][0]

export default function App() {
  return (
    <ThemeProvider>
      <Canvas />
    </ThemeProvider>
  )
}

function ThemeSwitch() {
  const { pref, setPref } = useTheme()
  const opts: [ThemePref, string, typeof Sun][] = [['light', 'Light', Sun], ['dark', 'Dark', Moon], ['system', 'Auto', Monitor]]
  return (
    <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-1 rounded-xl bg-cv-hover p-1">
      {opts.map(([k, label, Icon]) => (
        <button
          key={k}
          role="radio"
          aria-checked={pref === k}
          onClick={() => setPref(k)}
          className={cx('flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-semibold', pref === k ? 'bg-cv-card text-cv-ink shadow-sm ring-1 ring-cv-line' : 'text-cv-muted hover:text-cv-ink')}
        >
          <Icon size={15} aria-hidden />
          {label}
        </button>
      ))}
    </div>
  )
}

function Canvas() {
  const initial = (location.hash.slice(1) as Key) || 'journeys'
  const [page, setPage] = useState<Key>(PAGES.some((p) => p[0] === initial) ? initial : 'journeys')
  useEffect(() => {
    history.replaceState(null, '', '#' + page)
    document.getElementById('canvas')?.scrollTo({ top: 0 })
  }, [page])
  const Current = PAGES.find((p) => p[0] === page)![3]

  return (
    <div className="flex h-screen">
      <nav aria-label="Design pages" className="flex w-64 shrink-0 flex-col gap-1 overflow-auto border-e border-cv-line bg-cv-panel p-4">
        <div className="mb-4 flex items-center gap-2.5 px-2 pt-1">
          <span className="grid size-9 place-items-center rounded-xl bg-[#0f4a36] text-[#c6e85a]"><Leaf size={18} /></span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-cv-ink">Attendance redesign</span>
            <span className="block text-[11px] text-cv-muted">Agriculture · Ain Shams · Field</span>
          </span>
        </div>
        {PAGES.map(([k, n, label]) => (
          <button
            key={k}
            onClick={() => setPage(k)}
            aria-current={page === k ? 'page' : undefined}
            className={cx('flex min-h-10 items-center gap-3 rounded-lg px-2.5 text-start text-[13px] font-semibold', page === k ? 'bg-[#0f4a36] text-white' : 'text-cv-ink hover:bg-cv-hover')}
          >
            <span className={cx('font-mono text-[11px]', page === k ? 'text-[#c6e85a]' : 'text-cv-muted')}>{n}</span>
            {label}
          </button>
        ))}
        <div className="mt-auto flex flex-col gap-3 pt-6">
          <ThemeSwitch />
          <p className="px-2 text-[11px] leading-relaxed text-cv-muted">Student flows at 390 px, staff at 1440 px. Smaller staff frames are shown at 50%. Frames marked "dark" stay dark; everything else follows this switch. All records are fictional.</p>
        </div>
      </nav>
      <main id="canvas" className="min-w-0 flex-1 overflow-auto">
        <div className="w-max min-w-full px-12 py-10">
          <Current />
        </div>
      </main>
    </div>
  )
}

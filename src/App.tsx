import { useEffect } from 'react'
import { init, useStore } from './lib/store'
import { fmtDur } from './lib/calc'
import { Ic, Toasts, go, useNow, useRoute } from './ui/common'
import { HomePage } from './pages/Home'
import { HistoryPage, WorkoutDetail } from './pages/History'
import { ExerciseDetail, ExercisesPage } from './pages/Exercises'
import { StatsPage } from './pages/Stats'
import { BodyPage, MePage } from './pages/Me'
import { RoutineEditor } from './pages/Routines'
import { FinishPage, RestBar, WorkoutPage } from './pages/Workout'
import { ToolsPage } from './pages/Tools'

const TABS = [
  { path: '/', icon: 'home', label: 'Home' }, { path: '/history', icon: 'cal', label: 'History' },
  { path: '/exercises', icon: 'dumb', label: 'Exercises' }, { path: '/stats', icon: 'chart', label: 'Stats' },
  { path: '/me', icon: 'user', label: 'Me' },
]

function MiniBar() {
  const { active } = useStore()
  const now = useNow(1000)
  if (!active) return null
  return (
    <button className="mini" onClick={() => go('/workout')}>
      <Ic n="timer" /><span className="grow ell" style={{ textAlign: 'left' }}>{active.name}</span><span>{fmtDur((now - active.start) / 1000)}</span><span>Resume ›</span>
    </button>
  )
}

export default function App() {
  const st = useStore()
  const r = useRoute()
  useEffect(() => { init().catch((e) => console.error('init failed', e)) }, [])
  if (!st.ready) return <div className="empty" style={{ paddingTop: '40vh' }}>Loading…</div>

  const [a, b] = r
  const full = a === 'workout' || a === 'finish'
  let page
  if (a === 'workout') page = <WorkoutPage />
  else if (a === 'finish' && b) page = <FinishPage id={b} />
  else if (a === 'history') page = b ? <WorkoutDetail id={b} /> : <HistoryPage />
  else if (a === 'exercises') page = <ExercisesPage />
  else if (a === 'exercise' && b) page = <ExerciseDetail id={b} />
  else if (a === 'stats') page = <StatsPage />
  else if (a === 'me') page = <MePage />
  else if (a === 'body') page = <BodyPage />
  else if (a === 'tools') page = <ToolsPage />
  else if (a === 'routine' && b) page = <RoutineEditor key={b} id={b} />
  else page = <HomePage />

  const tab = a === 'exercise' ? '/exercises' : a === 'body' || a === 'tools' ? '/me' : '/' + (a ?? '')
  return (
    <>
      <div className={'app' + (st.active && !full ? ' has-bar' : '')}>{page}</div>
      {!full && st.active && a && <MiniBar />}
      {!full && (
        <nav className="tabs">
          {TABS.map((t) => (
            <a key={t.path} href={'#' + t.path} className={tab === t.path || (t.path === '/' && !TABS.some((x) => x.path === tab)) ? 'on' : ''}>
              <Ic n={t.icon} /><span>{t.label}</span>
            </a>
          ))}
        </nav>
      )}
      <RestBar />
      <Toasts />
    </>
  )
}

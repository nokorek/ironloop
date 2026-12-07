import { useMemo, useState } from 'react'
import { MUSCLES, muscleLabel } from '../types'
import { getExercise, useStore } from '../lib/store'
import {
  addDays, bestsOf, fmtLong, fmtShort, fmtVol, historyIndex, isWork, monthName, muscleSets, num, prKinds, prValueText, startOfMonth, startOfWeek,
  workoutPRs, workoutSets, workoutVolume, PR_LABEL, DAY_MS,
} from '../lib/calc'
import { BarChart, BodyMap, Donut, PALETTE, Top, go } from '../ui/common'

type Tab = 'volume' | 'muscles' | 'records' | 'report'

export function StatsPage() {
  const [tab, setTab] = useState<Tab>('volume')
  return (
    <div className="page">
      <Top title="Stats" />
      <div className="chips">
        {([['volume', 'Volume'], ['muscles', 'Muscles'], ['records', '🏆 Records'], ['report', 'Monthly report']] as [Tab, string][]).map(([k, l]) => (
          <button key={k} className={'chip ' + (tab === k ? 'on' : '')} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      {tab === 'volume' && <VolumeTab />}
      {tab === 'muscles' && <MusclesTab />}
      {tab === 'records' && <RecordsTab />}
      {tab === 'report' && <ReportTab />}
    </div>
  )
}

function VolumeTab() {
  const { workouts } = useStore()
  const done = workouts.filter((w) => w.end)
  const [mode, setMode] = useState<'week' | 'month'>('week')
  const data = useMemo(() => {
    const out: { label: string; vol: number; n: number; time: number }[] = []
    if (mode === 'week') {
      const wk = startOfWeek(Date.now())
      for (let i = 11; i >= 0; i--) {
        const a = addDays(wk, -7 * i), b = addDays(a, 7)
        const ws = done.filter((w) => w.start >= a && w.start < b)
        out.push({ label: fmtShort(a), vol: ws.reduce((s, w) => s + workoutVolume(w), 0), n: ws.length, time: ws.reduce((s, w) => s + ((w.end ?? w.start) - w.start) / 1000, 0) })
      }
    } else {
      const now = new Date()
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
        const a = d.getTime(), b = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime()
        const ws = done.filter((w) => w.start >= a && w.start < b)
        out.push({ label: monthName(d.getFullYear(), d.getMonth()).slice(0, 3), vol: ws.reduce((s, w) => s + workoutVolume(w), 0), n: ws.length, time: ws.reduce((s, w) => s + ((w.end ?? w.start) - w.start) / 1000, 0) })
      }
    }
    return out
  }, [done.length, mode])
  return (
    <>
      <div className="chips"><button className={'chip ' + (mode === 'week' ? 'on' : '')} onClick={() => setMode('week')}>Weekly</button><button className={'chip ' + (mode === 'month' ? 'on' : '')} onClick={() => setMode('month')}>Monthly</button></div>
      <div className="h2" style={{ marginTop: 6 }}>Total volume (kg lifted)</div>
      <div className="card"><BarChart data={data.map((d) => ({ label: d.label, value: d.vol }))} fmt={fmtVol} /></div>
      <div className="h2">Workouts</div>
      <div className="card"><BarChart data={data.map((d) => ({ label: d.label, value: d.n }))} color="var(--blue)" fmt={(v) => `${v} workouts`} /></div>
      <div className="h2">Training time</div>
      <div className="card"><BarChart data={data.map((d) => ({ label: d.label, value: d.time / 60 }))} color="var(--violet)" fmt={(v) => fmtLong(v * 60)} /></div>
    </>
  )
}

function MusclesTab() {
  const { workouts } = useStore()
  const [wkOff, setWkOff] = useState(0)
  const [period, setPeriod] = useState<7 | 30 | 0>(30)
  const wk = addDays(startOfWeek(Date.now()), -7 * wkOff)
  const weekly = muscleSets(workouts, getExercise, wk, addDays(wk, 7))
  const from = period ? Date.now() - period * DAY_MS : 0
  const dist = muscleSets(workouts, getExercise, from, Date.now() + 1)
  const ranked = MUSCLES.map((m) => ({ m, v: dist[m.id] })).sort((a, b) => b.v - a.v)
  const top = ranked.filter((r) => r.v > 0)
  return (
    <>
      <div className="h2" style={{ marginTop: 6 }}>
        <span>Sets per muscle · week of {fmtShort(wk)}</span>
        <span className="row" style={{ gap: 6 }}><button className="chip" onClick={() => setWkOff(wkOff + 1)}>‹</button><button className="chip" disabled={!wkOff} onClick={() => setWkOff(Math.max(0, wkOff - 1))}>›</button></span>
      </div>
      <div className="card bars">
        {MUSCLES.map((m) => {
          const v = weekly[m.id]
          return (
            <div key={m.id} className="brow">
              <span>{m.label}</span>
              <div className="track"><i style={{ width: Math.min(100, (v / 20) * 100) + '%', background: v >= 10 ? 'var(--accent)' : v > 0 ? 'var(--accent2)' : 'transparent' }} /></div>
              <b>{num(v, 1)}</b>
            </div>
          )
        })}
        <div className="tiny mute" style={{ marginTop: 8 }}>Helper muscles count half a set. 10–20 sets per week is a solid target for most muscles (green).</div>
      </div>
      <div className="chips" style={{ marginTop: 14 }}>
        {([[7, '7 days'], [30, '30 days'], [0, 'All time']] as [7 | 30 | 0, string][]).map(([k, l]) => <button key={k} className={'chip ' + (period === k ? 'on' : '')} onClick={() => setPeriod(k)}>{l}</button>)}
      </div>
      <div className="h2" style={{ marginTop: 4 }}>Muscle distribution</div>
      <div className="card"><Donut parts={top.slice(0, 8).map((r, i) => ({ label: r.m.label, value: r.v, color: PALETTE[i] }))} /></div>
      <div className="h2">Body heatmap</div>
      <div className="card"><BodyMap values={dist} /><div className="tiny mute center" style={{ marginTop: 6 }}>Brighter = more sets in this period. {top[0] ? `Most trained: ${top[0].m.label}.` : ''}{ranked.filter((r) => r.v === 0).length ? ` Not trained: ${ranked.filter((r) => r.v === 0).map((r) => r.m.label.toLowerCase()).slice(0, 4).join(', ')}.` : ''}</div></div>
    </>
  )
}

function RecordsTab() {
  const st = useStore()
  const idx = historyIndex(st.workouts)
  const rows = [...idx.entries()].map(([id, entries]) => ({ ex: getExercise(id), entries })).filter((r) => r.ex).sort((a, b) => a.ex!.name.localeCompare(b.ex!.name))
  if (!rows.length) return <div className="empty">Log a workout to start collecting records 🏆</div>
  return (
    <div className="list" style={{ marginTop: 6 }}>
      {rows.map(({ ex, entries }) => {
        const b = bestsOf(entries, ex!)
        return (
          <button key={ex!.id} className="item" onClick={() => go('/exercise/' + ex!.id)}>
            <div className="grow">
              <div style={{ fontWeight: 700 }}>{ex!.name}</div>
              <div className="sub">{prKinds(ex!).map((k) => `${PR_LABEL[k].replace('Most reps in a set', 'Best reps')}: ${prValueText(ex!, k, b[k])}`).slice(0, 2).join(' · ')}</div>
            </div>
          </button>
        )
      })}
    </div>
  )
}

function ReportTab() {
  const st = useStore()
  const now = new Date()
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const idx = historyIndex(st.workouts)
  const done = st.workouts.filter((w) => w.end)
  const calc = (y: number, m: number) => {
    const a = startOfMonth(y, m), b = startOfMonth(y, m + 1)
    const ws = done.filter((w) => w.start >= a && w.start < b)
    return {
      ws, vol: ws.reduce((s, w) => s + workoutVolume(w), 0), sets: ws.reduce((s, w) => s + workoutSets(w), 0),
      time: ws.reduce((s, w) => s + ((w.end ?? w.start) - w.start) / 1000, 0),
      prs: ws.reduce((s, w) => s + workoutPRs(w, idx, getExercise).length, 0), a, b,
    }
  }
  const cur = calc(ym.y, ym.m)
  const prev = calc(ym.m === 0 ? ym.y - 1 : ym.y, ym.m === 0 ? 11 : ym.m - 1)
  const ms = muscleSets(st.workouts, getExercise, cur.a, cur.b)
  const top = MUSCLES.map((m) => ({ m, v: ms[m.id] })).sort((a, b) => b.v - a.v).filter((x) => x.v > 0)
  const exCount = new Map<string, number>()
  for (const w of cur.ws) for (const e of w.exercises) exCount.set(e.exerciseId, (exCount.get(e.exerciseId) ?? 0) + e.sets.filter(isWork).length)
  const topEx = [...exCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
  const delta = (a: number, b: number) => (b ? `${a >= b ? '▲' : '▼'} ${Math.abs(Math.round(((a - b) / b) * 100))}% vs last month` : '')
  const weeks = Math.max(1, (cur.b - cur.a) / (7 * DAY_MS))
  return (
    <>
      <div className="h2" style={{ marginTop: 6 }}>
        <span>{monthName(ym.y, ym.m)}</span>
        <span className="row" style={{ gap: 6 }}>
          <button className="chip" onClick={() => setYm(({ y, m }) => (m === 0 ? { y: y - 1, m: 11 } : { y, m: m - 1 }))}>‹</button>
          <button className="chip" onClick={() => setYm(({ y, m }) => (m === 11 ? { y: y + 1, m: 0 } : { y, m: m + 1 }))}>›</button>
        </span>
      </div>
      {!cur.ws.length ? <div className="empty">No workouts this month.</div> : (
        <>
          <div className="stats3">
            <div className="stat"><b>{cur.ws.length}</b><span>Workouts</span></div>
            <div className="stat"><b>{num(cur.ws.length / weeks, 1)}</b><span>Per week</span></div>
            <div className="stat"><b>{cur.prs}</b><span>🏆 Records</span></div>
          </div>
          <div className="list" style={{ marginTop: 10 }}>
            <div className="item"><span className="grow">Total volume</span><span><b>{fmtVol(cur.vol)}</b> <span className="mute small">{delta(cur.vol, prev.vol)}</span></span></div>
            <div className="item"><span className="grow">Working sets</span><span><b>{cur.sets}</b> <span className="mute small">{delta(cur.sets, prev.sets)}</span></span></div>
            <div className="item"><span className="grow">Training time</span><span><b>{fmtLong(cur.time)}</b></span></div>
          </div>
          <div className="h2">Most trained exercises</div>
          <div className="list">{topEx.map(([id, n]) => <button key={id} className="item" onClick={() => go('/exercise/' + id)}><span className="grow">{getExercise(id)?.name}</span><b>{n} sets</b></button>)}</div>
          <div className="h2">Muscles this month</div>
          <div className="card"><BodyMap values={ms} /><div className="tiny mute center" style={{ marginTop: 6 }}>{top.slice(0, 3).map((t) => `${muscleLabel(t.m.id)} ${num(t.v, 0)}`).join(' · ')}</div></div>
        </>
      )}
    </>
  )
}

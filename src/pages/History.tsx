import { useState } from 'react'
import { deleteWorkout, getExercise, saveWorkout, useStore } from '../lib/store'
import {
  addDays, dayKey, dayStreak, fmtDate, fmtLong, fmtSet, fmtTime, fmtVol, historyIndex, isWork, monthName, startOfDay, weeklyStreak, workoutPRs,
  workoutSets, workoutVolume, PR_LABEL, prValueText,
} from '../lib/calc'
import { Ic, NumInput, Top, go } from '../ui/common'

function WorkoutCard({ id }: { id: string }) {
  const { workouts } = useStore()
  const w = workouts.find((x) => x.id === id)!
  return (
    <button className="card" style={{ display: 'block', width: '100%', textAlign: 'left' }} onClick={() => go('/history/' + w.id)}>
      <div className="row"><b className="grow ell">{w.name}</b><span className="mute small">{fmtDate(w.start)} · {fmtTime(w.start)}</span></div>
      <div className="row small mute" style={{ marginTop: 4, gap: 14 }}>
        <span>⏱ {fmtLong(((w.end ?? w.start) - w.start) / 1000)}</span><span>{fmtVol(workoutVolume(w))}</span><span>{workoutSets(w)} sets</span>
        {w.source === 'hevy' && <span className="pill">Hevy</span>}
      </div>
      <div className="small mute ell" style={{ marginTop: 6 }}>{w.exercises.map((e) => getExercise(e.exerciseId)?.name.replace(/ \(.*\)/, '')).join(' · ')}</div>
    </button>
  )
}

export function HistoryPage() {
  const { workouts, settings } = useStore()
  const done = workouts.filter((w) => w.end)
  const today = new Date()
  const [ym, setYm] = useState({ y: today.getFullYear(), m: today.getMonth() })
  const [sel, setSel] = useState<string | null>(null)
  const byDay = new Map<string, string[]>()
  for (const w of done) { const k = dayKey(w.start); byDay.set(k, [...(byDay.get(k) ?? []), w.id]) }
  const first = new Date(ym.y, ym.m, 1)
  const lead = (first.getDay() + 6) % 7
  const days = new Date(ym.y, ym.m + 1, 0).getDate()
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]
  const monthCount = done.filter((w) => { const d = new Date(w.start); return d.getFullYear() === ym.y && d.getMonth() === ym.m }).length
  const shown = sel ? byDay.get(sel) ?? [] : [...done].sort((a, b) => b.start - a.start).slice(0, 40).map((w) => w.id)

  // heatmap: last 26 weeks, Monday-first columns
  const end = startOfDay(Date.now())
  const startHeat = addDays(end, -(26 * 7 - 1) - ((new Date(end).getDay() + 6) % 7))
  const heat: { k: string; n: number }[] = []
  for (let d = startHeat; d <= end; d = addDays(d, 1)) heat.push({ k: dayKey(d), n: byDay.get(dayKey(d))?.length ?? 0 })

  return (
    <div className="page">
      <Top title="History" />
      <div className="stats3">
        <div className="stat"><b>{done.length}</b><span>Workouts</span></div>
        <div className="stat"><b>{weeklyStreak(done, settings.weeklyGoal)}</b><span>Week streak 🔥</span></div>
        <div className="stat"><b>{dayStreak(done)}</b><span>Day streak</span></div>
      </div>
      <div className="h2">
        <span>{monthName(ym.y, ym.m)} · {monthCount} workouts</span>
        <span className="row" style={{ gap: 6 }}>
          <button className="chip" onClick={() => setYm(({ y, m }) => (m === 0 ? { y: y - 1, m: 11 } : { y, m: m - 1 }))}>‹</button>
          <button className="chip" onClick={() => setYm(({ y, m }) => (m === 11 ? { y: y + 1, m: 0 } : { y, m: m + 1 }))}>›</button>
        </span>
      </div>
      <div className="card">
        <div className="cal">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <div key={i} className="dow">{d}</div>)}
          {cells.map((d, i) => {
            if (!d) return <div key={i} className="day empty" />
            const k = dayKey(new Date(ym.y, ym.m, d).getTime())
            const has = byDay.has(k)
            return (
              <button key={i} className={'day ' + (has ? 'has ' : '') + (sel === k ? 'sel ' : '') + (k === dayKey(Date.now()) ? 'today' : '')} onClick={() => setSel(sel === k ? null : k)}>{d}</button>
            )
          })}
        </div>
      </div>
      <div className="h2">Last 26 weeks</div>
      <div className="card"><div className="heat">{heat.map((h) => <i key={h.k} className={h.n >= 2 ? 'l3' : h.n === 1 ? 'l2' : ''} title={h.k} />)}</div></div>
      <div className="h2">{sel ? fmtDate(new Date(sel + 'T12:00').getTime(), true) : 'Recent workouts'}{sel && <button className="chip" onClick={() => setSel(null)}>Show all</button>}</div>
      {shown.map((id) => <WorkoutCard key={id} id={id} />)}
      {!shown.length && <div className="empty">{sel ? 'Rest day.' : 'No workouts yet - start one from Home!'}</div>}
    </div>
  )
}

export function WorkoutDetail({ id }: { id: string }) {
  const st = useStore()
  const w = st.workouts.find((x) => x.id === id)
  const [edit, setEdit] = useState(false)
  if (!w) return <div className="page"><Top title="Workout" backTo="/history" /><div className="empty">Workout not found.</div></div>
  const prs = workoutPRs(w, historyIndex(st.workouts), getExercise)
  const upd = (exId: string, setId: string, p: Partial<{ weight: number; reps: number; duration: number; distance: number }>) =>
    saveWorkout({ ...w, exercises: w.exercises.map((e) => (e.id === exId ? { ...e, sets: e.sets.map((s) => (s.id === setId ? { ...s, ...p } : s)) } : e)) })
  return (
    <div className="page">
      <Top title={w.name} backTo="/history" right={<button className="chip" onClick={() => setEdit(!edit)}>{edit ? 'Done' : 'Edit'}</button>} />
      <div className="mute small" style={{ marginBottom: 10 }}>{fmtDate(w.start, true)} · {fmtTime(w.start)} · {fmtLong(((w.end ?? w.start) - w.start) / 1000)}</div>
      <div className="stats3">
        <div className="stat"><b>{fmtVol(workoutVolume(w))}</b><span>Volume</span></div>
        <div className="stat"><b>{workoutSets(w)}</b><span>Sets</span></div>
        <div className="stat"><b>{prs.length}</b><span>🏆 PRs</span></div>
      </div>
      {w.note && <div className="card" style={{ marginTop: 10 }}>{w.note}</div>}
      {w.exercises.map((we) => {
        const ex = getExercise(we.exerciseId)
        if (!ex) return null
        return (
          <div key={we.id} className="card" style={{ marginTop: 10 }}>
            <button style={{ color: 'var(--accent)', fontWeight: 800, textAlign: 'left' }} onClick={() => go('/exercise/' + ex.id)}>{ex.name}</button>
            {we.note && <div className="small mute">{we.note}</div>}
            <div style={{ marginTop: 6 }}>
              {we.sets.map((s, i) => (
                <div key={s.id} className="kv" style={{ alignItems: 'center' }}>
                  <span><b style={{ color: s.type === 'warmup' ? 'var(--accent2)' : s.type === 'failure' ? 'var(--danger)' : s.type === 'drop' ? 'var(--violet)' : undefined }}>{s.type === 'warmup' ? 'W' : s.type === 'drop' ? 'D' : s.type === 'failure' ? 'F' : we.sets.slice(0, i + 1).filter(isWork).length}</b> {s.pr?.length ? '🏆' : ''}</span>
                  {edit && (ex.type === 'weightReps' || ex.type === 'weightedBodyweight') ? (
                    <span className="row" style={{ gap: 6 }}>
                      <NumInput value={s.weight} onChange={(v) => upd(we.id, s.id, { weight: v })} className="num" /><span>×</span>
                      <NumInput value={s.reps} onChange={(v) => upd(we.id, s.id, { reps: v })} className="num" />
                    </span>
                  ) : <span>{fmtSet(ex, s)}{s.rpe ? <span className="mute"> @{s.rpe}</span> : ''}</span>}
                </div>
              ))}
            </div>
          </div>
        )
      })}
      {prs.length > 0 && (
        <>
          <div className="h2">🏆 Records set</div>
          <div className="list">{prs.map((p, i) => <div key={i} className="item"><span className="grow">{p.exercise.name}<div className="sub">{PR_LABEL[p.kind]}</div></span><b>{prValueText(p.exercise, p.kind, p.value)}</b></div>)}</div>
        </>
      )}
      <button className="btn danger block" style={{ marginTop: 18 }} onClick={() => { if (confirm('Delete this workout from your history?')) { deleteWorkout(w.id); go('/history') } }}><Ic n="trash" s={18} /> Delete workout</button>
    </div>
  )
}

import { useState } from 'react'
import { uid, type Routine, type RoutineEx } from '../types'
import { deleteRoutine, getExercise, getState, saveRoutine, startWorkout, useStore } from '../lib/store'
import { buildFromRoutine } from '../lib/build'
import { fmtDur } from '../lib/calc'
import { Ic, NumInput, Sheet, Top, go, toast } from '../ui/common'
import { ExercisePicker } from './Exercises'

export function startRoutine(r: Routine, opts: { deload?: boolean; abs?: boolean } = {}) {
  const st = getState()
  if (st.active) { toast('Finish or discard your current workout first'); go('/workout'); return }
  startWorkout(buildFromRoutine(r, st, opts))
  go('/workout')
}

export const routineSummary = (r: Routine) =>
  r.exercises.map((e) => getExercise(e.exerciseId)?.name.replace(/ \(.*\)/, '')).filter(Boolean).slice(0, 4).join(' · ') + (r.exercises.length > 4 ? ` +${r.exercises.length - 4}` : '')

export function RoutineEditor({ id }: { id: string }) {
  const st = useStore()
  const existing = st.routines.find((r) => r.id === id)
  const [r, setR] = useState<Routine>(() => existing ?? { id: uid(), name: '', exercises: [] })
  const [picker, setPicker] = useState(false)
  const [restFor, setRestFor] = useState<string | null>(null)
  const upd = (exId: string, p: Partial<RoutineEx>) => setR((x) => ({ ...x, exercises: x.exercises.map((e) => (e.id === exId ? { ...e, ...p } : e)) }))
  const move = (i: number, d: number) => setR((x) => {
    const l = [...x.exercises]; const j = i + d
    if (j < 0 || j >= l.length) return x
    ;[l[i], l[j]] = [l[j], l[i]]
    return { ...x, exercises: l }
  })
  const save = () => {
    if (!r.name.trim()) return toast('Name your routine first')
    saveRoutine({ ...r, name: r.name.trim() })
    go('/')
  }
  const restEx = r.exercises.find((e) => e.id === restFor)
  return (
    <div className="page">
      <Top title={existing ? 'Edit routine' : 'New routine'} backTo="/" right={<button className="btn primary small" onClick={save}>Save</button>} />
      <input className="field" placeholder="Routine name" value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} />
      <label className="lbl">Folder</label>
      <select className="field" value={r.folderId ?? ''} onChange={(e) => setR({ ...r, folderId: e.target.value || undefined })}>
        <option value="">No folder</option>
        {st.folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
      </select>
      {r.exercises.map((e, i) => {
        const ex = getExercise(e.exerciseId)
        if (!ex) return null
        const unit = ex.type === 'duration' ? 'seconds' : ex.type === 'distance' ? ex.unit ?? 'm' : 'reps'
        const next = r.exercises[i + 1]
        return (
          <div key={e.id} className={'ex ' + (e.supersetId ? 'ss' : '')}>
            <div className="ex-head">
              <div className="ex-name">{ex.name}</div>
              <button className="ex-menu" onClick={() => move(i, -1)} aria-label="Move up" style={{ transform: 'rotate(180deg)' }}><Ic n="down" /></button>
              <button className="ex-menu" onClick={() => move(i, 1)} aria-label="Move down"><Ic n="down" /></button>
              <button className="ex-menu" onClick={() => setR({ ...r, exercises: r.exercises.filter((x) => x.id !== e.id) })} aria-label="Remove"><Ic n="trash" s={20} /></button>
            </div>
            <div className="row" style={{ marginTop: 8 }}>
              <div style={{ width: 112 }}>
                <div className="tiny mute">Sets</div>
                <div className="row" style={{ gap: 4 }}>
                  <button className="btn small" onClick={() => upd(e.id, { sets: Math.max(1, e.sets - 1) })}>−</button>
                  <b style={{ minWidth: 24, textAlign: 'center' }}>{e.sets}</b>
                  <button className="btn small" onClick={() => upd(e.id, { sets: e.sets + 1 })}>+</button>
                </div>
              </div>
              <div className="grow">
                <div className="tiny mute">Target {unit} (min – max)</div>
                <div className="row" style={{ gap: 6 }}>
                  <NumInput className="num" value={e.repMin} onChange={(v) => upd(e.id, { repMin: v ?? 0, repMax: Math.max(e.repMax, v ?? 0) })} />
                  <span>–</span>
                  <NumInput className="num" value={e.repMax} onChange={(v) => upd(e.id, { repMax: v ?? 0 })} />
                </div>
              </div>
            </div>
            <div className="ex-tools" style={{ marginTop: 8 }}>
              <button className="chip" onClick={() => setRestFor(e.id)}>⏱ Rest {fmtDur(e.rest)}</button>
              {e.supersetId
                ? <button className="chip on" onClick={() => setR({ ...r, exercises: r.exercises.map((x) => (x.id === e.id ? { ...x, supersetId: undefined } : x)) })}>Superset ✓</button>
                : next && <button className="chip" onClick={() => { const sid = next.supersetId ?? uid(); setR({ ...r, exercises: r.exercises.map((x) => (x.id === e.id || x.id === next.id ? { ...x, supersetId: sid } : x)) }) }}>Superset with next</button>}
            </div>
            <input className="ex-note" placeholder="Note (e.g. reps per leg)" value={e.note ?? ''} onChange={(ev) => upd(e.id, { note: ev.target.value })} />
          </div>
        )
      })}
      <button className="btn primary block" style={{ marginTop: 14 }} onClick={() => setPicker(true)}><Ic n="plus" /> Add exercise</button>
      {existing && <button className="btn danger block" style={{ marginTop: 16 }} onClick={() => { if (confirm(`Delete "${r.name}"?`)) { deleteRoutine(r.id); go('/') } }}>Delete routine</button>}
      {picker && <ExercisePicker onClose={() => setPicker(false)} onPick={(list) => {
        setR((x) => ({ ...x, exercises: [...x.exercises, ...list.map((ex) => ({ id: uid(), exerciseId: ex.id, sets: 3, repMin: ex.type === 'duration' ? 30 : ex.type === 'distance' ? (ex.unit === 'km' ? 1 : 20) : 8, repMax: ex.type === 'duration' ? 30 : ex.type === 'distance' ? (ex.unit === 'km' ? 1 : 30) : 12, rest: ex.rest ?? getState().settings.defaultRest }))] }))
        setPicker(false)
      }} />}
      {restEx && (
        <Sheet title="Rest time" onClose={() => setRestFor(null)}>
          <div className="center" style={{ fontSize: 40, fontWeight: 850, marginBottom: 12 }}>{fmtDur(restEx.rest)}</div>
          <div className="row">
            <button className="btn grow" onClick={() => upd(restEx.id, { rest: Math.max(0, restEx.rest - 15) })}>−15 s</button>
            <button className="btn grow" onClick={() => upd(restEx.id, { rest: restEx.rest + 15 })}>+15 s</button>
          </div>
          <div className="chips" style={{ marginTop: 12, flexWrap: 'wrap' }}>
            {[30, 45, 60, 90, 120, 150, 180, 240].map((s) => <button key={s} className={'chip ' + (restEx.rest === s ? 'on' : '')} onClick={() => upd(restEx.id, { rest: s })}>{fmtDur(s)}</button>)}
          </div>
          <button className="btn primary block" style={{ marginTop: 10 }} onClick={() => setRestFor(null)}>Done</button>
        </Sheet>
      )}
    </div>
  )
}

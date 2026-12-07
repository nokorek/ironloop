import { useMemo, useState } from 'react'
import { MUSCLES, muscleLabel, uid, type Exercise, type ExType, type Muscle } from '../types'
import { allExercises, deleteCustom, getExercise, saveCustom, useStore } from '../lib/store'
import { PR_LABEL, bestsOf, fmtDate, fmtSet, historyIndex, metricsFor, METRIC_LABEL, prKinds, prValueText, series, num, fmtDur, type Metric } from '../lib/calc'
import { Ic, LineChart, Sheet, Top, go, toast } from '../ui/common'

export const TYPE_LABEL: Record<ExType, string> = {
  weightReps: 'Weight + reps', bodyweightReps: 'Bodyweight reps', weightedBodyweight: 'Weighted bodyweight',
  duration: 'Duration', distance: 'Distance (+ time)',
}

export function ExerciseForm({ initial, onClose, onSaved }: { initial?: Exercise; onClose: () => void; onSaved?: (e: Exercise) => void }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [type, setType] = useState<ExType>(initial?.type ?? 'weightReps')
  const [unit, setUnit] = useState<'m' | 'km'>(initial?.unit ?? 'm')
  const [primary, setPrimary] = useState<Muscle[]>(initial?.primary ?? [])
  const [secondary, setSecondary] = useState<Muscle[]>(initial?.secondary ?? [])
  const [equipment, setEquipment] = useState(initial?.equipment ?? '')
  const [cues, setCues] = useState(initial?.cues ?? '')
  const flip = (list: Muscle[], set: (l: Muscle[]) => void, m: Muscle) => set(list.includes(m) ? list.filter((x) => x !== m) : [...list, m])
  const save = () => {
    if (!name.trim()) return toast('Give it a name')
    const e: Exercise = {
      id: initial?.id ?? 'c-' + uid(), name: name.trim(), type, primary, secondary: secondary.filter((m) => !primary.includes(m)),
      equipment: equipment.trim() || 'Custom', cues: cues.trim() || 'No cues yet.', custom: true,
      unit: type === 'distance' ? unit : undefined, inc: initial?.inc, rest: initial?.rest,
    }
    saveCustom(e)
    onSaved?.(e)
    onClose()
  }
  return (
    <Sheet title={initial ? 'Edit exercise' : 'New exercise'} onClose={onClose}>
      <input className="field" placeholder="Exercise name" value={name} onChange={(e) => setName(e.target.value)} />
      <label className="lbl">Type</label>
      <div className="chips" style={{ flexWrap: 'wrap' }}>
        {(Object.keys(TYPE_LABEL) as ExType[]).map((t) => <button key={t} className={'chip ' + (type === t ? 'on' : '')} onClick={() => setType(t)}>{TYPE_LABEL[t]}</button>)}
      </div>
      {type === 'distance' && (
        <div className="row" style={{ marginTop: 6 }}>
          <span className="mute small">Type distance in</span>
          {(['m', 'km'] as const).map((u) => <button key={u} className={'chip ' + (unit === u ? 'on' : '')} onClick={() => setUnit(u)}>{u}</button>)}
        </div>
      )}
      <label className="lbl">Main muscles</label>
      <div className="chips" style={{ flexWrap: 'wrap' }}>
        {MUSCLES.map((m) => <button key={m.id} className={'chip ' + (primary.includes(m.id) ? 'on' : '')} onClick={() => flip(primary, setPrimary, m.id)}>{m.label}</button>)}
      </div>
      <label className="lbl">Helper muscles</label>
      <div className="chips" style={{ flexWrap: 'wrap' }}>
        {MUSCLES.map((m) => <button key={m.id} className={'chip ' + (secondary.includes(m.id) ? 'on' : '')} onClick={() => flip(secondary, setSecondary, m.id)}>{m.label}</button>)}
      </div>
      <label className="lbl">Equipment</label>
      <input className="field" placeholder="e.g. Dumbbell" value={equipment} onChange={(e) => setEquipment(e.target.value)} />
      <label className="lbl">Form cues</label>
      <textarea className="field" placeholder="Short tips for good form" value={cues} onChange={(e) => setCues(e.target.value)} />
      <div className="gap" />
      <button className="btn primary block" onClick={save}>Save exercise</button>
    </Sheet>
  )
}

/** Full-screen-ish picker. Multi-select; returns chosen exercises. */
export function ExercisePicker({ onPick, onClose, single }: { onPick: (e: Exercise[]) => void; onClose: () => void; single?: boolean }) {
  useStore()
  const [q, setQ] = useState('')
  const [mus, setMus] = useState<Muscle | null>(null)
  const [sel, setSel] = useState<string[]>([])
  const [creating, setCreating] = useState(false)
  const list = allExercises()
    .filter((e) => (!q || e.name.toLowerCase().includes(q.toLowerCase())) && (!mus || e.primary.includes(mus) || e.secondary.includes(mus)))
    .sort((a, b) => a.name.localeCompare(b.name))
  const toggle = (e: Exercise) => (single ? onPick([e]) : setSel((s) => (s.includes(e.id) ? s.filter((x) => x !== e.id) : [...s, e.id])))
  return (
    <Sheet onClose={onClose}>
      <div style={{ minHeight: '70vh' }}>
        <div className="row">
          <input className="field grow" placeholder="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn small" onClick={() => setCreating(true)}><Ic n="plus" s={18} /> New</button>
        </div>
        <div className="chips" style={{ marginTop: 8 }}>
          <button className={'chip ' + (!mus ? 'on' : '')} onClick={() => setMus(null)}>All</button>
          {MUSCLES.map((m) => <button key={m.id} className={'chip ' + (mus === m.id ? 'on' : '')} onClick={() => setMus(m.id)}>{m.label}</button>)}
        </div>
        {list.map((e) => (
          <button key={e.id} className="item" onClick={() => toggle(e)} style={sel.includes(e.id) ? { background: 'rgba(124,245,192,.12)', borderRadius: 12 } : undefined}>
            <div className="grow">
              <div style={{ fontWeight: 650 }}>{e.name}</div>
              <div className="sub">{e.primary.map(muscleLabel).join(', ') || '–'}{e.custom ? ' · custom' : ''}</div>
            </div>
            {sel.includes(e.id) && <Ic n="check" />}
          </button>
        ))}
        {!list.length && <div className="empty">Nothing found. Tap "New" to create it.</div>}
        {!single && sel.length > 0 && (
          <div style={{ position: 'sticky', bottom: 0, paddingTop: 8 }}>
            <button className="btn primary block" onClick={() => onPick(sel.map((id) => getExercise(id)!).filter(Boolean))}>Add {sel.length} exercise{sel.length > 1 ? 's' : ''}</button>
          </div>
        )}
      </div>
      {creating && <ExerciseForm onClose={() => setCreating(false)} onSaved={(e) => (single ? onPick([e]) : setSel((s) => [...s, e.id]))} />}
    </Sheet>
  )
}

export function ExercisesPage() {
  const st = useStore()
  const [q, setQ] = useState('')
  const [mus, setMus] = useState<Muscle | null>(null)
  const [creating, setCreating] = useState(false)
  const idx = historyIndex(st.workouts)
  const list = useMemo(() => allExercises()
    .filter((e) => (!q || e.name.toLowerCase().includes(q.toLowerCase())) && (!mus || e.primary.includes(mus)))
    .sort((a, b) => a.name.localeCompare(b.name)), [q, mus, st.custom])
  return (
    <div className="page">
      <Top title="Exercises" right={<button className="btn small" onClick={() => setCreating(true)}><Ic n="plus" s={18} /> New</button>} />
      <input className="field" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="chips" style={{ marginTop: 10 }}>
        <button className={'chip ' + (!mus ? 'on' : '')} onClick={() => setMus(null)}>All</button>
        {MUSCLES.map((m) => <button key={m.id} className={'chip ' + (mus === m.id ? 'on' : '')} onClick={() => setMus(m.id)}>{m.label}</button>)}
      </div>
      <div className="list">
        {list.map((e) => (
          <button key={e.id} className="item" onClick={() => go('/exercise/' + e.id)}>
            <div className="grow">
              <div style={{ fontWeight: 650 }}>{e.name}</div>
              <div className="sub">{e.primary.map(muscleLabel).join(', ') || '–'}{e.custom ? ' · custom' : ''}</div>
            </div>
            {idx.get(e.id) && <span className="pill">{idx.get(e.id)!.length}×</span>}
            <span className="chev"><Ic n="chev" /></span>
          </button>
        ))}
      </div>
      {creating && <ExerciseForm onClose={() => setCreating(false)} />}
    </div>
  )
}

export function ExerciseDetail({ id }: { id: string }) {
  const st = useStore()
  const ex = getExercise(id)
  const [metric, setMetric] = useState<Metric | null>(null)
  const [edit, setEdit] = useState(false)
  if (!ex) return <div className="page"><Top title="Exercise" backTo="/exercises" /><div className="empty">Exercise not found.</div></div>
  const entries = historyIndex(st.workouts).get(ex.id) ?? []
  const metrics = metricsFor(ex)
  const m = metric && metrics.includes(metric) ? metric : metrics[0]
  const pts = series(entries, ex, m)
  const fmt = (v: number) =>
    m === 'duration' ? fmtDur(v) : m === 'distance' ? (ex.unit === 'km' ? `${num(v / 1000, 2)} km` : `${num(v, 1)} m`)
    : m === 'totalReps' || m === 'reps' ? `${Math.round(v)} reps` : `${num(v, 1)} kg`
  const b = bestsOf(entries, ex)
  return (
    <div className="page">
      <Top title={ex.name} backTo="/exercises" right={ex.custom ? <button className="back" style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--card)' }} onClick={() => setEdit(true)}><Ic n="edit" s={19} /></button> : undefined} />
      <div className="chips">
        {ex.primary.map((x) => <span key={x} className="pill acc">{muscleLabel(x)}</span>)}
        {ex.secondary.map((x) => <span key={x} className="pill">{muscleLabel(x)}</span>)}
        <span className="pill">{ex.equipment}</span>
      </div>
      <div className="card"><div className="h2" style={{ margin: '0 0 6px' }}>How to</div><p>{ex.cues}</p></div>
      <div className="h2">Progress</div>
      <div className="card">
        {metrics.length > 1 && (
          <div className="chips">{metrics.map((k) => <button key={k} className={'chip ' + (m === k ? 'on' : '')} onClick={() => setMetric(k)}>{METRIC_LABEL[k]}</button>)}</div>
        )}
        <LineChart points={pts} fmt={fmt} />
      </div>
      {entries.length > 0 && (
        <>
          <div className="h2">Personal records</div>
          <div className="list">
            {prKinds(ex).map((k) => (
              <div key={k} className="item"><span className="grow">🏆 {PR_LABEL[k]}</span><b>{prValueText(ex, k, b[k])}</b></div>
            ))}
          </div>
          <div className="h2">History</div>
          {[...entries].reverse().slice(0, 30).map((e) => (
            <button key={e.workout.id} className="card" style={{ display: 'block', width: '100%', textAlign: 'left' }} onClick={() => go('/history/' + e.workout.id)}>
              <div className="row"><b className="grow">{fmtDate(e.workout.start, true)}</b><span className="mute small">{e.workout.name}</span></div>
              <div className="small mute" style={{ marginTop: 6, lineHeight: 1.7 }}>
                {e.we.sets.map((s, i) => <div key={i}>{s.type !== 'normal' ? `[${s.type}] ` : ''}{fmtSet(ex, s)}{s.rpe ? ` @${s.rpe}` : ''}</div>)}
              </div>
            </button>
          ))}
        </>
      )}
      {!entries.length && <div className="empty">No history yet - log this exercise to see your progress here.</div>}
      {ex.custom && <button className="btn danger block" style={{ marginTop: 18 }} onClick={() => { if (confirm('Delete this custom exercise? Your logged history stays, but the name will be lost.')) { deleteCustom(ex.id); go('/exercises') } }}>Delete exercise</button>}
      {edit && <ExerciseForm initial={ex} onClose={() => setEdit(false)} />}
    </div>
  )
}

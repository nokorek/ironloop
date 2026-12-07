import { useEffect, useRef, useState } from 'react'
import type { Exercise, SetLog, SetType, WExercise } from '../types'
import { uid } from '../types'
import {
  PR_LABEL, addToBests, beaten, bestsOf, fmtDur, fmtSet, fmtVol, historyIndex, isWork, num, prValueText, workoutPRs, workoutSets, workoutVolume, fmtLong, fmtDate,
  type HistEntry,
} from '../lib/calc'
import { adjustRest, discardWorkout, finishWorkout, getExercise, getState, saveRoutine, startRest, stopRest, updateActive, useStore } from '../lib/store'
import { buildExercise, newSet, routineFromWorkout, setFromPrevious } from '../lib/build'
import { beep, buzz, unlockAudio } from '../lib/feedback'
import { saveSummaryImage } from '../lib/card'
import { PROGRAM_LOOP } from '../data/program'
import { Dialog, Ic, NumInput, Sheet, go, toast, useNow } from '../ui/common'
import { ExercisePicker } from './Exercises'
import { ToolsSheet } from './Tools'

// ---------- column layout per exercise type ----------
const COLS: Record<string, string> = {
  weightReps: '36px minmax(40px,1fr) 62px 52px 36px 42px',
  weightedBodyweight: '36px minmax(40px,1fr) 62px 52px 36px 42px',
  bodyweightReps: '36px minmax(40px,1fr) 64px 36px 42px',
  duration: '36px minmax(40px,1fr) 70px 36px 42px',
  distance: '36px minmax(40px,1fr) 64px 56px 36px 42px',
}
const HEADS: Record<string, string[]> = {
  weightReps: ['SET', 'PREVIOUS', 'KG', 'REPS', 'RPE', ''],
  weightedBodyweight: ['SET', 'PREVIOUS', '+KG', 'REPS', 'RPE', ''],
  bodyweightReps: ['SET', 'PREVIOUS', 'REPS', 'RPE', ''],
  duration: ['SET', 'PREVIOUS', 'SEC', 'RPE', ''],
  distance: ['SET', 'PREVIOUS', 'DIST', 'SEC', 'RPE', ''],
}

function prevText(ex: Exercise, last: HistEntry | undefined, set: SetLog, sets: SetLog[], i: number) {
  if (!last) return '–'
  const warm = set.type === 'warmup'
  const mine = sets.slice(0, i).filter((s) => (warm ? s.type === 'warmup' : isWork(s))).length
  const pool = last.we.sets.filter((s) => (warm ? s.type === 'warmup' : isWork(s)))
  const p = pool[mine]
  if (!p) return '–'
  switch (ex.type) {
    case 'weightReps': return `${num(p.weight ?? 0)}×${p.reps ?? 0}`
    case 'weightedBodyweight': return `+${num(p.weight ?? 0)}×${p.reps ?? 0}`
    case 'bodyweightReps': return `${p.reps ?? 0}`
    case 'duration': return `${p.duration ?? 0}s`
    case 'distance': return fmtSet(ex, p).replace(' · ', '/')
  }
}

const RPE_HELP: Record<number, string> = { 6: '4+ reps left', 7: '3 reps left', 7.5: '', 8: '2 reps left', 8.5: '', 9: '1 rep left', 9.5: '', 10: 'nothing left' }

function SetRow({ we, ex, set, i, last, onPatch, onDone, onType, onRpe }: {
  we: WExercise; ex: Exercise; set: SetLog; i: number; last: HistEntry | undefined
  onPatch: (p: Partial<SetLog>) => void; onDone: () => void; onType: () => void; onRpe: () => void
}) {
  const label = set.type === 'warmup' ? 'W' : set.type === 'drop' ? 'D' : set.type === 'failure' ? 'F'
    : String(we.sets.slice(0, i + 1).filter((s) => s.type !== 'warmup' && s.type !== 'drop' && s.type !== 'failure').length)
  const cls = set.type === 'warmup' ? 'w' : set.type === 'drop' ? 'd' : set.type === 'failure' ? 'f' : ''
  const unit = ex.unit ?? 'm'
  const t = ex.type
  return (
    <div className={'srow ' + (set.done ? 'done' : '')} style={{ gridTemplateColumns: COLS[t] }}>
      <button className={'sbtn ' + cls} onClick={onType} aria-label="Set type">{set.pr?.length ? '🏆' : label}</button>
      <div className="prev">{prevText(ex, last, set, we.sets, i)}</div>
      {(t === 'weightReps' || t === 'weightedBodyweight') && (<>
        <NumInput value={set.weight} onChange={(v) => onPatch({ weight: v })} placeholder="0" label="Weight" />
        <NumInput value={set.reps} onChange={(v) => onPatch({ reps: v })} placeholder="0" label="Reps" />
      </>)}
      {t === 'bodyweightReps' && <NumInput value={set.reps} onChange={(v) => onPatch({ reps: v })} placeholder="0" label="Reps" />}
      {t === 'duration' && <NumInput value={set.duration} onChange={(v) => onPatch({ duration: v })} placeholder="0" label="Seconds" />}
      {t === 'distance' && (<>
        <NumInput value={set.distance != null ? set.distance / (unit === 'km' ? 1000 : 1) : undefined} onChange={(v) => onPatch({ distance: v != null ? v * (unit === 'km' ? 1000 : 1) : undefined })} placeholder={unit} label="Distance" />
        <NumInput value={set.duration} onChange={(v) => onPatch({ duration: v })} placeholder="s" label="Seconds" />
      </>)}
      <button className={'rpe ' + (set.rpe ? 'on' : '')} onClick={onRpe} aria-label="RPE">{set.rpe ?? '–'}</button>
      <button className={'tick ' + (set.done ? 'on' : '')} onClick={onDone} aria-label="Complete set"><Ic n="check" s={22} w={3} /></button>
    </div>
  )
}

type Sheetstate =
  | { k: 'type'; weId: string; setId: string }
  | { k: 'rpe'; weId: string; setId: string }
  | { k: 'menu'; weId: string }
  | { k: 'rest'; weId: string }
  | { k: 'tools'; weId: string; tab: 'plates' | 'warmup' }
  | { k: 'replace'; weId: string }
  | null

export function WorkoutPage() {
  const st = useStore()
  const w = st.active
  const now = useNow(1000)
  const [sheet, setSheet] = useState<Sheetstate>(null)
  const [picker, setPicker] = useState(false)
  const [warn, setWarn] = useState<{ weId: string; setId: string; failure: boolean } | null>(null)
  const warned = useRef(new Set<string>())

  useEffect(() => { if (!w && location.hash.startsWith('#/workout')) go('/') }, [w])
  if (!w) return null
  const index = historyIndex(st.workouts)
  const lastOf = (id: string) => { const l = index.get(id); return l?.[l.length - 1] }
  const dur = (now - w.start) / 1000

  const patchEx = (weId: string, fn: (e: WExercise) => WExercise) => updateActive((a) => ({ ...a, exercises: a.exercises.map((e) => (e.id === weId ? fn(e) : e)) }))
  const patchSet = (weId: string, setId: string, p: Partial<SetLog>) => patchEx(weId, (e) => ({ ...e, sets: e.sets.map((s) => (s.id === setId ? { ...s, ...p } : s)) }))

  const maybeWarn = (weId: string, setId: string, failure: boolean) => {
    if (!st.settings.failureWarning || warned.current.has(setId)) return
    warned.current.add(setId)
    setWarn({ weId, setId, failure })
  }

  const completeSet = (we: WExercise, set: SetLog) => {
    unlockAudio()
    const ex = getExercise(we.exerciseId)
    if (!ex) return
    if (set.done) return patchSet(we.id, set.id, { done: false, pr: undefined })
    const missing =
      ((ex.type === 'weightReps' || ex.type === 'weightedBodyweight' || ex.type === 'bodyweightReps') && !set.reps) ||
      (ex.type === 'duration' && !set.duration) || (ex.type === 'distance' && !set.distance)
    if (missing) { buzz(40); return toast(ex.type === 'duration' ? 'Enter the time first' : ex.type === 'distance' ? 'Enter the distance first' : 'Enter the reps first') }
    // PR check against history + earlier sets in this workout
    const prior = index.get(ex.id) ?? []
    const b = bestsOf(prior, ex)
    for (const s of we.sets) if (s.id !== set.id) addToBests(b, ex, s)
    const hit = prior.length ? beaten(b, ex, { ...set, done: true }) : []
    patchSet(we.id, set.id, { done: true, pr: hit.length ? hit : undefined })
    if (hit.length) {
      const k = hit[0]
      toast(`🏆 New PR! ${ex.name}: ${PR_LABEL[k]}${hit.length > 1 ? ` +${hit.length - 1} more` : ''}`, 'pr')
      buzz([80, 50, 80, 50, 160])
    }
    // rest timer (skip inside a superset until its last exercise)
    const ai = w.exercises.findIndex((e) => e.id === we.id)
    const mid = we.supersetId && w.exercises[ai + 1]?.supersetId === we.supersetId
    if (!mid) startRest(set.type === 'warmup' ? Math.max(30, Math.round(we.rest / 2)) : we.rest, ex.name)
    if (set.rpe === 10 || set.type === 'failure') maybeWarn(we.id, set.id, set.type === 'failure')
  }

  const addSet = (we: WExercise) => {
    const ex = getExercise(we.exerciseId)!
    const l = we.sets[we.sets.length - 1]
    const s = newSet({ type: l?.type === 'warmup' ? 'normal' : 'normal' })
    if (l && l.type !== 'warmup') Object.assign(s, { weight: l.weight, reps: l.reps, duration: l.duration, distance: l.distance })
    else Object.assign(s, setFromPrevious(ex, lastOf(ex.id), we.sets.filter(isWork).length, we.repMin), { id: s.id })
    patchEx(we.id, (e) => ({ ...e, sets: [...e.sets, s] }))
  }

  const finish = () => {
    const done = w.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0)
    const open = w.exercises.reduce((a, e) => a + e.sets.filter((s) => !s.done).length, 0)
    if (!done) { if (confirm('No sets are completed yet. Discard this workout?')) { discardWorkout(); go('/') } return }
    if (open && !confirm(`${open} set${open > 1 ? 's are' : ' is'} not ticked off and will be left out. Finish the workout?`)) return
    const saved = finishWorkout()
    if (saved) go('/finish/' + saved.id)
  }

  const sheetEx = sheet && 'weId' in sheet ? w.exercises.find((e) => e.id === sheet.weId) : undefined
  const sheetSet = sheet && 'setId' in sheet ? sheetEx?.sets.find((s) => s.id === sheet.setId) : undefined

  return (
    <div style={{ paddingBottom: st.rest ? 130 : 40 }}>
      <div className="wk-head">
        <div className="inner">
          <div className="row">
            <button className="back" style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--card)', display: 'grid', placeItems: 'center' }} onClick={() => go('/')} aria-label="Minimise"><Ic n="down" /></button>
            <input className="wk-title" value={w.name} onChange={(e) => updateActive((a) => ({ ...a, name: e.target.value }))} aria-label="Workout name" />
            <button className="btn primary small" onClick={finish}>Finish</button>
          </div>
          <div className="wk-stats">
            <span>⏱ <b>{fmtDur(dur)}</b></span>
            <span><b>{fmtVol(workoutVolume({ ...w, exercises: w.exercises }))}</b> volume</span>
            <span><b>{workoutSets(w)}</b> sets</span>
          </div>
        </div>
      </div>
      <div className="page" style={{ paddingTop: 4 }}>
        {w.deload && <div className="banner">Deload week: half the sets and keep the weights comfortable. Recovery builds muscle too.</div>}
        {w.exercises.map((we, ai) => {
          const ex = getExercise(we.exerciseId)
          if (!ex) return null
          const last = lastOf(ex.id)
          const inSS = !!we.supersetId
          const first = w.exercises[ai - 1]?.supersetId === we.supersetId && inSS
          const target = we.repMin != null && we.repMax != null
            ? `${we.repMin === we.repMax ? we.repMin : we.repMin + '–' + we.repMax} ${ex.type === 'duration' ? 's' : ex.type === 'distance' ? (ex.unit ?? 'm') : 'reps'}` : ''
          return (
            <div key={we.id} className={'ex ' + (inSS ? 'ss' : '')} style={first ? { marginTop: 4 } : undefined}>
              <div className="ex-head">
                <button className="ex-name" onClick={() => go('/exercise/' + ex.id)}>{ex.name}</button>
                <button className="ex-menu" onClick={() => setSheet({ k: 'menu', weId: we.id })} aria-label="Exercise menu"><Ic n="more" /></button>
              </div>
              {(inSS || target) && <div className="tiny mute" style={{ padding: '0 4px 4px' }}>{inSS && <span style={{ color: 'var(--violet)', fontWeight: 700 }}>SUPERSET · </span>}{target && `Target ${target}`}</div>}
              {we.progress && <div className="prog">↑ {we.progress.text}</div>}
              <input className="ex-note" placeholder="Add notes…" value={we.note} onChange={(e) => patchEx(we.id, (x) => ({ ...x, note: e.target.value }))} />
              <div className="ex-tools">
                <button className="chip" onClick={() => setSheet({ k: 'rest', weId: we.id })}>⏱ Rest {fmtDur(we.rest)}</button>
                {(ex.type === 'weightReps' || ex.type === 'weightedBodyweight') && <button className="chip" onClick={() => setSheet({ k: 'tools', weId: we.id, tab: 'plates' })}>Plates</button>}
                {ai === 0 && ex.type === 'weightReps' && <button className="chip" onClick={() => setSheet({ k: 'tools', weId: we.id, tab: 'warmup' })}>Warm-up</button>}
              </div>
              <div className="sets">
                <div className="srow head" style={{ gridTemplateColumns: COLS[ex.type] }}>{HEADS[ex.type].map((h, i) => <span key={i}>{h}</span>)}</div>
                {we.sets.map((s, i) => (
                  <SetRow key={s.id} we={we} ex={ex} set={s} i={i} last={last}
                    onPatch={(p) => patchSet(we.id, s.id, p)}
                    onDone={() => completeSet(we, s)}
                    onType={() => setSheet({ k: 'type', weId: we.id, setId: s.id })}
                    onRpe={() => setSheet({ k: 'rpe', weId: we.id, setId: s.id })} />
                ))}
              </div>
              <button className="addset" onClick={() => addSet(we)}>+ Add set</button>
            </div>
          )
        })}
        <button className="btn primary block" style={{ marginTop: 14 }} onClick={() => setPicker(true)}><Ic n="plus" /> Add exercise</button>
        <label className="lbl">Workout notes</label>
        <textarea className="field" placeholder="How did it feel?" value={w.note} onChange={(e) => updateActive((a) => ({ ...a, note: e.target.value }))} />
        <button className="btn danger block" style={{ marginTop: 16 }} onClick={() => { if (confirm('Discard this workout? Nothing will be saved.')) { discardWorkout(); go('/') } }}>Discard workout</button>
      </div>

      {picker && (
        <ExercisePicker onClose={() => setPicker(false)} onPick={(list) => {
          updateActive((a) => ({ ...a, exercises: [...a.exercises, ...list.map((ex) => buildExercise(getState(), ex, undefined, false))] }))
          setPicker(false)
        }} />
      )}

      {sheet?.k === 'type' && sheetEx && sheetSet && (
        <Sheet title="Set type" onClose={() => setSheet(null)}>
          {([['normal', 'Normal set', ''], ['warmup', 'Warm-up set', 'w'], ['drop', 'Drop set', 'd'], ['failure', 'Failure set', 'f']] as [SetType, string, string][]).map(([t, label, c]) => (
            <button key={t} className="opt" onClick={() => {
              patchSet(sheetEx.id, sheetSet.id, { type: t })
              setSheet(null)
              if (t === 'failure') maybeWarn(sheetEx.id, sheetSet.id, true)
            }}>
              <span className={'sbtn ' + c} style={{ width: 40, height: 40 }}>{t === 'normal' ? '1' : t === 'warmup' ? 'W' : t === 'drop' ? 'D' : 'F'}</span>
              <span className="grow">{label}</span>{sheetSet.type === t && <Ic n="check" />}
            </button>
          ))}
          <button className="opt danger" onClick={() => { patchEx(sheetEx.id, (e) => ({ ...e, sets: e.sets.filter((s) => s.id !== sheetSet.id) })); setSheet(null) }}><Ic n="trash" /> Delete set</button>
        </Sheet>
      )}

      {sheet?.k === 'rpe' && sheetEx && sheetSet && (
        <Sheet title="How hard was it? (RPE)" onClose={() => setSheet(null)}>
          <div className="grid4">
            {[6, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((r) => (
              <button key={r} className={'btn ' + (sheetSet.rpe === r ? 'primary' : '')} onClick={() => {
                patchSet(sheetEx.id, sheetSet.id, { rpe: r }); setSheet(null)
                if (r === 10) maybeWarn(sheetEx.id, sheetSet.id, false)
              }}>{r}</button>
            ))}
          </div>
          <p className="small mute" style={{ margin: '12px 2px' }}>RPE 8 = about 2 reps left in the tank. 9 = 1 rep left. 10 = nothing left. Aim for 7–9 most of the time.</p>
          <button className="btn block" onClick={() => { patchSet(sheetEx.id, sheetSet.id, { rpe: undefined }); setSheet(null) }}>Clear RPE</button>
        </Sheet>
      )}

      {sheet?.k === 'rest' && sheetEx && (
        <Sheet title={`Rest timer · ${getExercise(sheetEx.exerciseId)?.name}`} onClose={() => setSheet(null)}>
          <div className="center" style={{ fontSize: 40, fontWeight: 850, margin: '4px 0 12px' }}>{fmtDur(sheetEx.rest)}</div>
          <div className="row">
            <button className="btn grow" onClick={() => patchEx(sheetEx.id, (e) => ({ ...e, rest: Math.max(0, e.rest - 15) }))}>−15 s</button>
            <button className="btn grow" onClick={() => patchEx(sheetEx.id, (e) => ({ ...e, rest: e.rest + 15 }))}>+15 s</button>
          </div>
          <div className="chips" style={{ marginTop: 12, flexWrap: 'wrap' }}>
            {[30, 45, 60, 90, 120, 150, 180, 240].map((s) => <button key={s} className={'chip ' + (sheetEx.rest === s ? 'on' : '')} onClick={() => patchEx(sheetEx.id, (e) => ({ ...e, rest: s }))}>{fmtDur(s)}</button>)}
          </div>
          <button className="btn primary block" style={{ marginTop: 10 }} onClick={() => setSheet(null)}>Done</button>
        </Sheet>
      )}

      {sheet?.k === 'tools' && sheetEx && (
        <ToolsSheet
          tab={sheet.tab} onClose={() => setSheet(null)}
          weight={sheetEx.sets.find((s) => isWork(s) && s.weight)?.weight}
          onAddWarmups={(list) => patchEx(sheetEx.id, (e) => ({
            ...e, sets: [...list.map((x) => newSet({ type: 'warmup', weight: x.weight, reps: x.reps })), ...e.sets.filter((s) => s.type !== 'warmup' || s.done)],
          }))}
        />
      )}

      {sheet?.k === 'menu' && sheetEx && (() => {
        const ai = w.exercises.findIndex((e) => e.id === sheetEx.id)
        const next = w.exercises[ai + 1]
        const close = () => setSheet(null)
        const move = (d: number) => updateActive((a) => {
          const l = [...a.exercises]; const j = ai + d
          if (j < 0 || j >= l.length) return a
          ;[l[ai], l[j]] = [l[j], l[ai]]
          return { ...a, exercises: l }
        })
        return (
          <Sheet title={getExercise(sheetEx.exerciseId)?.name} onClose={close}>
            {sheetEx.supersetId
              ? <button className="opt" onClick={() => { updateActive((a) => { const id = sheetEx.supersetId; const ex = a.exercises.map((e) => (e.id === sheetEx.id ? { ...e, supersetId: undefined } : e)); const left = ex.filter((e) => e.supersetId === id); return { ...a, exercises: left.length === 1 ? ex.map((e) => (e.supersetId === id ? { ...e, supersetId: undefined } : e)) : ex } }); close() }}>Remove from superset</button>
              : next && <button className="opt" onClick={() => { const id = next.supersetId ?? uid(); updateActive((a) => ({ ...a, exercises: a.exercises.map((e) => (e.id === sheetEx.id || e.id === next.id ? { ...e, supersetId: id } : e)) })); close(); toast('Superset created') }}>Superset with next exercise</button>}
            <button className="opt" onClick={() => { close(); setSheet({ k: 'replace', weId: sheetEx.id }) }}>Replace exercise</button>
            <button className="opt" onClick={() => { move(-1); close() }}>Move up</button>
            <button className="opt" onClick={() => { move(1); close() }}>Move down</button>
            <button className="opt" onClick={() => { close(); go('/exercise/' + sheetEx.exerciseId) }}>Form cues & history</button>
            <button className="opt danger" onClick={() => { updateActive((a) => ({ ...a, exercises: a.exercises.filter((e) => e.id !== sheetEx.id) })); close() }}><Ic n="trash" /> Remove exercise</button>
          </Sheet>
        )
      })()}

      {sheet?.k === 'replace' && sheetEx && (
        <ExercisePicker single onClose={() => setSheet(null)} onPick={([ex]) => {
          const fresh = buildExercise(getState(), ex, { sets: sheetEx.sets.length, rest: sheetEx.rest, repMin: sheetEx.repMin, repMax: sheetEx.repMax })
          patchEx(sheetEx.id, (e) => ({ ...fresh, id: e.id, note: e.note, supersetId: e.supersetId }))
          setSheet(null)
        }} />
      )}

      {warn && (
        <Dialog onClose={() => setWarn(null)}>
          <div style={{ fontSize: 40 }}>💪</div>
          <h3 style={{ fontSize: 21, margin: '6px 0 8px' }}>Strong effort - now stay smart</h3>
          <p style={{ lineHeight: 1.5 }}>You are 14 and your body is still growing. Try to stop <b>1–2 reps before failure</b>: you get almost the same muscle growth, recover faster and keep your form clean and safe.</p>
          <div className="row" style={{ marginTop: 18, flexDirection: 'column', alignItems: 'stretch' }}>
            <button className="btn primary" onClick={() => setWarn(null)}>Got it</button>
            {warn.failure && <button className="btn" onClick={() => { patchSet(warn.weId, warn.setId, { type: 'normal' }); setWarn(null) }}>Make it a normal set</button>}
          </div>
        </Dialog>
      )}
    </div>
  )
}

// ---------- global rest timer ----------
export function RestBar() {
  const { rest } = useStore()
  const now = useNow(250)
  const fired = useRef(0)
  const left = rest ? Math.ceil((rest.end - now) / 1000) : 0
  const over = !!rest && left <= 0
  useEffect(() => {
    if (rest && over && fired.current !== rest.end) {
      fired.current = rest.end
      buzz([350, 120, 350, 120, 600]); beep(3)
      const t = setTimeout(() => { if (getState().rest?.end === rest.end) stopRest() }, 6000)
      return () => clearTimeout(t)
    }
  }, [over, rest])
  if (!rest) return null
  const pct = Math.min(100, Math.max(0, ((rest.total * 1000 - (rest.end - now)) / (rest.total * 1000)) * 100))
  return (
    <div className={'restbar ' + (over ? 'over' : '')}>
      <div className="row">
        <div className="t">{over ? 'GO!' : fmtDur(left)}</div>
        <div className="grow small ell" style={{ opacity: 0.8 }}>{over ? 'Rest over - next set 💪' : 'Rest'}</div>
        {!over && <><button className="btn small" onClick={() => adjustRest(-15)}>−15</button><button className="btn small" onClick={() => adjustRest(15)}>+15</button></>}
        <button className="btn small" onClick={stopRest}>{over ? 'OK' : 'Skip'}</button>
      </div>
      <div className="bar"><i style={{ width: pct + '%' }} /></div>
    </div>
  )
}

// ---------- finish page ----------
export function FinishPage({ id }: { id: string }) {
  const st = useStore()
  const w = st.workouts.find((x) => x.id === id)
  const [saving, setSaving] = useState(false)
  if (!w) return <div className="page"><div className="empty">Workout not found.</div><button className="btn block" onClick={() => go('/')}>Home</button></div>
  const prs = workoutPRs(w, historyIndex(st.workouts), getExercise)
  const dur = ((w.end ?? w.start) - w.start) / 1000
  const nextId = PROGRAM_LOOP[st.settings.programPos % PROGRAM_LOOP.length]
  const next = st.routines.find((r) => r.id === nextId)
  const prList = prs.map((p) => ({ exercise: { name: p.exercise.name, id: p.exercise.id }, kind: p.kind, value: p.value }))
  return (
    <div className="page">
      <div className="center" style={{ margin: '6px 0 14px' }}>
        <div style={{ fontSize: 46 }}>{prs.length ? '🏆' : '✅'}</div>
        <h1 style={{ fontSize: 26, fontWeight: 850 }}>Workout complete!</h1>
        <p className="mute small">Nice work. Consistency beats intensity.</p>
      </div>
      <div className="summary">
        <div className="row"><b style={{ color: 'var(--accent)', letterSpacing: '.08em' }}>IRONLOOP</b><span className="grow" /><span className="mute small">{fmtDate(w.start, true)}</span></div>
        <h2 style={{ margin: '8px 0 14px' }}>{w.name}</h2>
        <div className="stats3">
          <div className="stat"><b>{fmtLong(dur)}</b><span>Time</span></div>
          <div className="stat"><b>{fmtVol(workoutVolume(w))}</b><span>Volume</span></div>
          <div className="stat"><b>{workoutSets(w)}</b><span>Sets</span></div>
        </div>
        {prs.length > 0 && (
          <div style={{ marginTop: 14 }}>
            <div className="h2" style={{ margin: '0 0 4px', color: 'var(--accent2)' }}>🏆 New records</div>
            {prs.slice(0, 8).map((p, i) => <div key={i} className="kv"><span>{p.exercise.name} <span className="mute small">· {PR_LABEL[p.kind]}</span></span><b style={{ color: 'var(--accent2)' }}>{prValueText(p.exercise, p.kind, p.value)}</b></div>)}
          </div>
        )}
        <div style={{ marginTop: 14 }}>
          {w.exercises.map((we) => {
            const ex = getExercise(we.exerciseId)
            if (!ex) return null
            const work = we.sets.filter(isWork)
            const best = [...work].sort((a, b) => (b.weight ?? 0) * (b.reps ?? 1) - (a.weight ?? 0) * (a.reps ?? 1))[0] ?? we.sets[0]
            return <div key={we.id} className="kv"><span>{work.length} × {ex.name}</span><span className="mute">{best ? fmtSet(ex, best) : ''}</span></div>
          })}
        </div>
      </div>
      <div className="gap" />
      <button className="btn primary block" disabled={saving} onClick={async () => { setSaving(true); await saveSummaryImage(w, prList); setSaving(false); toast('Image ready') }}><Ic n="dl" /> Save summary image</button>
      <div className="gap" />
      {next && st.active == null && <div className="banner ok">Next up: <b>{next.name}</b></div>}
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn grow" onClick={() => { const n = prompt('Routine name', w.name); if (n) { saveRoutine(routineFromWorkout(w, n)); toast('Saved as routine') } }}>Save as routine</button>
        <button className="btn grow" onClick={() => go('/history/' + w.id)}>Edit</button>
      </div>
      <button className="btn block" style={{ marginTop: 10 }} onClick={() => go('/')}>Done</button>
    </div>
  )
}


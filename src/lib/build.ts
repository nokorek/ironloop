import type { Exercise, Routine, RoutineEx, SetLog, WExercise, Workout } from '../types'
import { uid } from '../types'
import { ABS_ID, PROGRAM_ROUTINES } from '../data/program'
import { historyIndex, isWork, suggestProgress, type HistEntry } from './calc'
import { getExercise, type State } from './store'

export const newSet = (init: Partial<SetLog> = {}): SetLog => ({ id: uid(), type: 'normal', done: false, ...init })

export function greeting(ts = Date.now()) {
  const h = new Date(ts).getHours()
  return h < 5 ? 'Night' : h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening'
}

export function emptyWorkout(): Workout {
  return { id: uid(), name: `${greeting()} workout`, start: Date.now(), note: '', exercises: [] }
}

/** Blank set pre-filled from the last session (and rep-range default). */
export function setFromPrevious(ex: Exercise, last: HistEntry | undefined, i: number, repMin?: number, progressTo?: number, type: SetType2 = 'normal'): SetLog {
  const pool = (last?.we.sets ?? []).filter((s) => (type === 'warmup' ? s.type === 'warmup' : isWork(s)))
  const p = pool[i] ?? pool[pool.length - 1]
  const s = newSet({ type })
  switch (ex.type) {
    case 'weightReps':
    case 'weightedBodyweight':
      s.weight = progressTo ?? p?.weight
      s.reps = progressTo != null ? repMin ?? p?.reps : p?.reps ?? repMin
      break
    case 'bodyweightReps': s.reps = p?.reps ?? repMin; break
    case 'duration': s.duration = progressTo ?? p?.duration ?? repMin; break
    case 'distance': s.distance = p?.distance ?? (ex.unit === 'km' ? undefined : repMin); s.duration = p?.duration; break
  }
  return s
}
type SetType2 = SetLog['type']

export function lastEntry(st: State, exerciseId: string): HistEntry | undefined {
  const l = historyIndex(st.workouts).get(exerciseId)
  return l?.[l.length - 1]
}

export function buildExercise(st: State, ex: Exercise, plan?: Partial<RoutineEx>, deload = false): WExercise {
  const last = lastEntry(st, ex.id)
  const progress = suggestProgress(ex, last, plan?.repMax)
  const planned = plan?.sets ?? 3
  const count = deload ? Math.max(1, Math.ceil(planned / 2)) : planned
  const to = progress && progress.to > 0 ? progress.to : undefined
  return {
    id: uid(), exerciseId: ex.id, note: plan?.note ?? '', rest: plan?.rest ?? ex.rest ?? st.settings.defaultRest,
    supersetId: plan?.supersetId, repMin: plan?.repMin, repMax: plan?.repMax, progress,
    sets: Array.from({ length: count }, (_, i) => setFromPrevious(ex, last, i, plan?.repMin, to)),
  }
}

export function buildFromRoutine(r: Routine, st: State, opts: { deload?: boolean; abs?: boolean } = {}): Workout {
  const list = [...r.exercises]
  if (opts.abs && r.id !== ABS_ID) {
    const abs = st.routines.find((x) => x.id === ABS_ID) ?? PROGRAM_ROUTINES.find((x) => x.id === ABS_ID)
    if (abs) list.push(...abs.exercises)
  }
  const exercises: WExercise[] = []
  for (const re of list) {
    const ex = getExercise(re.exerciseId)
    if (ex) exercises.push(buildExercise(st, ex, re, !!opts.deload))
  }
  return {
    id: uid(), name: opts.abs && r.id !== ABS_ID ? `${r.name} + Abs` : r.name, start: Date.now(), note: '',
    exercises, routineId: r.id, deload: opts.deload || undefined,
  }
}

export function routineFromWorkout(w: Workout, name: string): Routine {
  return {
    id: uid(), name,
    exercises: w.exercises.map((e) => {
      const work = e.sets.filter(isWork)
      const reps = work.map((s) => s.reps ?? s.duration ?? s.distance ?? 0).filter(Boolean)
      return {
        id: uid(), exerciseId: e.exerciseId, sets: Math.max(1, work.length),
        repMin: e.repMin ?? (reps.length ? Math.min(...reps) : 8), repMax: e.repMax ?? (reps.length ? Math.max(...reps) : 12),
        rest: e.rest, supersetId: e.supersetId,
      }
    }),
  }
}

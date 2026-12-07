import type { Exercise, Muscle, Progress, SetLog, Workout, WExercise } from '../types'
import { MUSCLES } from '../types'

const DAY = 86400000
export const DAY_MS = DAY

// ---------- formatting ----------
export const num = (n: number, d = 2) => String(+n.toFixed(d))
export function fmtDur(sec: number) {
  sec = Math.max(0, Math.round(sec))
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`
}
export function fmtLong(sec: number) {
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60)
  return h ? `${h}h ${m}m` : `${m}m`
}
export const fmtVol = (kg: number) => (kg >= 10000 ? `${num(kg / 1000, 1)} t` : `${Math.round(kg).toLocaleString('en')} kg`)
export const fmtDist = (m: number) => (m >= 1000 ? `${num(m / 1000, 2)} km` : `${num(m, 1)} m`)
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const fmtDate = (ts: number, withYear = false) => {
  const d = new Date(ts)
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}${withYear ? ' ' + d.getFullYear() : ''}`
}
export const fmtShort = (ts: number) => `${new Date(ts).getDate()} ${MONTHS[new Date(ts).getMonth()]}`
export const monthName = (y: number, m: number) => `${MONTHS[m]} ${y}`
export const fmtTime = (ts: number) => {
  const d = new Date(ts)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
export const dayKey = (ts: number) => {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const startOfDay = (ts: number) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime() }
/** Monday 00:00 of the week containing ts */
export const startOfWeek = (ts: number) => {
  const d = new Date(startOfDay(ts))
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d.getTime()
}
export const addDays = (ts: number, n: number) => { const d = new Date(ts); d.setDate(d.getDate() + n); return d.getTime() }
export const startOfMonth = (y: number, m: number) => new Date(y, m, 1).getTime()

// ---------- strength maths ----------
export const e1rm = (w: number, r: number) => (r <= 0 || w <= 0 ? 0 : r === 1 ? w : w * (1 + r / 30))
export const isWork = (s: SetLog) => s.type !== 'warmup'
export const setVol = (s: SetLog) => (s.weight ?? 0) * (s.reps ?? 0)
export const workoutVolume = (w: Workout) =>
  w.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done && isWork(s)).reduce((b, s) => b + setVol(s), 0), 0)
export const workoutSets = (w: Workout) =>
  w.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done && isWork(s)).length, 0)

export function fmtSet(ex: Exercise | undefined, s: SetLog): string {
  const t = ex?.type ?? 'weightReps'
  const unit = ex?.unit ?? 'm'
  const dist = s.distance != null ? (unit === 'km' ? `${num(s.distance / 1000, 2)} km` : `${num(s.distance, 1)} m`) : ''
  switch (t) {
    case 'weightReps': return `${num(s.weight ?? 0)} kg × ${s.reps ?? 0}`
    case 'weightedBodyweight': return `+${num(s.weight ?? 0)} kg × ${s.reps ?? 0}`
    case 'bodyweightReps': return `${s.reps ?? 0} reps`
    case 'duration': return fmtDur(s.duration ?? 0)
    case 'distance': return [dist, s.duration ? fmtDur(s.duration) : ''].filter(Boolean).join(' · ') || '–'
  }
}

// ---------- history index ----------
export interface HistEntry { workout: Workout; we: WExercise }
const cache = new WeakMap<Workout[], Map<string, HistEntry[]>>()
/** Finished workouts only, oldest first, per exercise. Only done sets are kept. */
export function historyIndex(workouts: Workout[]): Map<string, HistEntry[]> {
  let m = cache.get(workouts)
  if (m) return m
  m = new Map()
  const sorted = [...workouts].filter((w) => w.end).sort((a, b) => a.start - b.start)
  for (const w of sorted)
    for (const we of w.exercises) {
      const sets = we.sets.filter((s) => s.done)
      if (!sets.length) continue
      const list = m.get(we.exerciseId) ?? []
      list.push({ workout: w, we: { ...we, sets } })
      m.set(we.exerciseId, list)
    }
  cache.set(workouts, m)
  return m
}

// ---------- personal records ----------
export type PRKind = 'weight' | 'e1rm' | 'setVol' | 'reps' | 'duration' | 'distance'
export const PR_LABEL: Record<PRKind, string> = {
  weight: 'Heaviest weight', e1rm: 'Estimated 1RM', setVol: 'Best set volume',
  reps: 'Most reps in a set', duration: 'Longest time', distance: 'Longest distance',
}
export type Bests = Record<PRKind, number>
export const emptyBests = (): Bests => ({ weight: 0, e1rm: 0, setVol: 0, reps: 0, duration: 0, distance: 0 })

export function setMetrics(ex: Exercise, s: SetLog): Partial<Bests> {
  switch (ex.type) {
    case 'weightReps':
    case 'weightedBodyweight':
      return { weight: s.weight ?? 0, e1rm: e1rm(s.weight ?? 0, s.reps ?? 0), setVol: setVol(s), reps: s.reps ?? 0 }
    case 'bodyweightReps': return { reps: s.reps ?? 0 }
    case 'duration': return { duration: s.duration ?? 0 }
    case 'distance': return { distance: s.distance ?? 0 }
  }
}
export const prKinds = (ex: Exercise): PRKind[] =>
  ex.type === 'weightReps' || ex.type === 'weightedBodyweight' ? ['weight', 'e1rm', 'setVol', 'reps']
    : ex.type === 'bodyweightReps' ? ['reps'] : ex.type === 'duration' ? ['duration'] : ['distance']

export function addToBests(b: Bests, ex: Exercise, s: SetLog) {
  if (!s.done || !isWork(s)) return
  const m = setMetrics(ex, s)
  for (const k of Object.keys(m) as PRKind[]) if ((m[k] ?? 0) > b[k]) b[k] = m[k]!
}
export function bestsOf(entries: HistEntry[], ex: Exercise): Bests {
  const b = emptyBests()
  for (const e of entries) for (const s of e.we.sets) addToBests(b, ex, s)
  return b
}
/** Which PRs does this set beat vs the given bests (only meaningful if bests exist). */
export function beaten(b: Bests, ex: Exercise, s: SetLog): PRKind[] {
  if (!isWork(s)) return []
  const m = setMetrics(ex, s)
  return prKinds(ex).filter((k) => (m[k] ?? 0) > b[k] + 1e-9 && b[k] > 0)
}
export function prValueText(ex: Exercise, k: PRKind, v: number) {
  if (k === 'weight') return `${num(v)} kg`
  if (k === 'e1rm') return `${num(v, 1)} kg`
  if (k === 'setVol') return `${Math.round(v)} kg`
  if (k === 'reps') return `${v} reps`
  if (k === 'duration') return fmtDur(v)
  return ex.unit === 'km' ? `${num(v / 1000, 2)} km` : `${num(v, 1)} m`
}

/** PRs achieved in a finished workout compared with everything before it. */
export function workoutPRs(w: Workout, index: Map<string, HistEntry[]>, exOf: (id: string) => Exercise | undefined) {
  const out: { exercise: Exercise; kind: PRKind; value: number }[] = []
  for (const we of w.exercises) {
    const ex = exOf(we.exerciseId)
    if (!ex) continue
    const prior = (index.get(we.exerciseId) ?? []).filter((e) => e.workout.start < w.start)
    if (!prior.length) continue
    const b = bestsOf(prior, ex)
    const now = emptyBests()
    for (const s of we.sets) addToBests(now, ex, s)
    for (const k of prKinds(ex)) if (b[k] > 0 && now[k] > b[k] + 1e-9) out.push({ exercise: ex, kind: k, value: now[k] })
  }
  return out
}

// ---------- chart series ----------
export type Metric = 'weight' | 'e1rm' | 'setVol' | 'totalReps' | 'reps' | 'duration' | 'distance'
export const METRIC_LABEL: Record<Metric, string> = {
  weight: 'Heaviest weight', e1rm: 'Estimated 1RM', setVol: 'Best set volume', totalReps: 'Total reps',
  reps: 'Best reps', duration: 'Longest time', distance: 'Longest distance',
}
export const metricsFor = (ex: Exercise): Metric[] =>
  ex.type === 'weightReps' || ex.type === 'weightedBodyweight' ? ['weight', 'e1rm', 'setVol', 'totalReps']
    : ex.type === 'bodyweightReps' ? ['totalReps', 'reps'] : ex.type === 'duration' ? ['duration'] : ['distance']
export function series(entries: HistEntry[], ex: Exercise, metric: Metric) {
  return entries.map((e) => {
    const sets = e.we.sets.filter(isWork)
    let v = 0
    for (const s of sets) {
      const m = setMetrics(ex, s)
      if (metric === 'totalReps') v += s.reps ?? 0
      else if (metric === 'reps') v = Math.max(v, s.reps ?? 0)
      else v = Math.max(v, (m as Record<string, number>)[metric] ?? 0)
    }
    return { x: e.workout.start, y: v }
  }).filter((p) => p.y > 0)
}

// ---------- auto progression ----------
export function suggestProgress(ex: Exercise, last: HistEntry | undefined, repMax?: number): Progress | undefined {
  if (!last || !repMax) return
  const work = last.we.sets.filter((s) => s.type === 'normal')
  if (!work.length) return
  if (ex.type === 'duration') {
    if (work.every((s) => (s.duration ?? 0) >= repMax)) {
      const base = Math.min(...work.map((s) => s.duration ?? 0))
      return { from: base, to: base + 5, text: `Hit ${repMax}s on every set - try ${base + 5}s` }
    }
    return
  }
  if (ex.type === 'distance') return
  if (!work.every((s) => (s.reps ?? 0) >= repMax)) return
  if (ex.type === 'bodyweightReps') return { from: 0, to: 0, text: `Top of the range on every set - add a little weight or make it harder` }
  const base = Math.min(...work.map((s) => s.weight ?? 0))
  const inc = ex.inc ?? 2.5
  return { from: base, to: base + inc, text: `Top of the range on every set - add ${num(inc)} kg (${num(base)} -> ${num(base + inc)})` }
}

// ---------- plates & warm-up ----------
export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25]
export function platesPerSide(target: number, bar = 20, avail = PLATES) {
  let rem = (target - bar) / 2
  const out: number[] = []
  if (rem < 0) return { perSide: out, left: 0, tooLight: true }
  for (const p of avail) while (rem + 1e-9 >= p) { out.push(p); rem -= p }
  return { perSide: out, left: Math.round(rem * 2 * 100) / 100, tooLight: false }
}
export const roundTo = (n: number, step = 2.5) => Math.round(n / step) * step
export function warmupSets(work: number, bar = 20) {
  if (work <= bar + 5) return []
  const out: { weight: number; reps: number }[] = []
  if (work >= 50) out.push({ weight: bar, reps: 10 })
  for (const [pct, reps] of [[0.5, 5], [0.7, 3], [0.85, 1]] as const) {
    const w = Math.max(bar, roundTo(work * pct))
    if (w < work && !out.some((o) => o.weight === w)) out.push({ weight: w, reps })
  }
  return out
}

// ---------- weekly bookkeeping ----------
export function weekNumber(programStart: number, now = Date.now()) {
  return Math.max(0, Math.round((startOfWeek(now) - startOfWeek(programStart)) / (7 * DAY))) + 1
}
export const isDeloadWeek = (programStart: number, now = Date.now()) => weekNumber(programStart, now) % 4 === 0

export function muscleSets(workouts: Workout[], exOf: (id: string) => Exercise | undefined, from: number, to: number) {
  const r = Object.fromEntries(MUSCLES.map((m) => [m.id, 0])) as Record<Muscle, number>
  for (const w of workouts) {
    if (!w.end || w.start < from || w.start >= to) continue
    for (const we of w.exercises) {
      const ex = exOf(we.exerciseId)
      if (!ex) continue
      const n = we.sets.filter((s) => s.done && isWork(s)).length
      for (const m of ex.primary) r[m] += n
      for (const m of ex.secondary) r[m] += n * 0.5
    }
  }
  return r
}

export function weeklyStreak(workouts: Workout[], goal: number, now = Date.now()) {
  const counts = new Map<number, number>()
  for (const w of workouts) if (w.end) counts.set(startOfWeek(w.start), (counts.get(startOfWeek(w.start)) ?? 0) + 1)
  let wk = startOfWeek(now)
  let streak = (counts.get(wk) ?? 0) >= goal ? 1 : 0
  wk = addDays(wk, -7)
  while ((counts.get(wk) ?? 0) >= goal) { streak++; wk = addDays(wk, -7) }
  return streak
}
export function dayStreak(workouts: Workout[], now = Date.now()) {
  const days = new Set(workouts.filter((w) => w.end).map((w) => dayKey(w.start)))
  let d = startOfDay(now), n = 0
  if (!days.has(dayKey(d))) d = addDays(d, -1)
  while (days.has(dayKey(d))) { n++; d = addDays(d, -1) }
  return n
}

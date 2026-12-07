import { openDB, type IDBPDatabase } from 'idb'
import { useSyncExternalStore } from 'react'
import type { BodyEntry, Exercise, Folder, Routine, Settings, Workout } from '../types'
import { LIBRARY } from '../data/exercises'
import { ABS_ID, PROGRAM_FOLDER, PROGRAM_LOOP, PROGRAM_ROUTINES } from '../data/program'
import { startOfWeek } from './calc'

export interface RestTimer { end: number; total: number; label: string }
export interface State {
  ready: boolean
  custom: Exercise[]
  routines: Routine[]
  folders: Folder[]
  workouts: Workout[]
  body: BodyEntry[]
  settings: Settings
  active: Workout | null
  rest: RestTimer | null
}

export const defaultSettings = (): Settings => ({
  weeklyGoal: 4, programPos: 0, programStart: startOfWeek(Date.now()), failureWarning: true,
  vibrate: true, sound: true, bar: 20, defaultRest: 90,
})

let state: State = {
  ready: false, custom: [], routines: [], folders: [], workouts: [], body: [],
  settings: defaultSettings(), active: null, rest: null,
}
const listeners = new Set<() => void>()
export const getState = () => state
export function setState(patch: Partial<State>) {
  state = { ...state, ...patch }
  if (patch.custom) rebuildEx()
  listeners.forEach((l) => l())
}
export const useStore = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, getState)

// ---------- exercise lookup ----------
let exMap = new Map<string, Exercise>(LIBRARY.map((e) => [e.id, e]))
function rebuildEx() { exMap = new Map([...LIBRARY, ...state.custom].map((e) => [e.id, e])) }
export const getExercise = (id: string) => exMap.get(id)
export const allExercises = () => [...LIBRARY, ...state.custom]

// ---------- IndexedDB ----------
const STORES = ['workouts', 'routines', 'folders', 'exercises', 'body', 'kv'] as const
type StoreName = (typeof STORES)[number]
let db: IDBPDatabase | null = null
const put = (s: StoreName, v: unknown) => db?.put(s, v).catch(console.error)
const del = (s: StoreName, id: string) => db?.delete(s, id).catch(console.error)

let activeTimer: ReturnType<typeof setTimeout> | undefined
function persistActive() {
  clearTimeout(activeTimer)
  activeTimer = setTimeout(() => {
    if (state.active) put('kv', { id: 'active', workout: state.active })
    else del('kv', 'active')
  }, 250)
}
function flushActive() {
  clearTimeout(activeTimer)
  if (state.active) put('kv', { id: 'active', workout: state.active })
}
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushActive)
  document.addEventListener('visibilitychange', () => document.hidden && flushActive())
}

export async function init() {
  db = await openDB('ironloop', 1, {
    upgrade(d) { for (const s of STORES) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' }) },
  })
  const [workouts, routines, folders, custom, body, settings, active, seeded] = await Promise.all([
    db.getAll('workouts'), db.getAll('routines'), db.getAll('folders'), db.getAll('exercises'),
    db.getAll('body'), db.get('kv', 'settings'), db.get('kv', 'active'), db.get('kv', 'seeded'),
  ])
  setState({
    workouts, routines, folders, custom, body,
    settings: { ...defaultSettings(), ...(settings ?? {}) },
    active: active?.workout ?? null, ready: true,
  })
  if (!seeded) {
    await restoreProgram()
    await put('kv', { id: 'seeded', v: 1 })
    await put('kv', { id: 'settings', ...state.settings })
  }
  // ask the browser not to evict our data
  navigator.storage?.persist?.().catch(() => {})
}

// ---------- mutations ----------
export async function restoreProgram() {
  const folders = state.folders.some((f) => f.id === PROGRAM_FOLDER.id) ? state.folders : [...state.folders, PROGRAM_FOLDER]
  const have = new Set(state.routines.map((r) => r.id))
  const add = PROGRAM_ROUTINES.filter((r) => !have.has(r.id))
  setState({ folders, routines: [...state.routines, ...add] })
  await put('folders', PROGRAM_FOLDER)
  for (const r of add) await put('routines', r)
}

export function updateSettings(patch: Partial<Settings>) {
  const settings = { ...state.settings, ...patch }
  setState({ settings })
  put('kv', { id: 'settings', ...settings })
}

export function saveRoutine(r: Routine) {
  const exists = state.routines.some((x) => x.id === r.id)
  setState({ routines: exists ? state.routines.map((x) => (x.id === r.id ? r : x)) : [...state.routines, r] })
  put('routines', r)
}
export function deleteRoutine(id: string) {
  setState({ routines: state.routines.filter((r) => r.id !== id) })
  del('routines', id)
}
export function saveFolder(f: Folder) {
  const exists = state.folders.some((x) => x.id === f.id)
  setState({ folders: exists ? state.folders.map((x) => (x.id === f.id ? f : x)) : [...state.folders, f] })
  put('folders', f)
}
export function deleteFolder(id: string) {
  const moved = state.routines.filter((r) => r.folderId === id).map((r) => ({ ...r, folderId: undefined }))
  setState({ folders: state.folders.filter((f) => f.id !== id), routines: state.routines.map((r) => moved.find((m) => m.id === r.id) ?? r) })
  del('folders', id)
  moved.forEach((r) => put('routines', r))
}
export function saveCustom(e: Exercise) {
  const exists = state.custom.some((x) => x.id === e.id)
  setState({ custom: exists ? state.custom.map((x) => (x.id === e.id ? e : x)) : [...state.custom, e] })
  put('exercises', e)
}
export function deleteCustom(id: string) {
  setState({ custom: state.custom.filter((e) => e.id !== id) })
  del('exercises', id)
}
export function saveWorkout(w: Workout) {
  const exists = state.workouts.some((x) => x.id === w.id)
  setState({ workouts: exists ? state.workouts.map((x) => (x.id === w.id ? w : x)) : [...state.workouts, w] })
  put('workouts', w)
}
export function deleteWorkout(id: string) {
  setState({ workouts: state.workouts.filter((w) => w.id !== id) })
  del('workouts', id)
}
export function addBody(b: BodyEntry) { setState({ body: [...state.body, b] }); put('body', b) }
export function deleteBody(id: string) { setState({ body: state.body.filter((b) => b.id !== id) }); del('body', id) }

// ---------- active workout ----------
export function startWorkout(w: Workout) { setState({ active: w, rest: null }); persistActive() }
export function updateActive(fn: (w: Workout) => Workout) {
  if (!state.active) return
  setState({ active: fn(state.active) })
  persistActive()
}
export function discardWorkout() { setState({ active: null, rest: null }); persistActive() }
export function finishWorkout(): Workout | null {
  const a = state.active
  if (!a) return null
  const exercises = a.exercises
    .map((e) => ({ ...e, sets: e.sets.filter((s) => s.done), progress: undefined }))
    .filter((e) => e.sets.length > 0)
  const w: Workout = { ...a, exercises, end: Math.max(Date.now(), a.start + 1000) }
  saveWorkout(w)
  const idx = a.routineId ? PROGRAM_LOOP.indexOf(a.routineId) : -1
  if (idx >= 0) updateSettings({ programPos: (idx + 1) % PROGRAM_LOOP.length })
  setState({ active: null, rest: null })
  persistActive()
  return w
}

// ---------- rest timer ----------
export function startRest(seconds: number, label: string) {
  setState({ rest: { end: Date.now() + seconds * 1000, total: seconds, label } })
}
export function adjustRest(delta: number) {
  const r = state.rest
  if (!r) return
  setState({ rest: { ...r, end: r.end + delta * 1000, total: Math.max(5, r.total + delta) } })
}
export const stopRest = () => setState({ rest: null })

// ---------- bulk ----------
export async function importBackup(data: {
  custom?: Exercise[]; routines?: Routine[]; folders?: Folder[]; workouts?: Workout[]; body?: BodyEntry[]; settings?: Settings
}) {
  const mergeBy = <T extends { id: string }>(cur: T[], inc: T[] = []) => {
    const m = new Map(cur.map((x) => [x.id, x]))
    inc.forEach((x) => m.set(x.id, x))
    return [...m.values()]
  }
  const next = {
    custom: mergeBy(state.custom, data.custom), routines: mergeBy(state.routines, data.routines),
    folders: mergeBy(state.folders, data.folders), workouts: mergeBy(state.workouts, data.workouts),
    body: mergeBy(state.body, data.body),
  }
  setState(next)
  for (const [k, s] of [['custom', 'exercises'], ['routines', 'routines'], ['folders', 'folders'], ['workouts', 'workouts'], ['body', 'body']] as const)
    for (const v of (data as Record<string, { id: string }[] | undefined>)[k] ?? []) await put(s, v)
  if (data.settings) updateSettings(data.settings)
}
export async function addImported(workouts: Workout[], custom: Exercise[]) {
  setState({ custom: [...state.custom, ...custom], workouts: [...state.workouts, ...workouts] })
  for (const c of custom) await put('exercises', c)
  for (const w of workouts) await put('workouts', w)
}
export async function wipeAll() {
  if (!db) return
  for (const s of STORES) await db.clear(s)
  setState({ workouts: [], routines: [], folders: [], custom: [], body: [], active: null, rest: null, settings: defaultSettings() })
  await put('kv', { id: 'seeded', v: 1 })
  await restoreProgram()
}
export { ABS_ID }

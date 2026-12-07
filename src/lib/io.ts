import type { BodyEntry, Exercise, ExType, Muscle, SetLog, SetType, WExercise, Workout } from '../types'
import { LIBRARY, findByName } from '../data/exercises'
import { getState } from './store'
import { isWork, num, workoutVolume, workoutSets, fmtDate, fmtLong, bestsOf, historyIndex, e1rm, dayKey, startOfWeek, muscleSets, addDays } from './calc'
import { muscleLabel, MUSCLES } from '../types'
import { getExercise } from './store'

// ---------- CSV ----------
export function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], cur = '', q = false
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1)
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++ } else q = false } else cur += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(cur); cur = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cur); cur = ''
      if (row.some((x) => x !== '')) rows.push(row)
      row = []
    } else cur += c
  }
  row.push(cur)
  if (row.some((x) => x !== '')) rows.push(row)
  return rows
}
const esc = (v: string | number | undefined) => {
  const s = v == null ? '' : String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
export const toCSV = (rows: (string | number | undefined)[][]) => rows.map((r) => r.map(esc).join(',')).join('\n')

// ---------- Hevy dates ----------
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
export function parseHevyDate(s: string): number {
  const m = s.trim().match(/^(\d{1,2}) (\w{3})\w*,? (\d{4}),? (\d{1,2}):(\d{2})/)
  if (m) {
    const mo = MON.indexOf(m[2].toLowerCase())
    if (mo >= 0) return new Date(+m[3], mo, +m[1], +m[4], +m[5]).getTime()
  }
  const t = Date.parse(s)
  return Number.isNaN(t) ? NaN : t
}
const pad = (n: number) => String(n).padStart(2, '0')
const hevyDate = (ts: number) => {
  const d = new Date(ts)
  return `${d.getDate()} ${MON[d.getMonth()][0].toUpperCase()}${MON[d.getMonth()].slice(1)} ${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// ---------- Hevy import ----------
const ALIASES: Record<string, string> = {
  'pull up': 'pullup', 'pull up weighted': 'w-pullup', 'weighted pull up': 'w-pullup', 'chin up': 'chinup',
  'triceps pushdown': 'pushdown', 'triceps pushdown cable': 'pushdown', 'triceps rope pushdown': 'pushdown',
  'romanian deadlift barbell': 'rdl', 'romanian deadlift dumbbell': 'rdl', 'hammer curl dumbbell': 'hammer',
  'incline bench press dumbbell': 'inc-db-press', 'shoulder press dumbbell': 'db-shoulder-press',
  'seated shoulder press dumbbell': 'db-shoulder-press', 'dumbbell row': 'db-row', 'hip thrust barbell': 'hip-thrust',
  'triceps dip': 'dip', 'weighted dip': 'w-dip', 'dip weighted': 'w-dip', 'push up': 'pushup',
  'standing calf raise': 'calf-raise', 'standing calf raise machine': 'calf-raise', 'calf raise': 'calf-raise',
  'lateral raise dumbbell': 'lateral', 'bulgarian split squat dumbbell': 'bulgarian', 'lunge dumbbell': 'lunge',
  'walking lunge dumbbell': 'lunge', 'incline curl dumbbell': 'inc-curl', 'hanging leg raise': 'hanging-leg',
  'knee raise parallel bars': 'hanging-knee', 'plank': 'plank', 'sprint': 'sprints', 'running': 'run', 'cycling': 'bike',
  'chest supported row': 'cs-row', 'chest supported row machine': 'cs-row', 'chest supported incline row dumbbell': 'cs-row',
  'face pull': 'face-pull', 'lat pulldown cable': 'lat-pulldown', 'jump rope': 'jump-rope', 'box jump': 'box-jump',
}
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const GUESS: [RegExp, Muscle[], Muscle[]][] = [
  [/bench|chest|fly|push.?up|pec/, ['chest'], ['triceps', 'shoulders']],
  [/row|pull.?up|pulldown|lat |chin/, ['lats', 'upperBack'], ['biceps']],
  [/shoulder|overhead|lateral|raise|press/, ['shoulders'], ['triceps']],
  [/curl/, ['biceps'], ['forearms']],
  [/tricep|pushdown|extension|dip/, ['triceps'], []],
  [/squat|leg press|lunge|extension|step/, ['quads', 'glutes'], ['hamstrings']],
  [/deadlift|hamstring|leg curl/, ['hamstrings', 'glutes'], ['lowerBack']],
  [/hip thrust|glute|bridge/, ['glutes'], ['hamstrings']],
  [/calf/, ['calves'], []],
  [/crunch|plank|ab |sit.?up|leg raise|woodchop|core/, ['abs'], []],
  [/shrug|trap/, ['traps'], []],
]

export interface ImportResult { workouts: Workout[]; custom: Exercise[]; skipped: number; sets: number; error?: string }

export function importHevy(text: string, existing: { workouts: Workout[]; custom: Exercise[] }): ImportResult {
  const rows = parseCSV(text)
  if (rows.length < 2) return { workouts: [], custom: [], skipped: 0, sets: 0, error: 'That file looks empty.' }
  const head = rows[0].map((h) => h.trim().toLowerCase())
  const col = (n: string) => head.indexOf(n)
  const iTitle = col('title'), iStart = col('start_time'), iEnd = col('end_time'), iDesc = col('description')
  const iEx = col('exercise_title'), iSS = col('superset_id'), iNote = col('exercise_notes'), iType = col('set_type')
  const iKg = col('weight_kg'), iLb = col('weight_lbs'), iReps = col('reps'), iKm = col('distance_km'), iMi = col('distance_miles')
  const iDur = col('duration_seconds'), iRpe = col('rpe')
  if (iStart < 0 || iEx < 0) return { workouts: [], custom: [], skipped: 0, sets: 0, error: 'Missing columns - is this the Hevy "Export Workouts" CSV?' }

  const num2 = (r: string[], i: number) => {
    if (i < 0) return undefined
    const v = parseFloat((r[i] ?? '').replace(',', '.'))
    return Number.isFinite(v) ? v : undefined
  }
  const customMap = new Map<string, Exercise>(existing.custom.map((c) => [slug(c.name), c]))
  const newCustom = new Map<string, Exercise>()
  const resolve = (name: string, rows: string[][]): Exercise => {
    const key = slug(name)
    const alias = ALIASES[key] && LIBRARY.find((e) => e.id === ALIASES[key])
    const hit = alias || findByName(name) || customMap.get(key) || newCustom.get(key)
    if (hit) return hit
    const hasDist = rows.some((r) => (num2(r, iKm) ?? num2(r, iMi) ?? 0) > 0)
    const hasWeight = rows.some((r) => (num2(r, iKg) ?? num2(r, iLb) ?? 0) > 0)
    const hasReps = rows.some((r) => (num2(r, iReps) ?? 0) > 0)
    const hasDur = rows.some((r) => (num2(r, iDur) ?? 0) > 0)
    const type: ExType = hasDist ? 'distance' : hasDur && !hasReps ? 'duration' : hasWeight ? (/weighted|assisted/.test(key) ? 'weightedBodyweight' : 'weightReps') : 'bodyweightReps'
    const g = GUESS.find(([re]) => re.test(key + ' '))
    const e: Exercise = {
      id: 'hevy-' + key.replace(/ /g, '-'), name, type, primary: g?.[1] ?? [], secondary: g?.[2] ?? [],
      equipment: 'Imported from Hevy', cues: 'Imported exercise - add your own cues by editing it.', custom: true,
      unit: type === 'distance' ? 'km' : undefined,
    }
    newCustom.set(key, e)
    return e
  }

  // group rows by workout (title + start_time), preserving order
  const groups = new Map<string, string[][]>()
  for (const r of rows.slice(1)) {
    const k = `${r[iTitle] ?? ''}|${r[iStart]}`
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k)!.push(r)
  }
  const have = new Set(existing.workouts.map((w) => w.id))
  const out: Workout[] = []
  let skipped = 0, sets = 0
  for (const [, rs] of groups) {
    const start = parseHevyDate(rs[0][iStart])
    if (Number.isNaN(start)) { skipped++; continue }
    const id = 'hevy-' + start + '-' + slug(rs[0][iTitle] ?? '').replace(/ /g, '')
    if (have.has(id)) { skipped++; continue }
    let end = iEnd >= 0 ? parseHevyDate(rs[0][iEnd]) : NaN
    if (Number.isNaN(end) || end < start) end = start + 3600000
    // contiguous blocks of the same exercise
    const blocks: { name: string; rows: string[][] }[] = []
    for (const r of rs) {
      const last = blocks[blocks.length - 1]
      if (last && last.name === r[iEx]) last.rows.push(r)
      else blocks.push({ name: r[iEx], rows: [r] })
    }
    const exercises: WExercise[] = blocks.map((b) => {
      const ex = resolve(b.name, b.rows)
      const setsOut: SetLog[] = b.rows.map((r) => {
        const t = (r[iType] ?? 'normal').toLowerCase()
        const type: SetType = t.startsWith('warm') ? 'warmup' : t.startsWith('drop') ? 'drop' : t.startsWith('fail') ? 'failure' : 'normal'
        const kg = iKg >= 0 ? num2(r, iKg) : (num2(r, iLb) ?? 0) * 0.45359237
        const km = iKm >= 0 ? num2(r, iKm) : (num2(r, iMi) ?? 0) * 1.609344
        return {
          id: Math.random().toString(36).slice(2, 10), type, done: true,
          weight: kg || undefined, reps: num2(r, iReps) || undefined,
          distance: km ? Math.round(km * 1000) : undefined, duration: num2(r, iDur) || undefined, rpe: num2(r, iRpe),
        }
      })
      sets += setsOut.length
      return {
        id: Math.random().toString(36).slice(2, 10), exerciseId: ex.id, sets: setsOut,
        note: (b.rows[0][iNote] ?? '').trim(), rest: ex.rest ?? 90, supersetId: iSS >= 0 && b.rows[0][iSS] ? 'ss' + b.rows[0][iSS] : undefined,
      }
    })
    out.push({ id, name: rs[0][iTitle] || 'Workout', start, end, note: (rs[0][iDesc] ?? '').trim(), exercises, source: 'hevy' })
  }
  return { workouts: out, custom: [...newCustom.values()], skipped, sets }
}

// ---------- export ----------
export const CSV_HEAD = ['title', 'start_time', 'end_time', 'description', 'exercise_title', 'superset_id', 'exercise_notes', 'set_index', 'set_type', 'weight_kg', 'reps', 'distance_km', 'duration_seconds', 'rpe']
export function workoutsCSV(workouts: Workout[]) {
  const rows: (string | number | undefined)[][] = [CSV_HEAD]
  for (const w of [...workouts].filter((x) => x.end).sort((a, b) => a.start - b.start))
    for (const we of w.exercises) {
      const name = getExercise(we.exerciseId)?.name ?? we.exerciseId
      we.sets.forEach((s, i) => rows.push([
        w.name, hevyDate(w.start), hevyDate(w.end!), w.note, name, we.supersetId?.replace(/^ss/, ''), we.note, i,
        s.type === 'drop' ? 'dropset' : s.type, s.weight, s.reps, s.distance != null ? s.distance / 1000 : undefined, s.duration, s.rpe,
      ]))
    }
  return toCSV(rows)
}
export function backupJSON() {
  const s = getState()
  return JSON.stringify({
    app: 'ironloop', version: 1, exportedAt: new Date().toISOString(),
    custom: s.custom, routines: s.routines, folders: s.folders, workouts: s.workouts, body: s.body, settings: s.settings,
  }, null, 1)
}
export function bodyCSV(body: BodyEntry[]) {
  return toCSV([['date', 'kind', 'value'], ...body.sort((a, b) => a.date - b.date).map((b) => [dayKey(b.date), b.kind, b.value])])
}
export function download(name: string, content: string | Blob, mime = 'text/plain') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}

// ---------- "Copy for AI coach" ----------
export function coachSummary(now = Date.now()): string {
  const st = getState()
  const from = addDays(now, -7)
  const ws = st.workouts.filter((w) => w.end && w.start >= from && w.start <= now).sort((a, b) => a.start - b.start)
  const idx = historyIndex(st.workouts)
  const L: string[] = []
  L.push('Hi coach! Here is my training from the last 7 days. I am 14 years old and I follow a 4-day upper/lower split ("UL Infinity": Upper A, Lower A, Upper B, Lower B, repeating).')
  L.push('Please give me friendly feedback: what went well, where I can progress, any form or recovery tips, and what to focus on next week. Keep it safe for a teenager (no max-out attempts, stop 1-2 reps before failure).')
  L.push('')
  L.push(`SUMMARY: ${ws.length} workouts, ${ws.reduce((a, w) => a + workoutSets(w), 0)} working sets, ${Math.round(ws.reduce((a, w) => a + workoutVolume(w), 0))} kg total volume, ${fmtLong(ws.reduce((a, w) => a + ((w.end ?? w.start) - w.start) / 1000, 0))} training time.`)
  const bw = [...st.body].filter((b) => b.kind === 'weight').sort((a, b) => b.date - a.date)
  if (bw[0]) L.push(`Latest body weight: ${num(bw[0].value, 1)} kg (${dayKey(bw[0].date)}).`)
  L.push('')
  for (const w of ws) {
    L.push(`## ${fmtDate(w.start)} - ${w.name}${w.deload ? ' (deload week)' : ''} (${fmtLong(((w.end ?? w.start) - w.start) / 1000)})`)
    for (const we of w.exercises) {
      const ex = getExercise(we.exerciseId)
      if (!ex) continue
      const parts = we.sets.map((s) => {
        const tag = s.type === 'warmup' ? 'W ' : s.type === 'failure' ? 'F ' : s.type === 'drop' ? 'D ' : ''
        const core =
          ex.type === 'duration' ? `${s.duration ?? 0}s`
          : ex.type === 'distance' ? `${s.distance ?? 0}m${s.duration ? ' in ' + s.duration + 's' : ''}`
          : ex.type === 'bodyweightReps' ? `${s.reps ?? 0}`
          : `${num(s.weight ?? 0)}kg x ${s.reps ?? 0}`
        return `${tag}${core}${s.rpe ? ' @RPE' + s.rpe : ''}`
      })
      const prior = (idx.get(we.exerciseId) ?? []).filter((e) => e.workout.start < w.start)
      let trend = ''
      if (prior.length && (ex.type === 'weightReps' || ex.type === 'weightedBodyweight')) {
        const before = bestsOf(prior, ex).e1rm
        const best = Math.max(0, ...we.sets.filter(isWork).map((s) => e1rm(s.weight ?? 0, s.reps ?? 0)))
        if (before > 0 && best > 0) trend = ` [est. 1RM ${num(best, 1)} vs previous best ${num(before, 1)}]`
      }
      L.push(`- ${ex.name}: ${parts.join(', ')}${trend}${we.note ? ` (note: ${we.note})` : ''}`)
    }
    if (w.note) L.push(`  Workout note: ${w.note}`)
    L.push('')
  }
  if (!ws.length) L.push('(No workouts logged in the last 7 days.)', '')
  const ms = muscleSets(st.workouts, getExercise, from, now + 1)
  const mtxt = MUSCLES.map((m) => [m.id, ms[m.id]] as const).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])
    .map(([m, n]) => `${muscleLabel(m)} ${num(n, 1)}`).join(', ')
  L.push(`Weekly sets per muscle (secondary muscles count half): ${mtxt || 'none'}.`)
  const weekCount = new Set(st.workouts.filter((w) => w.end && startOfWeek(w.start) === startOfWeek(now)).map((w) => w.id)).size
  L.push(`Workouts so far this calendar week: ${weekCount} (goal ${st.settings.weeklyGoal}).`)
  L.push('')
  L.push('My questions: Am I progressing well? Is anything off with volume, balance or recovery? What should I change next week?')
  return L.join('\n')
}


import { describe, expect, it } from 'vitest'
import { e1rm, platesPerSide, warmupSets, suggestProgress, weekNumber, isDeloadWeek, startOfWeek, historyIndex, bestsOf, beaten } from '../lib/calc'
import { parseCSV, parseHevyDate, importHevy, workoutsCSV } from '../lib/io'
import { LIBRARY, EX } from './helpers'
import type { Workout } from '../types'

describe('maths', () => {
  it('epley 1RM', () => {
    expect(e1rm(100, 1)).toBe(100)
    expect(e1rm(100, 5)).toBeCloseTo(116.67, 1)
  })
  it('plates for 100kg with 20kg bar', () => {
    const r = platesPerSide(100)
    expect(r.perSide).toEqual([25, 15])
    expect(r.left).toBe(0)
  })
  it('plates 62.5', () => expect(platesPerSide(62.5).perSide).toEqual([20, 1.25]))
  it('warm-up ramps below working weight', () => {
    const w = warmupSets(100)
    expect(w[0]).toEqual({ weight: 20, reps: 10 })
    expect(w.every((s) => s.weight < 100)).toBe(true)
    expect(warmupSets(22)).toEqual([])
  })
  it('deload every 4th week', () => {
    const start = startOfWeek(new Date(2026, 0, 5).getTime())
    const wk = (n: number) => new Date(2026, 0, 5 + 7 * (n - 1), 12).getTime()
    expect(weekNumber(start, wk(1))).toBe(1)
    expect([1, 2, 3, 4, 5, 8].map((n) => isDeloadWeek(start, wk(n)))).toEqual([false, false, false, true, false, true])
  })
})

const mk = (id: string, start: number, sets: [number, number][]): Workout => ({
  id, name: 'T', start, end: start + 3600000, note: '',
  exercises: [{ id: 'e' + id, exerciseId: 'bench', note: '', rest: 90, sets: sets.map(([weight, reps], i) => ({ id: id + i, type: 'normal', weight, reps, done: true })) }],
})

describe('progression + PRs', () => {
  it('suggests +weight when all sets hit top of range', () => {
    const idx = historyIndex([mk('a', 1000, [[60, 8], [60, 8]])])
    const p = suggestProgress(EX('bench'), idx.get('bench')![0], 8)
    expect(p?.to).toBe(62.5)
  })
  it('no suggestion if one set is short', () => {
    const idx = historyIndex([mk('a', 1000, [[60, 8], [60, 6]])])
    expect(suggestProgress(EX('bench'), idx.get('bench')![0], 8)).toBeUndefined()
  })
  it('detects a PR vs history', () => {
    const idx = historyIndex([mk('a', 1000, [[60, 8]])])
    const b = bestsOf(idx.get('bench')!, EX('bench'))
    expect(beaten(b, EX('bench'), { id: 'x', type: 'normal', weight: 65, reps: 5, done: true })).toContain('weight')
    expect(beaten(b, EX('bench'), { id: 'x', type: 'normal', weight: 50, reps: 5, done: true })).toEqual([])
  })
})

const HEVY = `"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"
"Upper A","28 Aug 2024, 18:30","28 Aug 2024, 19:35","felt good","Bench Press (Barbell)","","Pause reps",0,"warmup",40,10,,,
"Upper A","28 Aug 2024, 18:30","28 Aug 2024, 19:35","felt good","Bench Press (Barbell)","","Pause reps",1,"normal",60,8,,,8
"Upper A","28 Aug 2024, 18:30","28 Aug 2024, 19:35","felt good","Weird Cable Thing","","",0,"dropset",20,12,,,
"Run","30 Aug 2024, 07:00","30 Aug 2024, 07:30","","Running","","",0,"normal",,,5.2,1500,
`
describe('hevy import', () => {
  it('parses quoted csv', () => expect(parseCSV('a,"b,c"\n1,2')).toEqual([['a', 'b,c'], ['1', '2']]))
  it('parses hevy dates', () => {
    const d = new Date(parseHevyDate('28 Aug 2024, 18:30'))
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()]).toEqual([2024, 7, 28, 18, 30])
  })
  it('maps workouts, sets, set types and unknown exercises', () => {
    const r = importHevy(HEVY, { workouts: [], custom: [] })
    expect(r.error).toBeUndefined()
    expect(r.workouts).toHaveLength(2)
    const w = r.workouts[0]
    expect(w.exercises[0].exerciseId).toBe('bench')
    expect(w.exercises[0].sets.map((s) => s.type)).toEqual(['warmup', 'normal'])
    expect(w.exercises[0].sets[1].rpe).toBe(8)
    expect(w.exercises[0].note).toBe('Pause reps')
    expect(w.exercises[1].sets[0].type).toBe('drop')
    expect(r.custom.map((c) => c.name)).toEqual(['Weird Cable Thing'])
    const run = r.workouts[1].exercises[0]
    expect(run.exerciseId).toBe('run')
    expect(run.sets[0].distance).toBe(5200)
    expect(run.sets[0].duration).toBe(1500)
  })
  it('does not import twice', () => {
    const a = importHevy(HEVY, { workouts: [], custom: [] })
    const b = importHevy(HEVY, { workouts: a.workouts, custom: a.custom })
    expect(b.workouts).toHaveLength(0)
    expect(b.skipped).toBe(2)
  })
  it('export csv round-trips through import', () => {
    const a = importHevy(HEVY, { workouts: [], custom: [] })
    const csv = workoutsCSV(a.workouts)
    const b = importHevy(csv, { workouts: [], custom: a.custom })
    expect(b.workouts).toHaveLength(2)
    expect(b.workouts[0].exercises[0].sets[1].weight).toBe(60)
  })
})
void LIBRARY

import { setState } from '../lib/store'
import { coachSummary, backupJSON } from '../lib/io'
describe('coach summary + backup', () => {
  it('summarises the last 7 days as plain text', () => {
    const now = new Date(2024, 7, 30, 12).getTime()
    const r = importHevy(HEVY, { workouts: [], custom: [] })
    setState({ workouts: r.workouts, custom: r.custom })
    const t = coachSummary(now)
    expect(t).toContain('14 years old')
    expect(t).toContain('Upper A')
    expect(t).toContain('Bench Press (Barbell): W 40kg x 10, 60kg x 8 @RPE8')
    expect(t).toContain('Weekly sets per muscle')
    expect(t).not.toContain('undefined')
    console.log(t)
  })
  it('json backup parses', () => {
    const j = JSON.parse(backupJSON())
    expect(j.app).toBe('ironloop')
    expect(j.workouts.length).toBe(2)
  })
})

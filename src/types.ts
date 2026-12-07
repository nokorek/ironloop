export type Muscle =
  | 'chest' | 'shoulders' | 'biceps' | 'triceps' | 'forearms' | 'abs'
  | 'quads' | 'hamstrings' | 'glutes' | 'calves' | 'lats' | 'upperBack' | 'traps' | 'lowerBack'

export const MUSCLES: { id: Muscle; label: string }[] = [
  { id: 'chest', label: 'Chest' }, { id: 'shoulders', label: 'Shoulders' },
  { id: 'biceps', label: 'Biceps' }, { id: 'triceps', label: 'Triceps' },
  { id: 'forearms', label: 'Forearms' }, { id: 'abs', label: 'Abs' },
  { id: 'quads', label: 'Quads' }, { id: 'hamstrings', label: 'Hamstrings' },
  { id: 'glutes', label: 'Glutes' }, { id: 'calves', label: 'Calves' },
  { id: 'lats', label: 'Lats' }, { id: 'upperBack', label: 'Upper back' },
  { id: 'traps', label: 'Traps' }, { id: 'lowerBack', label: 'Lower back' },
]
export const muscleLabel = (m: Muscle) => MUSCLES.find((x) => x.id === m)?.label ?? m

/** weightReps: kg + reps · bodyweightReps: reps · weightedBodyweight: +kg + reps ·
 *  duration: seconds · distance: metres (+ optional seconds) */
export type ExType = 'weightReps' | 'bodyweightReps' | 'weightedBodyweight' | 'duration' | 'distance'

export interface Exercise {
  id: string
  name: string
  type: ExType
  primary: Muscle[]
  secondary: Muscle[]
  equipment: string
  cues: string
  custom?: boolean
  inc?: number // weight jump when progressing (kg)
  rest?: number // default rest seconds
  unit?: 'm' | 'km' // how distance is typed in
}

export type SetType = 'normal' | 'warmup' | 'drop' | 'failure'

export interface SetLog {
  id: string
  type: SetType
  weight?: number // kg (added kg for weightedBodyweight)
  reps?: number
  duration?: number // seconds
  distance?: number // metres
  rpe?: number
  done: boolean
  pr?: string[] // PR kinds this set beat when it was logged
}

export interface Progress { from: number; to: number; text: string }

export interface WExercise {
  id: string
  exerciseId: string
  sets: SetLog[]
  note: string
  rest: number
  supersetId?: string
  repMin?: number
  repMax?: number
  progress?: Progress
}

export interface Workout {
  id: string
  name: string
  start: number
  end?: number
  note: string
  exercises: WExercise[]
  routineId?: string
  deload?: boolean
  source?: 'hevy'
}

export interface RoutineEx {
  id: string
  exerciseId: string
  sets: number
  repMin: number
  repMax: number
  rest: number
  note?: string
  supersetId?: string
}
export interface Routine { id: string; name: string; folderId?: string; exercises: RoutineEx[]; notes?: string }
export interface Folder { id: string; name: string }

export interface BodyEntry { id: string; date: number; kind: string; value: number }

export interface Settings {
  weeklyGoal: number
  programPos: number // index into UL Infinity loop of the NEXT day
  programStart: number // ms; week 1 begins here (for 4-week deload cycle)
  failureWarning: boolean
  vibrate: boolean
  sound: boolean
  bar: number
  defaultRest: number
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

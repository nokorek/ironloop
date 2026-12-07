import type { Folder, Routine, RoutineEx } from '../types'

export const PROGRAM_FOLDER: Folder = { id: 'f-ul', name: 'UL Infinity' }
/** Loop order: Upper A -> Lower A -> Upper B -> Lower B -> repeat forever */
export const PROGRAM_LOOP = ['r-ul-ua', 'r-ul-la', 'r-ul-ub', 'r-ul-lb']
export const ABS_ID = 'r-abs'

const x = (exerciseId: string, sets: number, repMin: number, repMax: number, rest: number, note?: string): RoutineEx => ({
  id: `${exerciseId}-${sets}-${repMin}`, exerciseId, sets, repMin, repMax, rest, note,
})

export const PROGRAM_ROUTINES: Routine[] = [
  {
    id: 'r-ul-ua', name: 'Upper A', folderId: PROGRAM_FOLDER.id,
    exercises: [
      x('bench', 2, 6, 8, 150), x('inc-db-press', 2, 8, 10, 120), x('pullup', 3, 6, 8, 150),
      x('cs-row', 2, 12, 15, 90), x('pushdown', 2, 10, 12, 75), x('hammer', 2, 10, 12, 75),
    ],
  },
  {
    id: 'r-ul-la', name: 'Lower A', folderId: PROGRAM_FOLDER.id,
    exercises: [
      x('sprints', 5, 20, 30, 120, 'metres per sprint, walk back to recover'), x('squat', 3, 8, 8, 180),
      x('rdl', 2, 10, 10, 120), x('sissy', 2, 12, 12, 90), x('calf-raise', 2, 15, 15, 60),
    ],
  },
  {
    id: 'r-ul-ub', name: 'Upper B', folderId: PROGRAM_FOLDER.id,
    exercises: [
      x('db-shoulder-press', 3, 8, 10, 120), x('pullup', 2, 6, 8, 150), x('meadows', 3, 12, 15, 90),
      x('lateral', 2, 12, 15, 60), x('inc-curl', 2, 10, 10, 75), x('w-dip', 3, 6, 8, 120),
    ],
  },
  {
    id: 'r-ul-lb', name: 'Lower B', folderId: PROGRAM_FOLDER.id,
    exercises: [
      x('box-jump', 3, 5, 5, 90), x('bulgarian', 3, 8, 10, 120, 'reps per leg'), x('hip-thrust', 3, 10, 12, 120),
      x('lunge', 2, 10, 10, 90, 'reps per leg'), x('calf-raise', 2, 15, 15, 60),
    ],
  },
  {
    id: ABS_ID, name: 'Abs (add to 2 sessions a week)', folderId: PROGRAM_FOLDER.id,
    exercises: [
      x('hanging-knee', 3, 10, 15, 60), x('w-crunch', 3, 10, 15, 60),
      x('plank', 3, 30, 30, 45, 'seconds'), x('woodchop', 2, 10, 12, 60, 'reps per side'),
    ],
  },
]

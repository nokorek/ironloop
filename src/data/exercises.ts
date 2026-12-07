import type { Exercise, ExType, Muscle } from '../types'

const E = (
  id: string, name: string, type: ExType, primary: Muscle[], secondary: Muscle[],
  equipment: string, cues: string, extra: Partial<Exercise> = {},
): Exercise => ({ id, name, type, primary, secondary, equipment, cues, ...extra })

const W: ExType = 'weightReps', B: ExType = 'bodyweightReps', WB: ExType = 'weightedBodyweight'

export const LIBRARY: Exercise[] = [
  // ---- chest
  E('bench', 'Bench Press (Barbell)', W, ['chest'], ['triceps', 'shoulders'], 'Barbell', 'Shoulder blades pinched back and down. Feet planted. Lower to mid-chest with elbows about 45° from your body, press up and slightly back.', { rest: 150 }),
  E('inc-bench', 'Incline Bench Press (Barbell)', W, ['chest'], ['shoulders', 'triceps'], 'Barbell', 'Bench at 30°. Lower to upper chest, forearms vertical, keep your back tight to the bench.', { rest: 150 }),
  E('db-bench', 'Bench Press (Dumbbell)', W, ['chest'], ['triceps', 'shoulders'], 'Dumbbell', 'Dumbbells over chest, lower until you feel a stretch, press up and slightly in. Wrists stacked over elbows.', { inc: 2 }),
  E('inc-db-press', 'Incline Dumbbell Press', W, ['chest'], ['shoulders', 'triceps'], 'Dumbbell', 'Bench at 30°. Lower slowly to a deep chest stretch, press up without banging the dumbbells together.', { inc: 2, rest: 120 }),
  E('chest-fly', 'Chest Fly (Dumbbell)', W, ['chest'], ['shoulders'], 'Dumbbell', 'Soft bend in the elbows, open wide like hugging a tree, stop when you feel a chest stretch.', { inc: 2 }),
  E('cable-fly', 'Cable Fly', W, ['chest'], ['shoulders'], 'Cable', 'Slight forward lean, small elbow bend, bring hands together in an arc and squeeze.', { inc: 2.5 }),
  E('pushup', 'Push-Up', B, ['chest'], ['triceps', 'shoulders', 'abs'], 'Bodyweight', 'Body in one straight line, elbows about 45°, chest to the floor, push the ground away.'),
  E('dip', 'Dip', B, ['chest', 'triceps'], ['shoulders'], 'Bodyweight', 'Lean slightly forward for chest, stay upright for triceps. Lower until shoulders are about elbow height.'),
  E('w-dip', 'Weighted Dip', WB, ['chest', 'triceps'], ['shoulders'], 'Bodyweight + weight', 'Lean slightly forward, control the way down to elbows at 90°, drive up without shrugging. Add weight only when reps are clean.', { inc: 2.5, rest: 120 }),
  // ---- back
  E('pullup', 'Pull-Up', B, ['lats'], ['biceps', 'upperBack', 'forearms'], 'Bodyweight', 'Start from a dead hang, pull elbows down to your ribs, chin over the bar, lower fully with control. No swinging.', { rest: 150, inc: 2.5 }),
  E('w-pullup', 'Weighted Pull-Up', WB, ['lats'], ['biceps', 'upperBack', 'forearms'], 'Bodyweight + weight', 'Same as a pull-up with a belt or dumbbell between your feet. Full hang every rep.', { inc: 2.5, rest: 150 }),
  E('chinup', 'Chin-Up', B, ['lats', 'biceps'], ['upperBack', 'forearms'], 'Bodyweight', 'Palms facing you, shoulder-width. Chest up, pull chin over the bar, lower slowly.'),
  E('lat-pulldown', 'Lat Pulldown', W, ['lats'], ['biceps', 'upperBack'], 'Cable', 'Lean back slightly, pull the bar to your upper chest by driving elbows down. Do not yank with your lower back.', { inc: 2.5 }),
  E('cs-row', 'Chest-Supported Row', W, ['upperBack', 'lats'], ['biceps', 'traps'], 'Machine / Dumbbell', 'Chest glued to the pad. Pull elbows back and squeeze shoulder blades together, pause, lower slowly.', { inc: 2.5 }),
  E('bb-row', 'Bent-Over Row (Barbell)', W, ['lats', 'upperBack'], ['biceps', 'lowerBack', 'traps'], 'Barbell', 'Hinge to about 45°, flat back, pull the bar to your belly button, do not jerk with your hips.', { rest: 150 }),
  E('db-row', 'One-Arm Dumbbell Row', W, ['lats'], ['upperBack', 'biceps'], 'Dumbbell', 'Hand and knee on a bench, flat back. Pull the dumbbell toward your hip, elbow close.', { inc: 2 }),
  E('meadows', 'Meadows Row', W, ['lats', 'upperBack'], ['biceps', 'forearms'], 'Barbell (landmine)', 'Stand side-on to a landmine, hinge, pull the bar end toward your hip with elbow high. Keep hips still.', { inc: 2.5 }),
  E('seated-row', 'Seated Cable Row', W, ['upperBack', 'lats'], ['biceps'], 'Cable', 'Tall chest, pull the handle to your stomach, squeeze shoulder blades, do not rock back and forth.', { inc: 2.5 }),
  E('face-pull', 'Face Pull', W, ['shoulders', 'upperBack'], ['traps'], 'Cable', 'Rope at face height, pull toward your eyes with hands splitting apart, elbows high.', { inc: 2.5 }),
  E('deadlift', 'Deadlift (Barbell)', W, ['hamstrings', 'glutes', 'lowerBack'], ['traps', 'forearms', 'quads', 'lats'], 'Barbell', 'Bar over mid-foot, shoulders just in front of the bar, flat back, push the floor away and stand tall. Ask for a form check before going heavy.', { rest: 180 }),
  E('shrug', 'Shrug (Dumbbell)', W, ['traps'], ['forearms'], 'Dumbbell', 'Straight up and down, no rolling. Pause at the top for a second.', { inc: 2 }),
  E('back-ext', 'Back Extension', B, ['lowerBack'], ['glutes', 'hamstrings'], 'Bodyweight', 'Hinge at the hips, stop when your body is in a straight line. Do not over-arch.'),
  // ---- shoulders
  E('ohp', 'Overhead Press (Barbell)', W, ['shoulders'], ['triceps', 'upperBack'], 'Barbell', 'Squeeze glutes and abs, press the bar straight up and move your head through once it passes your face.', { rest: 150 }),
  E('db-shoulder-press', 'Dumbbell Shoulder Press', W, ['shoulders'], ['triceps'], 'Dumbbell', 'Elbows slightly in front of you, press up until arms are straight, lower to ear height. No back arching.', { inc: 2, rest: 120 }),
  E('lateral', 'Lateral Raise (Dumbbell)', W, ['shoulders'], [], 'Dumbbell', 'Slight lean forward, lift out to the sides to shoulder height like pouring a jug, light and controlled.', { inc: 1, rest: 60 }),
  E('cable-lateral', 'Lateral Raise (Cable)', W, ['shoulders'], [], 'Cable', 'Stand side-on, lift the handle out to the side to shoulder height. Constant tension, no swinging.', { inc: 1.25, rest: 60 }),
  E('rear-delt', 'Rear Delt Fly (Dumbbell)', W, ['shoulders', 'upperBack'], ['traps'], 'Dumbbell', 'Hinge forward, lead with your elbows, open out like wings, do not shrug.', { inc: 1 }),
  // ---- arms
  E('pushdown', 'Triceps Pushdown', W, ['triceps'], [], 'Cable', 'Elbows pinned to your sides, push down until arms are straight, only your forearms move.', { inc: 2.5, rest: 75 }),
  E('oh-tri-ext', 'Overhead Triceps Extension', W, ['triceps'], [], 'Dumbbell / Cable', 'Elbows point forward and stay close to your head, lower behind you for a deep stretch, extend fully.', { inc: 2 }),
  E('skullcrusher', 'Skullcrusher (EZ Bar)', W, ['triceps'], [], 'Barbell', 'Lower the bar toward your forehead with elbows pointing up, extend without flaring the elbows.', { inc: 2.5 }),
  E('db-curl', 'Bicep Curl (Dumbbell)', W, ['biceps'], ['forearms'], 'Dumbbell', 'Elbows by your sides, curl up and squeeze, lower slowly. No swinging your torso.', { inc: 2, rest: 75 }),
  E('bb-curl', 'Bicep Curl (Barbell)', W, ['biceps'], ['forearms'], 'Barbell', 'Elbows by your sides, curl without leaning back, control the way down.', { inc: 2.5 }),
  E('hammer', 'Hammer Curl', W, ['biceps', 'forearms'], [], 'Dumbbell', 'Palms facing each other the whole time, elbows fixed by your sides, curl up slowly.', { inc: 2, rest: 75 }),
  E('inc-curl', 'Incline Dumbbell Curl', W, ['biceps'], [], 'Dumbbell', 'Bench at 60°, arms hang behind your body for a big stretch, curl without moving your elbows forward.', { inc: 2, rest: 75 }),
  E('preacher', 'Preacher Curl', W, ['biceps'], [], 'Machine / EZ bar', 'Upper arms flat on the pad, lower all the way with control, do not bounce at the bottom.', { inc: 2.5 }),
  E('wrist-curl', 'Wrist Curl', W, ['forearms'], [], 'Dumbbell', 'Forearms on thighs, let the weight roll to your fingertips, curl up using only the wrists.', { inc: 1 }),
  // ---- legs
  E('squat', 'Squat (Barbell)', W, ['quads', 'glutes'], ['hamstrings', 'lowerBack', 'abs'], 'Barbell', 'Bar on upper back, brace your core, knees track over toes, sit between your hips to at least parallel, drive up.', { rest: 180 }),
  E('front-squat', 'Front Squat', W, ['quads'], ['glutes', 'abs'], 'Barbell', 'Elbows high, bar resting on shoulders, stay upright, sit straight down.', { rest: 180 }),
  E('goblet', 'Goblet Squat', W, ['quads', 'glutes'], ['abs'], 'Dumbbell', 'Hold one dumbbell at your chest, elbows inside your knees at the bottom, chest tall.', { inc: 2 }),
  E('leg-press', 'Leg Press', W, ['quads', 'glutes'], ['hamstrings'], 'Machine', 'Feet shoulder-width, lower until knees are about 90°, keep your lower back on the seat, do not lock out hard.', { inc: 5 }),
  E('rdl', 'Romanian Deadlift', W, ['hamstrings', 'glutes'], ['lowerBack', 'forearms'], 'Barbell / Dumbbell', 'Soft knees, push your hips straight back, bar slides down your thighs, stop when you feel a hamstring stretch, flat back.', { rest: 120 }),
  E('sissy', 'Sissy Squat', B, ['quads'], ['abs'], 'Bodyweight', 'Hold something for balance, lean back and let your knees travel forward while heels rise. Go only as deep as feels good for the knees.', { rest: 90 }),
  E('bulgarian', 'Bulgarian Split Squat', W, ['quads', 'glutes'], ['hamstrings'], 'Dumbbell', 'Rear foot on a bench, front foot far enough forward, lower straight down, drive through the front heel. Reps are per leg.', { inc: 2, rest: 120 }),
  E('lunge', 'Lunge (Dumbbell)', W, ['quads', 'glutes'], ['hamstrings'], 'Dumbbell', 'Long step, back knee drops toward the floor, torso upright, push back up through the front heel. Reps are per leg.', { inc: 2, rest: 90 }),
  E('leg-ext', 'Leg Extension', W, ['quads'], [], 'Machine', 'Squeeze the quads hard at the top, lower slowly, do not swing the weight up.', { inc: 2.5 }),
  E('leg-curl', 'Lying Leg Curl', W, ['hamstrings'], ['calves'], 'Machine', 'Hips pressed into the pad, curl with control, slow lowering.', { inc: 2.5 }),
  E('hip-thrust', 'Hip Thrust', W, ['glutes'], ['hamstrings', 'quads'], 'Barbell', 'Upper back on a bench, chin tucked, drive through your heels until hips are in line with knees and shoulders, squeeze glutes.', { rest: 120 }),
  E('glute-bridge', 'Glute Bridge', B, ['glutes'], ['hamstrings'], 'Bodyweight', 'Feet close to your bum, push through heels, squeeze at the top, no lower back arch.'),
  E('calf-raise', 'Standing Calf Raise', W, ['calves'], [], 'Machine / Dumbbell', 'Go all the way down for a deep stretch, pause, rise as high as you can, pause at the top.', { inc: 2.5, rest: 60 }),
  E('seated-calf', 'Seated Calf Raise', W, ['calves'], [], 'Machine', 'Full stretch at the bottom, squeeze at the top, slow tempo.', { inc: 2.5, rest: 60 }),
  E('step-up', 'Step-Up', W, ['quads', 'glutes'], ['hamstrings'], 'Dumbbell', 'Whole foot on the box, push through the top leg, do not push off the back foot. Reps are per leg.', { inc: 2 }),
  // ---- plyo / speed
  E('sprints', 'Sprints', 'distance', ['quads', 'hamstrings', 'glutes', 'calves'], ['abs'], 'Bodyweight', 'Warm up well first (jogging + strides). Lean forward, drive your knees, relax your face and hands. Walk back to recover. Stop if anything pulls or twinges.', { unit: 'm', rest: 120 }),
  E('box-jump', 'Box Jump', B, ['quads', 'glutes'], ['calves', 'hamstrings'], 'Box', 'Swing arms, jump up and land softly with bent knees, stand fully tall, STEP down (do not jump down). Reset between reps.', { rest: 90 }),
  E('squat-jump', 'Squat Jump', B, ['quads', 'glutes'], ['calves'], 'Bodyweight', 'Quick dip, explode up, land soft with knees bent and in line with toes.', { rest: 90 }),
  E('jump-rope', 'Jump Rope', 'duration', ['calves'], ['forearms'], 'Rope', 'Small hops on the balls of your feet, wrists do the turning, stay relaxed.'),
  E('run', 'Run', 'distance', ['quads', 'hamstrings', 'calves'], ['glutes'], 'Bodyweight', 'Easy pace where you can still talk, short quick steps, relaxed shoulders.', { unit: 'km' }),
  E('bike', 'Cycling', 'distance', ['quads'], ['hamstrings', 'calves', 'glutes'], 'Bike', 'Smooth circles, saddle height so your knee has a small bend at the bottom.', { unit: 'km' }),
  // ---- abs / core
  E('hanging-knee', 'Hanging Knee Raise', B, ['abs'], ['forearms'], 'Bodyweight', 'Hang with shoulders active, curl your pelvis up as you raise knees, no swinging, lower slowly.', { rest: 60 }),
  E('hanging-leg', 'Hanging Leg Raise', B, ['abs'], ['forearms'], 'Bodyweight', 'Curl your hips up at the top, legs straight or slightly bent, control the way down.', { rest: 60 }),
  E('w-crunch', 'Weighted Crunch', W, ['abs'], [], 'Cable / Plate', 'Curl your ribs toward your hips, round your spine, exhale hard at the top. Do not pull with your neck.', { inc: 2.5, rest: 60 }),
  E('crunch', 'Crunch', B, ['abs'], [], 'Bodyweight', 'Lower back stays on the floor, curl your chest toward your hips, no neck pulling.'),
  E('plank', 'Plank', 'duration', ['abs'], ['shoulders', 'glutes'], 'Bodyweight', 'Elbows under shoulders, squeeze glutes and abs, body in one straight line, do not sag or pike.', { rest: 45 }),
  E('side-plank', 'Side Plank', 'duration', ['abs'], ['shoulders', 'glutes'], 'Bodyweight', 'Elbow under shoulder, hips lifted, straight line from head to feet. Time is per side.', { rest: 45 }),
  E('woodchop', 'Dumbbell Woodchop', W, ['abs'], ['shoulders'], 'Dumbbell / Cable', 'Rotate from your torso, diagonal chop from high to low across your body, hips turn with it. Reps are per side.', { inc: 2, rest: 60 }),
  E('ab-wheel', 'Ab Wheel Rollout', B, ['abs'], ['shoulders', 'lats'], 'Ab wheel', 'Tuck your pelvis, roll out only as far as you can keep your back flat, pull back with your abs.'),
  E('dead-bug', 'Dead Bug', B, ['abs'], [], 'Bodyweight', 'Lower back pressed flat, opposite arm and leg extend slowly, exhale on the way out.'),
]

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
export const findByName = (name: string, all: Exercise[] = LIBRARY) => {
  const n = norm(name)
  return all.find((e) => norm(e.name) === n)
}

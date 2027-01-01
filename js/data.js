// Built-in exercises, workouts and plans. Exercises: [id, name, animation, mode]
// mode: weight = weight and reps, reps = reps only, time = seconds, cardio = seconds with distance and incline
export const MODES = { weight: 'Weight and reps', reps: 'Reps only', time: 'Time', cardio: 'Time, distance and incline' };
/** Cardio machines without an incline. */
export const FLAT = new Set(['bike', 'cross', 'stairs', 'rower']);
export const COLORS = ['Red', 'Blue', 'Yellow', 'Green', 'Black'];
export const EXERCISES = [
  ['bench', 'Bench press', 'bench', 'weight'], ['db-bench', 'Dumbbell bench press', 'bench-db', 'weight'],
  ['ohp', 'Overhead press', 'press', 'weight'], ['db-press', 'Dumbbell shoulder press', 'dbpress', 'weight'], ['chest-press', 'Machine chest press', 'chestpress', 'weight'],
  ['lat-raise', 'Lateral raise', 'lateral', 'weight'], ['front-raise', 'Front raise', 'frontraise', 'weight'],
  ['pushdown', 'Triceps pushdown', 'pushdown', 'weight'], ['tri-ext', 'Overhead triceps extension', 'triext', 'weight'],
  ['pushup', 'Push-up', 'pushup', 'reps'], ['incline-pushup', 'Incline push-up', 'inclinepush', 'reps'], ['dip', 'Dip', 'dip', 'reps'],
  ['deadlift', 'Deadlift', 'hinge', 'weight'], ['rdl', 'Romanian deadlift', 'hinge', 'weight'],
  ['db-rdl', 'Dumbbell Romanian deadlift', 'hinge-db', 'weight'], ['kb-swing', 'Kettlebell swing', 'swing', 'weight'],
  ['row', 'Bent-over row', 'row', 'weight'], ['cable-row', 'Seated cable row', 'cablerow', 'weight'], ['pulldown', 'Lat pulldown', 'pulldown', 'weight'],
  ['pullup', 'Pull-up', 'pullup', 'reps'], ['curl', 'Biceps curl', 'curl', 'weight'], ['hammer', 'Hammer curl', 'curl', 'weight'],
  ['squat', 'Back squat', 'squat', 'weight'], ['goblet', 'Goblet squat', 'goblet', 'weight'], ['bw-squat', 'Bodyweight squat', 'squat-free', 'reps'],
  ['leg-press', 'Leg press', 'legpress', 'weight'], ['lunge', 'Lunge', 'lunge', 'weight'],
  ['split-squat', 'Bulgarian split squat', 'splitsquat', 'weight'], ['step-up', 'Step-up', 'stepup', 'reps'], ['wall-sit', 'Wall sit', 'wallsit', 'time'],
  ['leg-ext', 'Leg extension', 'legext', 'weight'], ['leg-curl', 'Seated leg curl', 'legcurl', 'weight'],
  ['hip-thrust', 'Hip thrust', 'thrust-bar', 'weight'], ['bw-thrust', 'Bodyweight hip thrust', 'thrust', 'reps'], ['bridge', 'Glute bridge', 'bridge', 'reps'], ['calf', 'Calf raise', 'calf', 'weight'],
  ['crunch', 'Crunch', 'crunch', 'reps'], ['bicycle-crunch', 'Bicycle crunch', 'bicycle', 'reps'], ['leg-raise', 'Lying leg raise', 'legraise', 'reps'], ['knee-raise', 'Hanging knee raise', 'kneeraise', 'reps'],
  ['dead-bug', 'Dead bug', 'deadbug', 'reps'], ['bird-dog', 'Bird dog', 'birddog', 'reps'], ['back-ext', 'Back extension', 'superman', 'reps'],
  ['plank', 'Plank', 'plank', 'time'], ['climber', 'Mountain climbers', 'climber', 'time'],
  ['jacks', 'Jumping jacks', 'jacks', 'time'], ['skip-rope', 'Skipping', 'skip', 'time'],
  ['treadmill', 'Treadmill run', 'treadmill', 'cardio'], ['tread-walk', 'Treadmill walk', 'treadwalk', 'cardio'], ['incline-walk', 'Incline treadmill walk', 'inclinewalk', 'cardio'],
  ['bike', 'Exercise bike', 'bike', 'cardio'], ['cross-trainer', 'Cross trainer', 'cross', 'cardio'], ['stairs', 'Stair climber', 'stairs', 'cardio'], ['rower', 'Rowing machine', 'rower', 'cardio'],
  ['jog', 'Easy jog', 'run', 'time'], ['fast-run', 'Fast run', 'run', 'time'], ['walk', 'Walk', 'walk', 'time'],
  ['dyn-stretch', 'Dynamic stretches', 'sidebend', 'time'], ['shoulder-mob', 'Shoulder mobility', 'armswing', 'time'], ['cool-down', 'Cool-down stretches', 'fold', 'time'], ['stretch', 'Stretching and mobility', 'hipstretch', 'time'],
].map(([id, name, anim, mode]) => ({ id, name, anim, mode }));

// A how-to video for some exercises: [YouTube id, who made it]. Your own link on an exercise is used instead.
const DEMOS = Object.assign(Object.create(null), {
  treadmill: ['HxsFneJFM2c', 'PureGym'], 'tread-walk': ['HxsFneJFM2c', 'PureGym'], 'incline-walk': ['9ccVxEvWtpA', 'VIVE Health and Fitness'], bike: ['sM6X37l95B8', 'KevTheTrainer'], 'cross-trainer': ['yISC2qwdh9I', 'PureGym'], stairs: ['SZU9Rm0sNOo', 'Naomi Kong'], rower: ['6_eLpWiNijE', 'PureGym'],
  'dyn-stretch': ['divaflydT7M', 'TIFF x DAN'], 'shoulder-mob': ['2y_A4xfbGUU', 'Hanley Strength Systems'], 'cool-down': ['SbURodJWeMM', 'MadFit'], stretch: ['tQTS_gGZxro', 'Natacha Océane'],
  goblet: ['zBV3ceGyAxw', 'PureGym'], 'leg-press': ['p5dCqF7wWUw', 'PureGym'], 'bw-thrust': ['7XuNzi5rcj4', 'PureGym'], 'leg-curl': ['_2Kd0d-JEUM', 'NASM'], 'bw-squat': ['l83R5PblSMA', 'PureGym'], bridge: ['tqp5XQPpTxY', 'PureGym'], 'step-up': ['L3QlEL8n7A0', 'KJ Support Team'], 'db-rdl': ['RApyTtH6qAo', 'Kimberly Kinch'],
  pulldown: ['JGeRYIZdojU', 'PureGym'], 'cable-row': ['lJoozxC0Rns', 'PureGym'], 'chest-press': ['sqNwDkUU_Ps', 'PureGym'], 'incline-pushup': ['yAbg3_pJKvw', 'PureGym'], 'db-press': ['rO_iEImwHyo', 'Max Euceda'], curl: ['d_TfENBv38s', 'Live Lean TV'], pushdown: ['qHDrQglWgS4', 'Buff Dudes Workouts'],
  plank: ['QpOgJLqeo14', 'Nuffield Health'], 'dead-bug': ['8NBNM8haZx0', 'ChoosePT'], crunch: ['NIqgTCTd2MM', 'Howcast'], 'bicycle-crunch': ['wnuLak2onoA', 'PureGym'], 'bird-dog': ['LaLKNS7mxrk', 'Margaret Martin'],
});
export const demo = (exId) => (DEMOS[exId] ? { url: `https://www.youtube.com/watch?v=${DEMOS[exId][0]}`, by: DEMOS[exId][1] } : null);

const w = (id, name, effort, color, items, about) => ({
  id, name, effort, color, video: '', ...(about && { note: about }),
  items: items.map(([exId, sets, reps, rest, note]) => ({ exId, sets, reps, rest, video: '', ...(note && { note }) })),
});
const all = [
  w('s-push', 'Push', 'moderate', 0, [['bench', 4, 8, 120], ['ohp', 3, 8, 120], ['lat-raise', 3, 12, 60], ['pushdown', 3, 12, 60], ['pushup', 2, 15, 60]]),
  w('s-pull', 'Pull', 'moderate', 1, [['deadlift', 3, 5, 180], ['pullup', 3, 8, 120], ['row', 3, 10, 90], ['curl', 3, 12, 60]]),
  w('s-legs', 'Legs', 'hard', 2, [['squat', 4, 6, 180], ['leg-press', 3, 10, 120], ['lunge', 3, 10, 90], ['leg-curl', 3, 12, 60], ['calf', 4, 15, 45]]),
  w('s-full', 'Full body, no equipment', 'moderate', 3, [['bw-squat', 3, 15, 60], ['pushup', 3, 10, 60], ['bridge', 3, 15, 45], ['plank', 3, 40, 45], ['jacks', 2, 45, 30]]),
  w('s-core', 'Core', 'light', 4, [['plank', 3, 45, 45], ['crunch', 3, 20, 45], ['leg-raise', 3, 12, 45], ['climber', 3, 30, 45]]),
  w('s-run', 'Running intervals', 'hard', 3, [['jog', 1, 300, 30], ['fast-run', 6, 60, 90], ['walk', 1, 300, 0]]),
  // Added to your workouts when you choose a plan that needs them.
  w('p-upper', 'Upper body', 'moderate', 3, [['bench', 4, 6, 150], ['row', 4, 8, 120], ['db-press', 3, 10, 90], ['pulldown', 3, 10, 90], ['curl', 2, 12, 60], ['pushdown', 2, 12, 60]]),
  w('p-lower', 'Lower body', 'hard', 4, [['squat', 4, 6, 180], ['rdl', 3, 8, 120], ['leg-press', 3, 10, 120], ['leg-curl', 3, 12, 60], ['calf', 3, 15, 45]]),
  w('p-full-a', 'Full body A', 'moderate', 1, [['squat', 3, 5, 180], ['bench', 3, 5, 150], ['row', 3, 8, 120], ['plank', 3, 40, 45]]),
  w('p-full-b', 'Full body B', 'moderate', 0, [['deadlift', 3, 5, 180], ['ohp', 3, 6, 150], ['pulldown', 3, 10, 90], ['leg-raise', 3, 10, 45]]),
  w('p-tone-legs', 'Lower body and glutes', 'moderate', 2, [['tread-walk', 1, 300, 0], ['dyn-stretch', 1, 300, 0], ['goblet', 3, 12, 60], ['leg-press', 3, 12, 60], ['bw-thrust', 3, 12, 60], ['leg-curl', 2, 12, 60], ['pulldown', 2, 12, 60], ['chest-press', 2, 12, 60], ['plank', 3, 30, 45, '20 to 30 seconds.'], ['cool-down', 1, 300, 0, 'An easy walk, then stretches.']]),
  w('p-tone-cardio', 'Cardio and core', 'moderate', 1, [['tread-walk', 1, 300, 0], ['incline-walk', 1, 900, 0], ['bike', 1, 600, 0], ['cross-trainer', 1, 600, 0, 'Or swap this for the stair climber.'], ['dead-bug', 3, 10, 45, '10 each side.'], ['crunch', 3, 12, 45], ['bicycle-crunch', 2, 10, 45, '10 each side.'], ['plank', 3, 30, 45, '20 to 30 seconds.'], ['cool-down', 1, 300, 0]], 'Keep a pace that lets you hold a conversation.'),
  w('p-tone-upper', 'Upper body and arms', 'moderate', 0, [['rower', 1, 300, 0, 'Keep it light.'], ['shoulder-mob', 1, 300, 0], ['pulldown', 3, 12, 60], ['cable-row', 3, 12, 60], ['chest-press', 3, 12, 60], ['db-press', 2, 12, 60], ['curl', 2, 12, 60, 'With dumbbells.'], ['pushdown', 2, 12, 60, 'With the rope.'], ['db-rdl', 2, 12, 60], ['bw-squat', 2, 15, 60], ['cool-down', 1, 300, 0, 'An easy walk, then stretches.']]),
  w('p-tone-full', 'Full-body conditioning', 'light', 3, [['tread-walk', 1, 300, 0], ['dyn-stretch', 1, 300, 0], ['bw-squat', 2, 15, 45], ['bridge', 2, 15, 45], ['step-up', 2, 10, 45, '10 each leg.'], ['incline-pushup', 2, 10, 45], ['bird-dog', 2, 10, 45, '10 each side.'], ['incline-walk', 1, 1200, 0, 'Or swap this for the exercise bike.'], ['stretch', 1, 600, 0]], 'Optional. Keep it light, and rest if you’re still sore from Friday.'),
];
export const LIB = Object.assign(Object.create(null), Object.fromEntries(all.map((x) => [x.id, x])));
export const starterWorkouts = () => structuredClone(all.slice(0, 6));

const plan = (id, name, weeks, about, days) => ({ id, name, weeks, about, days: days.map(([dow, wid]) => ({ dow, wid, time: '18:00' })) });
export const PLANS = [
  plan('tpl-toning', 'Toning and fitness', 8, 'For beginners. About an hour each day, with a how-to video for every exercise. Saturday is optional.', [[0, 'p-tone-legs'], [2, 'p-tone-cardio'], [4, 'p-tone-upper'], [5, 'p-tone-full']]),
  plan('tpl-ppl', 'Push pull legs', 8, 'The classic gym split. Each muscle group gets its own day.', [[0, 's-push'], [2, 's-pull'], [4, 's-legs']]),
  plan('tpl-strong', 'First strength plan', 8, 'Two full-body workouts taking turns. A good place to start with a barbell.', [[0, 'p-full-a'], [2, 'p-full-b'], [4, 'p-full-a']]),
  plan('tpl-split', 'Upper lower', 8, 'Four days a week, with everything trained twice.', [[0, 'p-upper'], [1, 'p-lower'], [3, 'p-upper'], [4, 'p-lower']]),
  plan('tpl-home', 'At home, no equipment', 6, 'Short sessions you can do in a bedroom.', [[0, 's-full'], [2, 's-core'], [4, 's-full']]),
  plan('tpl-hybrid', 'Run and lift', 8, 'Two lifting days, one interval day and one easy run.', [[0, 'p-full-a'], [2, 's-run'], [4, 'p-full-b'], [6, 'run']]),
];

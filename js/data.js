// Built-in exercises, workouts and plans. Exercises: [id, name, animation, mode]
// mode: weight = weight and reps, reps = reps only, time = seconds, cardio = seconds with distance and incline
export const MODES = { weight: 'Weight and reps', reps: 'Reps only', time: 'Time', cardio: 'Time, distance and incline' };
export const COLORS = ['Red', 'Blue', 'Yellow', 'Green', 'Black'];
export const EXERCISES = [
  ['bench', 'Bench press', 'bench', 'weight'], ['db-bench', 'Dumbbell bench press', 'bench', 'weight'],
  ['ohp', 'Overhead press', 'press', 'weight'], ['db-press', 'Dumbbell shoulder press', 'press', 'weight'],
  ['lat-raise', 'Lateral raise', 'lateral', 'weight'], ['pushdown', 'Triceps pushdown', 'pushdown', 'weight'],
  ['pushup', 'Push-up', 'pushup', 'reps'], ['dip', 'Dip', 'dip', 'reps'],
  ['deadlift', 'Deadlift', 'hinge', 'weight'], ['rdl', 'Romanian deadlift', 'hinge', 'weight'],
  ['row', 'Bent-over row', 'row', 'weight'], ['pulldown', 'Lat pulldown', 'pulldown', 'weight'],
  ['pullup', 'Pull-up', 'pullup', 'reps'], ['curl', 'Biceps curl', 'curl', 'weight'], ['hammer', 'Hammer curl', 'curl', 'weight'],
  ['squat', 'Back squat', 'squat', 'weight'], ['goblet', 'Goblet squat', 'squat', 'weight'], ['bw-squat', 'Bodyweight squat', 'squat-free', 'reps'],
  ['leg-press', 'Leg press', 'legpress', 'weight'], ['lunge', 'Lunge', 'lunge', 'weight'],
  ['leg-ext', 'Leg extension', 'legext', 'weight'], ['leg-curl', 'Seated leg curl', 'legcurl', 'weight'],
  ['hip-thrust', 'Hip thrust', 'bridge', 'weight'], ['bridge', 'Glute bridge', 'bridge', 'reps'], ['calf', 'Calf raise', 'calf', 'weight'],
  ['crunch', 'Crunch', 'crunch', 'reps'], ['leg-raise', 'Lying leg raise', 'legraise', 'reps'],
  ['plank', 'Plank', 'plank', 'time'], ['climber', 'Mountain climbers', 'climber', 'time'],
  ['jacks', 'Jumping jacks', 'jacks', 'time'],
  ['treadmill', 'Treadmill run', 'treadmill', 'cardio'], ['tread-walk', 'Treadmill walk', 'treadwalk', 'cardio'],
  ['jog', 'Easy jog', 'run', 'time'], ['fast-run', 'Fast run', 'run', 'time'], ['walk', 'Walk', 'walk', 'time'],
].map(([id, name, anim, mode]) => ({ id, name, anim, mode }));

const w = (id, name, effort, color, items) => ({
  id, name, effort, color, video: '',
  items: items.map(([exId, sets, reps, rest]) => ({ exId, sets, reps, rest, video: '' })),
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
];
export const LIB = Object.assign(Object.create(null), Object.fromEntries(all.map((x) => [x.id, x])));
export const starterWorkouts = () => structuredClone(all.slice(0, 6));

const plan = (id, name, weeks, about, days) => ({ id, name, weeks, about, days: days.map(([dow, wid]) => ({ dow, wid, time: '18:00' })) });
export const PLANS = [
  plan('tpl-ppl', 'Push pull legs', 8, 'The classic gym split. Each muscle group gets its own day.', [[0, 's-push'], [2, 's-pull'], [4, 's-legs']]),
  plan('tpl-strong', 'First strength plan', 8, 'Two full-body workouts taking turns. A good place to start with a barbell.', [[0, 'p-full-a'], [2, 'p-full-b'], [4, 'p-full-a']]),
  plan('tpl-split', 'Upper lower', 8, 'Four days a week, with everything trained twice.', [[0, 'p-upper'], [1, 'p-lower'], [3, 'p-upper'], [4, 'p-lower']]),
  plan('tpl-home', 'At home, no equipment', 6, 'Short sessions you can do in a bedroom.', [[0, 's-full'], [2, 's-core'], [4, 's-full']]),
  plan('tpl-hybrid', 'Run and lift', 8, 'Two lifting days, one interval day and one easy run.', [[0, 'p-full-a'], [2, 's-run'], [4, 'p-full-b'], [6, 'run']]),
];

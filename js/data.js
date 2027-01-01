// Built-in exercises and starter workouts. [id, name, animation, mode]
// mode: weight = weight and reps, reps = reps only, time = seconds
export const MODES = { weight: 'Weight and reps', reps: 'Reps only', time: 'Time' };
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
  ['jog', 'Easy jog', 'run', 'time'], ['fast-run', 'Fast run', 'run', 'time'], ['walk', 'Walk', 'walk', 'time'],
].map(([id, name, anim, mode]) => ({ id, name, anim, mode }));

const w = (id, name, effort, items) => ({
  id, name, effort, video: '',
  items: items.map(([exId, sets, reps, rest]) => ({ exId, sets, reps, rest, video: '' })),
});
export const starterWorkouts = () => [
  w('s-push', 'Push', 'moderate', [['bench', 4, 8, 120], ['ohp', 3, 8, 120], ['lat-raise', 3, 12, 60], ['pushdown', 3, 12, 60], ['pushup', 2, 15, 60]]),
  w('s-pull', 'Pull', 'moderate', [['deadlift', 3, 5, 180], ['pullup', 3, 8, 120], ['row', 3, 10, 90], ['curl', 3, 12, 60]]),
  w('s-legs', 'Legs', 'hard', [['squat', 4, 6, 180], ['leg-press', 3, 10, 120], ['lunge', 3, 10, 90], ['leg-curl', 3, 12, 60], ['calf', 4, 15, 45]]),
  w('s-full', 'Full body, no equipment', 'moderate', [['jacks', 2, 45, 30], ['bw-squat', 3, 15, 60], ['pushup', 3, 10, 60], ['bridge', 3, 15, 45], ['plank', 3, 40, 45]]),
  w('s-core', 'Core', 'light', [['plank', 3, 45, 45], ['crunch', 3, 20, 45], ['leg-raise', 3, 12, 45], ['climber', 3, 30, 45]]),
  w('s-run', 'Running intervals', 'hard', [['jog', 1, 300, 30], ['fast-run', 6, 60, 90], ['walk', 1, 300, 0]]),
];

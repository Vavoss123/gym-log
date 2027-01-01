import { videoId } from './video.js';
import { LEON_DAYS, LEON_NOTES, LEON_SWAPS, LEON_WEEKS } from './leon.js';
import { choices, PPLUL_DAYS } from './pplul.js';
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
  ['run-drills', 'Running drills', 'highknees', 'time'], ['broad-jump', 'Broad jump', 'broadjump', 'reps'], ['standing-start', 'Standing start', 'start', 'reps'], ['side-shuffle', 'Side shuffle', 'shuffle', 'reps'], ['mirror-drill', 'Partner mirror drill', 'shuffle', 'time'], ['wall-march', 'Wall march', 'wallmarch', 'reps'],
  ['woodchop', 'Cable woodchop', 'woodchop', 'weight'], ['pallof', 'Pallof press', 'pallof', 'weight'], ['reach-through', 'Side plank reach-through', 'reachthrough', 'reps'], ['shoulder-tap', 'Plank shoulder tap', 'shouldertap', 'reps'], ['rev-crunch', 'Reverse crunch', 'revcrunch', 'reps'],
  ['incline-bench', 'Incline barbell press', 'inclinebench', 'weight'], ['incline-db', 'Incline dumbbell press', 'inclinebench-db', 'weight'], ['cable-fly', 'Low-to-high cable fly', 'cablefly', 'weight'], ['weighted-pullup', 'Weighted pull-up', 'pullup', 'weight'], ['chest-row', 'Chest-supported row', 'chestrow', 'weight'], ['face-pull', 'Cable face pull', 'facepull', 'weight'], ['rev-pec-deck', 'Reverse pec deck', 'reversefly', 'weight'],
  ['slow-pushup', 'Slow push-up', 'pushup', 'reps'], ['paused-pushup', 'Paused push-up', 'pushup', 'reps'], ['close-pushup', 'Close-grip push-up', 'pushup', 'reps'], ['pike-pushup', 'Pike push-up', 'pikepush', 'reps'], ['prone-pulldown', 'Prone lat pulldown', 'pronepull', 'reps'], ['back-widow', 'Back widow', 'backwidow', 'reps'], ['iytw', 'Prone I-Y-T-W raise', 'iytw', 'reps'], ['snow-angel', 'Reverse snow angel', 'snowangel', 'reps'], ['wall-press', 'Side press into wall', 'wallpress', 'time'],
  ['rev-curl', 'Reverse curl', 'curl', 'weight'], ['self-curl', 'Self-resisted curl', 'selfcurl', 'reps'], ['farmer', 'Farmer’s walk', 'farmer', 'time'], ['wrist-curl', 'Wrist curl', 'wristcurl', 'weight'], ['wrist-ext', 'Wrist extension', 'wristcurl', 'weight'], ['wrist-iso', 'Wrist holds', 'wristhold', 'time'], ['wrist-ext-hold', 'Wrist extension hold', 'wristhold', 'time'], ['wrist-flex-hold', 'Wrist flexion hold', 'wristhold', 'time'],
  ['trap-bar', 'Trap bar deadlift', 'trapbar', 'weight'], ['sl-rdl', 'Single-leg Romanian deadlift', 'slrdl', 'reps'], ['db-rev-lunge', 'Dumbbell reverse lunge', 'revlunge-db', 'weight'], ['rev-lunge', 'Reverse lunge', 'revlunge', 'reps'], ['slow-split', 'Slow split squat', 'lunge', 'reps'], ['paused-split', 'Paused split squat', 'lunge', 'reps'], ['db-lat-lunge', 'Dumbbell lateral lunge', 'sidelunge-db', 'weight'], ['lat-lunge', 'Lateral lunge', 'sidelunge', 'reps'], ['squat-calf', 'Squat to calf raise', 'squatcalf', 'reps'],
  ['ham-walkout', 'Hamstring walkout', 'walkout', 'reps'], ['sl-bridge', 'Single-leg glute bridge', 'slbridge', 'reps'], ['lying-curl', 'Lying leg curl', 'lyingcurl', 'weight'], ['abductor', 'Hip abduction machine', 'abductor', 'weight'], ['adductor', 'Hip adduction machine', 'adductor', 'weight'], ['side-abduct', 'Side-lying hip abduction', 'sideleg', 'reps'], ['side-adduct', 'Side-lying hip adduction', 'innerleg', 'reps'],
  ['sl-calf', 'Single-leg calf raise', 'slcalf', 'reps'], ['bent-calf', 'Bent-knee calf raise', 'bentcalf', 'reps'], ['seated-calf', 'Seated calf raise', 'seatedcalf', 'weight'], ['tib-raise', 'Tibialis raise', 'tibraise', 'reps'],
  ['incline-press', 'Incline chest press machine', 'inclinepress', 'weight'], ['pec-deck', 'Chest fly machine', 'pecdeck', 'weight'], ['shoulder-machine', 'Machine shoulder press', 'shoulderpress', 'weight'], ['lat-machine', 'Lateral raise machine', 'lateralmachine', 'weight'],
  ['cable-tri-ext', 'Overhead cable triceps extension', 'cabletriext', 'weight'], ['assist-dip', 'Assisted dip', 'assistdip', 'reps'], ['dip-machine', 'Triceps dip machine', 'dipmachine', 'weight'], ['ab-machine', 'Ab crunch machine', 'abmachine', 'weight'],
  ['machine-row', 'Diverging seated row', 'machinerow', 'weight'], ['t-bar', 'T-bar row', 'tbar', 'weight'], ['preacher', 'Preacher curl', 'preacher', 'weight'], ['rev-cable-curl', 'Reverse-grip cable curl', 'cablecurl', 'weight'],
  ['hack-squat', 'Hack squat machine', 'hacksquat', 'weight'], ['calf-press', 'Calf press', 'calfpress', 'weight'], ['hyperext', 'Hyperextension', 'hyperext', 'weight'],
].map(([id, name, anim, mode]) => ({ id, name, anim, mode }));

// A how-to video for some exercises: [YouTube id, who made it]. Your own link on an exercise is used instead.
const DEMOS = Object.assign(Object.create(null), {
  treadmill: ['HxsFneJFM2c', 'PureGym'], 'tread-walk': ['HxsFneJFM2c', 'PureGym'], 'incline-walk': ['9ccVxEvWtpA', 'VIVE Health and Fitness'], bike: ['sM6X37l95B8', 'KevTheTrainer'], 'cross-trainer': ['yISC2qwdh9I', 'PureGym'], stairs: ['SZU9Rm0sNOo', 'Naomi Kong'], rower: ['6_eLpWiNijE', 'PureGym'],
  'dyn-stretch': ['divaflydT7M', 'TIFF x DAN'], 'shoulder-mob': ['2y_A4xfbGUU', 'Hanley Strength Systems'], 'cool-down': ['SbURodJWeMM', 'MadFit'], stretch: ['tQTS_gGZxro', 'Natacha Océane'],
  goblet: ['zBV3ceGyAxw', 'PureGym'], 'leg-press': ['p5dCqF7wWUw', 'PureGym'], 'bw-thrust': ['7XuNzi5rcj4', 'PureGym'], 'leg-curl': ['_2Kd0d-JEUM', 'NASM'], 'bw-squat': ['l83R5PblSMA', 'PureGym'], bridge: ['tqp5XQPpTxY', 'PureGym'], 'step-up': ['L3QlEL8n7A0', 'KJ Support Team'], 'db-rdl': ['RApyTtH6qAo', 'Kimberly Kinch'],
  pulldown: ['JGeRYIZdojU', 'PureGym'], 'cable-row': ['lJoozxC0Rns', 'PureGym'], 'chest-press': ['sqNwDkUU_Ps', 'PureGym'], 'incline-pushup': ['yAbg3_pJKvw', 'PureGym'], 'db-press': ['rO_iEImwHyo', 'Max Euceda'], curl: ['d_TfENBv38s', 'Live Lean TV'], pushdown: ['qHDrQglWgS4', 'Buff Dudes Workouts'],
  plank: ['QpOgJLqeo14', 'Nuffield Health'], 'dead-bug': ['8NBNM8haZx0', 'ChoosePT'], crunch: ['NIqgTCTd2MM', 'Howcast'], 'bicycle-crunch': ['wnuLak2onoA', 'PureGym'], 'bird-dog': ['LaLKNS7mxrk', 'Margaret Martin'],
  'run-drills': ['dB5W4LZf0JU', 'The Movement Fix'], 'broad-jump': ['Fhz-s_Hqo8I', 'uoasportsagility'], 'standing-start': ['13K8CIuUlXY', 'Outperform'], 'side-shuffle': ['mziPKITnPeQ', 'Get Healthy U'], 'mirror-drill': ['Pb15pCX16H8', 'Olympia Fitness and Performance'], 'squat-calf': ['AXPF2ps_V10', 'Critical Bench Compound'], 'wall-march': ['uB-9aqwpO4I', 'Science for Sport'], 'fast-run': ['SQkUNxMNIww', 'The Running Channel'], jog: ['xAAoPPCkQ_Y', 'Jacob Thomson'],
  woodchop: ['DoACGlPyQTI', 'Cutler Nutrition'], pallof: ['0WtwA3p_OmQ', 'Fit Father Project'], 'reach-through': ['OJoQj2HLcv4', 'Forge Personal Training'], 'shoulder-tap': ['sNmFn1qmT28', 'Born Fitness'], 'rev-crunch': ['XY8KzdDcMFg', 'PureGym'],
  'incline-bench': ['2jFFCy8JBU8', 'PureGym'], 'incline-db': ['oZVCBM9f8Eo', 'PureGym'], bench: ['CjHIKDQ4RQo', 'PureGym'], 'cable-fly': ['2Tu5s-pl1bo', 'Idris'], pullup: ['PHdHnZcbsB8', 'PureGym'], 'weighted-pullup': ['PHdHnZcbsB8', 'PureGym'], 'chest-row': ['_b6ch2nIchk', 'Fit Father Project'], 'lat-raise': ['z-kOn7flIZg', 'PureGym'], 'face-pull': ['0Po47vvj9g4', 'PureGym'], 'rev-pec-deck': ['jWOwdMdtAfk', 'Kaylee Jollota'], 'tri-ext': ['dxdr8iSRLA8', 'OPEX Fitness'],
  'slow-pushup': ['IODxDxX7oi4', 'Calisthenicmovement'], 'paused-pushup': ['IODxDxX7oi4', 'Calisthenicmovement'], 'close-pushup': ['F1Lq9LnyvVc', 'Brian Moyle Fitness'], 'pike-pushup': ['2b5t0Cu2nQI', 'NASM'], 'prone-pulldown': ['XERJRwGDa1Q', 'Naomi Rabon'], 'back-widow': ['ep6MsYPCKuc', 'Brian Moyle Fitness'], iytw: ['egcK49J5Q-Y', 'kafetters'], 'snow-angel': ['8TZmPjoY6hQ', 'Pro Gym Workout'], 'wall-press': ['ocy3UYV3ikc', 'Rehab My Patient'],
  'rev-curl': ['MOEMvgYzNZQ', 'Marzrodie'], 'self-curl': ['3LixnZr0YKo', 'Nutracheck'], farmer: ['8OtwXwrJizk', 'PureGym'], 'wrist-curl': ['3VLTzIrnb5g', 'PureGym'], 'wrist-ext': ['UcwgCTkVvIQ', 'PureGym'], 'wrist-iso': ['Z0QeYB-o77c', 'Virtual Hand Care'], 'wrist-ext-hold': ['eN11ojJIVZE', 'Rehab My Patient'], 'wrist-flex-hold': ['Z0QeYB-o77c', 'Virtual Hand Care'],
  squat: ['rrJIyZGlK8c', 'PureGym'], 'slow-split': ['vvZHaPGOIWU', 'Purple Patch Fitness'], 'paused-split': ['vvZHaPGOIWU', 'Purple Patch Fitness'], 'sl-rdl': ['DjGubFHUk5I', 'Training Therapie Exercices'], 'db-rev-lunge': ['Q2k3kYbtOcI', 'OPEX Fitness'], 'rev-lunge': ['9PbG7e2tqjE', 'The Pump Club'], 'ham-walkout': ['theH8ZVi66U', 'The Pump Club'], abductor: ['G_8LItOiZ0Q', 'PureGym'], 'side-abduct': ['i2r_o6JRdyU', 'Physical Therapy Nation'],
  calf: ['VArtkSV3eN0', 'Colossus Fitness'], 'sl-calf': ['IphGZ8OlfYg', 'PureGym'], 'tib-raise': ['nQKgHwi8W9E', 'PrimeMVMNT'], 'wall-sit': ['eb7vLD6V-iU', 'Chelmsford Physio'], 'seated-calf': ['Bx6elAOgxMI', 'MyTrainingPRO'], 'bent-calf': ['C3tLEvqrW4E', 'Greg Lehman'],
  'trap-bar': ['VNgxEhOoOjo', 'How to Beast'], 'sl-bridge': ['sVfp4LN9niA', 'PureGym'], 'db-lat-lunge': ['lrhTa-GqCPY', 'Rehab My Patient'], 'lat-lunge': ['PM4PMHEIjmM', 'Clench Fitness'], 'lying-curl': ['5xR8tvg4-yM', 'Wolfson College, Oxford'], adductor: ['CjAVezAggkI', 'PureGym'], 'side-adduct': ['lhwT35sshrI', 'Baptist Health'],
  'incline-press': ['VesHgJR14E8', 'Max Euceda'], 'pec-deck': ['eGjt4lk6g34', 'PureGym'], 'shoulder-machine': ['TnhIyp4kmO8', 'PureGym'], 'lat-machine': ['N7iyBxXATpo', 'Fitness Lab'], 'cable-tri-ext': ['SLYwsE_W1eM', 'Miranda Forcier'], 'assist-dip': ['kbmVlw-i0Vs', 'Travis Tarrant'], 'dip-machine': ['pMarNxAvHPc', 'Live Lean TV'], 'ab-machine': ['LQ1VKHflOXQ', 'Anytime Fitness Ashfield'],
  'machine-row': ['zvNcL6MV0-s', 'Pelican Sound Golf & River Club'], 't-bar': ['KDEl3AmZbVE', 'Bodybuilding.com'], preacher: ['TV14-w3vXkk', 'James Harrison'], 'rev-cable-curl': ['BW6JwixlJYs', 'FunctionalMuscleFitness'], hammer: ['B4RznoFvTl4', 'PureGym'],
  'hack-squat': ['scs5XcsZuc8', 'PureGym'], 'calf-press': ['dhRz1Ns60Zg', 'PureGym'], 'leg-ext': ['4ZDm5EbiFI8', 'PureGym'], hyperext: ['PvkuxMpCajs', 'Pike Fitness'], rdl: ['zU-f6DMCdAI', 'PureGym'],
});
export const demo = (exId) => (DEMOS[exId] ? { url: `https://www.youtube.com/watch?v=${DEMOS[exId][0]}`, by: DEMOS[exId][1] } : null);

const watch = (v) => `https://www.youtube.com/watch?v=${v}`;
/** Who made each built-in video, for when one is saved on an exercise as its own link. */
const BY = new Map([...Object.values(DEMOS), ['QFbZevA7dps', 'NASM'], ['iRBeEc0zEtA', 'The Pump Club']]);
export const madeBy = (url) => BY.get(videoId(url)) || null;

/** An exercise in a workout, from a row: [id, sets, reps or [from, to], break, note, video, weight in kg] */
const item = ([exId, sets, reps, rest, note, video, weight]) => ({ exId, sets, reps: [reps].flat().at(-1), ...(Array.isArray(reps) && { low: reps[0] }), rest, video: video ? watch(video) : '', ...(weight && { weight }), ...(note && { note }) });
const w = (id, name, effort, color, items, about) => ({
  id, name, effort, color, video: '', ...(about && { note: about }),
  items: items.map(item),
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
  ...PPLUL_DAYS.map(([id, name, effort, color, about, rows]) => w(id, name, effort, color, rows.map((r) => (Array.isArray(r[0]) ? r[0] : r)), about)),
  // Each day for the gym, then the same day at home.
  ...LEON_DAYS.flatMap(([id, name, effort, color, about, rows]) => [0, 1].map((home) => w(id + (home ? '-home' : ''), name + (home ? ' at home' : ''), effort, color, rows.map((r) => (Array.isArray(r[0]) ? r[home] : r)), about))),
];
/** Other exercises a plan offers in place of one of its own. */
const OTHER = new Map([['p-tone-cardio', [['cross-trainer', ['stairs', 1, 600, 0]]]], ['p-tone-full', [['incline-walk', ['bike', 1, 1200, 0]]]], ...PPLUL_DAYS.map(([id, , , , , rows]) => [id, choices(rows)]),
  ...LEON_DAYS.flatMap(([id, , , , , rows]) => [0, 1].map((home) => [id + (home ? '-home' : ''), [...rows.filter((r) => Array.isArray(r[0])).map((r) => [r[home][0], r[1 - home]]), ...LEON_SWAPS]]))]);
export const othersFor = (wid, exId) => (OTHER.get(wid) || []).filter(([x]) => x === exId).map(([, r]) => item(r));
export const LIB = Object.assign(Object.create(null), Object.fromEntries(all.map((x) => [x.id, x])));
export const starterWorkouts = () => structuredClone(all.slice(0, 6));

/** A plan with `linkOnly` isn't listed in the app. It opens from its link, and is listed once it's yours. */
const plan = (id, name, weeks, about, days, more) => ({ id, name, weeks, about, days: days.map(([dow, wid]) => ({ dow, wid, time: '18:00' })), ...more });
export const PLANS = [
  plan('tpl-toning', 'Toning and fitness', 8, 'For beginners. About an hour each day, with a how-to video for every exercise. Saturday is optional.', [[0, 'p-tone-legs'], [2, 'p-tone-cardio'], [4, 'p-tone-upper'], [5, 'p-tone-full']], { linkOnly: true }),
  plan('tpl-leon', 'Leon Kennedy', LEON_WEEKS, 'Inspired by the Resident Evil character. Monday to Friday at the gym, up to 2 hours a day, with a how-to video for every exercise.', LEON_DAYS.map(([id], dow) => [dow, id]), { linkOnly: true, notes: LEON_NOTES, other: ['tpl-leon-home', 'No gym? Do it at home'] }),
  plan('tpl-leon-home', 'Leon Kennedy at home', LEON_WEEKS, 'Inspired by the Resident Evil character. Monday to Friday with no equipment, up to 2 hours a day, with a how-to video for every exercise.', LEON_DAYS.map(([id], dow) => [dow, id + '-home']), { linkOnly: true, notes: LEON_NOTES, other: ['tpl-leon', 'Going to a gym? See the gym version'] }),
  plan('tpl-pplul', 'PPLUL split', 8, 'Push, pull, legs, then upper and lower. Five days a week, mostly on machines. Starting weights are filled in, so change them to suit you.', PPLUL_DAYS.map(([id], n) => [[0, 1, 2, 4, 5][n], id]), { linkOnly: true }),
  plan('tpl-ppl', 'Push pull legs', 8, 'The classic gym split. Each muscle group gets its own day.', [[0, 's-push'], [2, 's-pull'], [4, 's-legs']]),
  plan('tpl-strong', 'First strength plan', 8, 'Two full-body workouts taking turns. A good place to start with a barbell.', [[0, 'p-full-a'], [2, 'p-full-b'], [4, 'p-full-a']]),
  plan('tpl-split', 'Upper lower', 8, 'Four days a week, with everything trained twice.', [[0, 'p-upper'], [1, 'p-lower'], [3, 'p-upper'], [4, 'p-lower']]),
  plan('tpl-home', 'At home, no equipment', 6, 'Short sessions you can do in a bedroom.', [[0, 's-full'], [2, 's-core'], [4, 's-full']]),
  plan('tpl-hybrid', 'Run and lift', 8, 'Two lifting days, one interval day and one easy run.', [[0, 'p-full-a'], [2, 's-run'], [4, 'p-full-b'], [6, 'run']]),
];

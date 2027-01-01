// Exercise figures. Each pose is a set of limb angles (0 right, 90 down, 180 left), so
// limbs keep their length. One joint is pinned in place and the rest follow.
const L = { torso: 30, thigh: 19, shin: 19, upper: 14, fore: 13, foot: 6.5 };
const stand = { torso: -88, thigh: 90, shin: 90 };
const both = (o, a, b) => ({ a: { ...o, ...a }, b: { ...o, ...b } });
// work = body parts to highlight, says = what to call them. plant = [joint, x, y, bend] for each hand or foot held in
// place; bend picks which way the elbow or knee points. draw = moving kit such as a cable. pin, plant and draw can
// depend on k. loop = k runs steadily round from 0 to 1, for pedalling, instead of there and back. laps = how many times
// draw repeats in one loop. tilt = degrees uphill.
const mix = (a, b, k) => a + (b - a) * k;
const line = (...pts) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
const add = ([x, y], dx, dy) => [x + dx, y + dy];
const round = (cx, cy, rx, ry, k) => [cx + rx * Math.cos(2 * Math.PI * k), cy + ry * Math.sin(2 * Math.PI * k)];
const legs = { thigh: 90, shin: 90, thigh2: 90, shin2: 90 }, arms = { upper: 60, fore: 20, upper2: 60, fore2: 20 };
const facing = { torso: -90, thigh: 86, shin: 88, thigh2: 94, shin2: 92 };
/** A foot on a moving staircase: rides one step down, then lifts to the next. */
const climb = (k) => { const t = (k % 1) * 2, u = t - 1; return t < 1 ? [mix(74, 58, t), mix(70, 84, t)] : [mix(58, 74, u), mix(84, 70, u) - 8 * Math.sin(Math.PI * u)]; };
/** The staircase itself, moved down by k of a step and cut off at both ends of the machine. */
const stairs = (k) => {
  const off = k, pts = [], L0 = 50, R0 = 90;
  for (let n = -2; n < 4; n++) { const x = 66 + 16 * (n - off), y = 73.5 - 14 * (n - off); pts.push([x, y], [x + 16, y]); }
  const at = (x) => { for (let n = 0; n < pts.length; n += 2) if (x <= pts[n + 1][0]) return pts[n][1]; return pts.at(-1)[1]; };
  return line(...pts.map(([x, y]) => (x < L0 ? [L0, Math.min(91, at(L0))] : x > R0 ? [R0, at(R0)] : [x, Math.min(91, y)])));
};
const A = {
  squat: { work: 'thigh glute', says: 'Quads and glutes', pin: ['ankle', 55, 88], bar: 'shoulder', ...both({}, { ...stand, upper: 115, fore: -75 }, { torso: -55, thigh: 5, shin: 112, upper: 130, fore: -60 }) },
  'squat-free': { work: 'thigh glute', says: 'Quads and glutes', pin: ['ankle', 55, 88], ...both({}, { ...stand, upper: 80, fore: 75 }, { torso: -58, thigh: 5, shin: 112, upper: 5, fore: 0 }) },
  hinge: { work: 'thigh glute belly', says: 'Hamstrings, glutes and back', pin: ['ankle', 50, 88], bar: 'hand', ...both({}, { ...stand, upper: 88, fore: 85 }, { torso: -35, thigh: 52, shin: 100, upper: 98, fore: 98 }) },
  row: { work: 'chest upper', says: 'Back and biceps', pin: ['ankle', 50, 88], bar: 'hand', ...both({ torso: -35, thigh: 55, shin: 100 }, { upper: 92, fore: 92 }, { upper: 165, fore: 75 }) },
  bench: { work: 'chest upper', says: 'Chest and triceps', pin: ['hip', 68, 58], bar: 'hand', prop: 'bench', ...both({ torso: 180, thigh: 42, shin: 92 }, { upper: -90, fore: -90 }, { upper: 8, fore: -90 }) },
  press: { work: 'upper', says: 'Shoulders and triceps', pin: ['ankle', 58, 88], bar: 'hand', ...both(stand, { upper: 60, fore: -82 }, { upper: -84, fore: -90 }) },
  curl: { work: 'upper', says: 'Biceps', pin: ['ankle', 55, 88], bar: 'hand', small: 1, ...both(stand, { upper: 92, fore: 72 }, { upper: 86, fore: -58 }) },
  pushdown: { work: 'upper', says: 'Triceps', pin: ['ankle', 50, 88], bar: 'hand', small: 1, ...both({ ...stand, torso: -82 }, { upper: 92, fore: -35 }, { upper: 90, fore: 70 }) },
  lateral: { work: 'upper', says: 'Side shoulders', pin: ['hip', 60, 50], front: 1, bar: 'hand', ...both({ torso: -90, thigh: 86, shin: 88, thigh2: 94, shin2: 92 }, { upper: 78, fore: 84, upper2: 102, fore2: 96 }, { upper: -2, fore: 2, upper2: 182, fore2: 178 }) },
  jacks: { work: 'thigh shin upper', says: 'Whole body', pin: ['hip', 60, 50], front: 1, ...both({ torso: -90 }, { thigh: 89, shin: 90, thigh2: 91, shin2: 90, upper: 76, fore: 84, upper2: 104, fore2: 96 }, { thigh: 64, shin: 70, thigh2: 116, shin2: 110, upper: -48, fore: -75, upper2: 228, fore2: 255 }) },
  pullup: { work: 'chest upper', says: 'Back and biceps', pin: ['hand', 62, 6], prop: 'topbar', ...both({ torso: -88, thigh: 72, shin: 165 }, { upper: -88, fore: -90 }, { upper: 40, fore: -95 }) },
  dip: { work: 'chest upper', says: 'Chest and triceps', pin: ['hand', 62, 50], prop: 'dipbar', ...both({ thigh: 65, shin: 165 }, { torso: -85, upper: 90, fore: 90 }, { torso: -72, upper: 165, fore: 62 }) },
  pulldown: { work: 'chest upper', says: 'Back and biceps', pin: ['hip', 52, 64], bar: 'hand', small: 1, prop: 'seat', ...both({ torso: -94, thigh: 2, shin: 90 }, { upper: -62, fore: -80 }, { upper: 62, fore: -80 }) },
  pushup: { work: 'chest upper', says: 'Chest and triceps', pin: ['ankle', 22, 86], plant: [['hand', 86, 89.5, 1]], ...both({}, { torso: -18, thigh: 162, shin: 162, upper: 88, fore: 90 }, { torso: -8, thigh: 172, shin: 172, upper: 160, fore: 46 }) },
  plank: { work: 'belly', says: 'Core', pin: ['ankle', 22, 86], ...both({ fore: 0, upper: 90 }, { torso: -9, thigh: 171, shin: 171 }, { torso: -7.5, thigh: 169, shin: 171 }) },
  climber: { work: 'belly thigh', says: 'Core and hips', pin: ['ankle', 22, 87], ...both({ torso: -18, upper: 88, fore: 90 }, { thigh: 162, shin: 162, foot: 65, thigh2: 35, shin2: 168, foot2: 25 }, { thigh: 35, shin: 168, foot: 25, thigh2: 162, shin2: 162, foot2: 65 }), pinAt: ['shoulder', 86.7, 63] },
  lunge: { work: 'thigh glute', says: 'Quads and glutes', pin: ['ankle', 66, 88], ...both({ torso: -90, upper: 85, fore: 85 }, { thigh: 62, shin: 88, thigh2: 112, shin2: 116 }, { thigh: 8, shin: 92, thigh2: 98, shin2: 172 }) },
  legpress: { work: 'thigh glute', says: 'Quads and glutes', pin: ['hip', 50, 78], bar: 'toe', prop: 'recline', ...both({ torso: -140, upper: 60, fore: 40, foot: -75 }, { thigh: -75, shin: 15 }, { thigh: -32, shin: -28 }) },
  legext: { work: 'thigh', says: 'Quads', pin: ['hip', 46, 64], prop: 'seat', ...both({ torso: -100, thigh: 0, upper: 82, fore: 60 }, { shin: 95, foot: 0 }, { shin: 4, foot: -80 }) },
  legcurl: { work: 'thigh', says: 'Hamstrings', pin: ['hip', 46, 64], prop: 'seat', ...both({ torso: -100, thigh: 0, upper: 82, fore: 60 }, { shin: 8, foot: -75 }, { shin: 118, foot: 30 }) },
  bridge: { work: 'glute thigh', says: 'Glutes and hamstrings', pin: ['shoulder', 32, 84], plant: [['ankle', 80, 88, -1]], ...both({ upper: 12, fore: 6 }, { torso: 180, thigh: -50, shin: 65 }, { torso: 155, thigh: -8, shin: 77 }) },
  calf: { work: 'shin', says: 'Calves', pin: ['toe', 64, 89], ...both({ ...stand, upper: 88, fore: 85 }, { foot: 8 }, { foot: 62 }) },
  crunch: { work: 'belly', says: 'Abs', pin: ['hip', 62, 85], ...both({ thigh: -55, shin: 62 }, { torso: 182, upper: -60, fore: 200 }, { torso: 215, upper: -25, fore: 235 }) },
  legraise: { work: 'belly', says: 'Lower abs', pin: ['hip', 60, 84], ...both({ torso: 180, upper: 14, fore: 6 }, { thigh: -2, shin: -2, foot: -80 }, { thigh: -82, shin: -84, foot: -150 }) },
  run: { work: 'thigh shin', says: 'Cardio', pin: ['hip', 60, 50], dur: 0.9, ...both({ torso: -80 }, { thigh: 35, shin: 105, thigh2: 118, shin2: 185, upper: 135, fore: 40, upper2: 55, fore2: -40 }, { thigh: 118, shin: 185, thigh2: 35, shin2: 105, upper: 55, fore: -40, upper2: 135, fore2: 40 }) },
  walk: { work: 'thigh shin', says: 'Cardio', pin: ['hip', 60, 50], dur: 1.5, ...both({ torso: -87 }, { thigh: 68, shin: 80, thigh2: 108, shin2: 118, upper: 108, fore: 90, upper2: 72, fore2: 55 }, { thigh: 108, shin: 118, thigh2: 68, shin2: 80, upper: 72, fore: 55, upper2: 108, fore2: 90 }) },
};
A.treadmill = { ...A.run, prop: 'treadmill', belt: 0.35 };
A.treadwalk = { ...A.walk, prop: 'treadmill', belt: 0.8 };
A['bench-db'] = { ...A.bench, small: 1 };
Object.assign(A, {
  // Machines and cables
  chestpress: { work: 'chest upper', says: 'Chest and triceps', pin: ['hip', 48, 66], prop: 'pressing', draw: (j) => line([66, 1], j.hand), ...both({ torso: -98, thigh: 2, shin: 90 }, { upper: 98, fore: -8 }, { upper: 22, fore: 4 }) },
  cablerow: { work: 'chest upper', says: 'Back and biceps', pin: ['hip', 40, 74], prop: 'rowing', draw: (j) => line([98, 54], j.hand), ...both({ thigh: -14, shin: 14, foot: -72 }, { torso: -72, upper: 20, fore: 12 }, { torso: -96, upper: 128, fore: -6 }) },
  bike: { work: 'thigh shin', says: 'Cardio', loop: 1, dur: 1.1, pin: ['hip', 45, 50], prop: 'bike', plant: (k) => [['ankle', ...round(58, 73, 7, 7, k), -1], ['ankle2', ...round(58, 73, 7, 7, k + 0.5), -1], ['hand', 80, 39, 1], ['hand2', 80, 39, 1]], draw: (j) => line(add(j.ankle, 2, 3), add(j.ankle2, 2, 3)), ...both({ torso: -66, ...legs, ...arms }, {}, {}) },
  cross: { work: 'thigh glute upper', says: 'Cardio', loop: 1, dur: 1.5, pin: ['hip', 58, 48], prop: 'cross', plant: (k) => [['ankle', ...round(58, 79, 13, 4.5, k), -1], ['ankle2', ...round(58, 79, 13, 4.5, k + 0.5), -1], ['hand', 77 - 7 * Math.cos(2 * Math.PI * k), 31, 1], ['hand2', 77 + 7 * Math.cos(2 * Math.PI * k), 31, 1]], draw: (j) => line([84, 78], j.hand) + line([84, 78], j.hand2) + line([26, 82], add(j.ankle, 5, 4)) + line([26, 82], add(j.ankle2, 5, 4)), ...both({ torso: -84, ...legs, ...arms }, {}, {}) },
  stairs: { work: 'thigh glute', says: 'Cardio', loop: 1, laps: 2, dur: 2.2, pin: ['hip', 62, 47.5], prop: 'stairs', plant: (k) => [['ankle', ...climb(k), -1], ['ankle2', ...climb(k + 0.5), -1], ['hand', 85, 38, 1], ['hand2', 85, 38, 1]], draw: (j, k) => stairs(k), ...both({ torso: -79, ...legs, ...arms }, {}, {}) },
  rower: { work: 'chest thigh upper', says: 'Cardio', pin: (k) => ['hip', mix(54, 37, k), 75], prop: 'rower', plant: [['ankle', 73, 77, -1]], draw: (j) => line([98, 62], j.hand) + line(add(j.hip, -7, 7.6), add(j.hip, 7, 7.6)), ...both({ thigh: 0, shin: 0 }, { torso: -66, upper: 15, fore: 10 }, { torso: -106, upper: 112, fore: -10 }) },
  // Free weights
  goblet: { work: 'thigh glute', says: 'Quads and glutes', pin: ['ankle', 55, 88], bar: 'hand', small: 1, ...both({}, { ...stand, upper: 76, fore: -66 }, { torso: -66, thigh: 5, shin: 108, upper: 84, fore: -50 }) },
  'hinge-db': { ...A.hinge, small: 1 },
  dbpress: { work: 'upper', says: 'Shoulders and triceps', pin: ['hip', 60, 50], front: 1, bar: 'hand', ...both(facing, { upper: 18, fore: -82, upper2: 162, fore2: 262 }, { upper: -72, fore: -94, upper2: 252, fore2: 274 }) },
  frontraise: { work: 'upper', says: 'Front shoulders', pin: ['ankle', 52, 88], bar: 'hand', small: 1, ...both(stand, { upper: 84, fore: 80 }, { upper: 0, fore: -3 }) },
  triext: { work: 'upper', says: 'Triceps', pin: ['ankle', 58, 88], bar: 'hand', small: 1, ...both(stand, { upper: -82, fore: 128 }, { upper: -86, fore: 268 }) },
  swing: { work: 'glute thigh belly', says: 'Glutes, hamstrings and back', pin: ['ankle', 46, 88], bar: 'hand', small: 1, dur: 1.8, ...both({}, { torso: -34, thigh: 50, shin: 100, upper: 122, fore: 126 }, { torso: -90, thigh: 90, shin: 90, upper: 6, fore: 2 }) },
  splitsquat: { work: 'thigh glute', says: 'Quads and glutes', pin: (k) => ['hip', mix(58, 52, k), mix(52, 69, k)], bar: 'hand', small: 1, prop: 'stool', plant: [['ankle', 68, 88, -1], ['ankle2', 32, 68, -1]], ...both({ torso: -84, ...legs, upper: 90, fore: 88 }, {}, {}) },
  // Your own weight
  thrust: { work: 'glute thigh', says: 'Glutes and hamstrings', pin: ['shoulder', 32, 68], prop: 'lowbench', plant: [['ankle', 82, 88, -1]], ...both({ thigh: 0, shin: 90 }, { torso: 212, upper: 42, fore: 30 }, { torso: 180, upper: 12, fore: 4 }) },
  stepup: { work: 'thigh glute', says: 'Quads and glutes', pin: (k) => ['hip', mix(50, 69, k), mix(51, 35.5, k)], prop: 'box', plant: (k) => [['ankle', 70, 72.5, -1], ['ankle2', mix(46, 66, k * k), mix(88, 72.5, k) - 7 * Math.sin(Math.PI * k), -1]], ...both({ ...legs }, { torso: -76, upper: 110, fore: 60, upper2: 60, fore2: 0 }, { torso: -89, upper: 82, fore: 50, upper2: 98, fore2: 70 }) },
  inclinepush: { work: 'chest upper', says: 'Chest and triceps', pin: ['ankle', 22, 86], prop: 'highbench', plant: [['hand', 88, 68, 1]], ...both({ upper: 60, fore: 60 }, { torso: -38, thigh: 142, shin: 142 }, { torso: -28, thigh: 152, shin: 152 }) },
  birddog: { work: 'belly glute', says: 'Core and lower back', pin: ['hip', 53, 68], dur: 4, ...both({ torso: -10, foot: 150, foot2: 150 }, { thigh: 90, shin: 178, thigh2: 184, shin2: 180, upper: -6, fore: -6, upper2: 90, fore2: 90 }, { thigh: 184, shin: 180, thigh2: 90, shin2: 178, upper: 90, fore: 90, upper2: -6, fore2: -6 }) },
  deadbug: { work: 'belly', says: 'Core', pin: ['hip', 65, 84], dur: 3.6, ...both({ torso: 180, foot: -60, foot2: -60 }, { thigh: -18, shin: -6, thigh2: -92, shin2: 4, upper: -90, fore: -90, upper2: -158, fore2: -170 }, { thigh: -92, shin: 4, thigh2: -18, shin2: -6, upper: -158, fore: -170, upper2: -90, fore2: -90 }) },
  bicycle: { work: 'belly thigh', says: 'Abs and sides', pin: ['hip', 58, 85], dur: 1.8, ...both({ torso: 208, upper: -30, fore: 222, foot: -50, foot2: -50 }, { thigh: -118, shin: 12, thigh2: -24, shin2: -14 }, { thigh: -24, shin: -14, thigh2: -118, shin2: 12 }) },
  superman: { work: 'belly glute', says: 'Lower back and glutes', pin: ['hip', 53, 84], ...both({ foot: 165 }, { torso: 2, thigh: 179, shin: 179, upper: 8, fore: 4 }, { torso: -18, thigh: 190, shin: 194, upper: -22, fore: -22 }) },
  kneeraise: { work: 'belly', says: 'Lower abs', pin: ['hand', 56, -7], prop: 'highbar', ...both({ upper: -90, fore: -90 }, { torso: -90, thigh: 84, shin: 104 }, { torso: -97, thigh: -8, shin: 84 }) },
  wallsit: { work: 'thigh glute', says: 'Quads and glutes', pin: (k) => ['hip', 46, mix(68.5, 69.5, k)], prop: 'wall', dur: 3, plant: [['ankle', 65, 88, -1]], ...both({ torso: -90, thigh: 0, shin: 90 }, { upper: 74, fore: 20 }, { upper: 76, fore: 22 }) },
  skip: { work: 'shin thigh', says: 'Cardio', front: 1, loop: 1, dur: 0.75, pin: (k) => ['hip', 60, 50 - 5 * Math.max(0, -Math.cos(2 * Math.PI * k))], draw: (j, k) => { const y = j.hand[1] - 108 * Math.cos(2 * Math.PI * k); return `M${f(j.hand2[0])} ${f(j.hand2[1])}C${f(22)} ${f(y * 0.66 + j.hand[1] * 0.34)} ${f(98)} ${f(y * 0.66 + j.hand[1] * 0.34)} ${f(j.hand[0])} ${f(j.hand[1])}`; }, ...both({ ...facing, thigh: 88, thigh2: 92, upper: 62, fore: 24, upper2: 118, fore2: 156 }, {}, {}) },
  // Stretches
  sidebend: { work: 'belly', says: 'Stretches your sides and hips', pin: ['hip', 60, 50], front: 1, dur: 4, ...both({ thigh: 72, shin: 80, thigh2: 108, shin2: 100 }, { torso: -106, upper: -96, fore: -142, upper2: 128, fore2: 40 }, { torso: -74, upper: 52, fore: 140, upper2: 276, fore2: 322 }) },
  armswing: { work: 'upper', says: 'Loosens your shoulders', pin: ['hip', 60, 50], front: 1, dur: 3.4, ...both(facing, { upper: 74, fore: 78, upper2: 106, fore2: 102 }, { upper: -70, fore: -84, upper2: 250, fore2: 264 }) },
  fold: { work: 'thigh belly', says: 'Stretches your hamstrings and back', pin: ['ankle', 48, 88], dur: 5, ...both({}, { ...stand, upper: -84, fore: -88 }, { torso: 30, thigh: 84, shin: 92, upper: 92, fore: 92 }) },
  hipstretch: { work: 'thigh glute', says: 'Stretches your hips', pin: ['ankle', 68, 88], dur: 4.4, ...both({ shin2: 174 }, { torso: -88, thigh: 20, shin: 94, thigh2: 102, upper: 70, fore: 60 }, { torso: -98, thigh: 8, shin: 96, thigh2: 112, upper: -82, fore: -90 }) },
});
A['thrust-bar'] = { ...A.thrust, bar: 'hip', small: 1 };
A.inclinewalk = { ...A.walk, prop: 'treadmill', belt: 0.8, tilt: 7, says: 'Cardio and glutes', work: 'thigh shin glute', ...both({ torso: -76 }, A.walk.a, A.walk.b) };
A.inclinewalk.a.torso = A.inclinewalk.b.torso = -74;
export const ANIMS = Object.keys(A);
export const muscles = (name) => (A[name] || A.squat).says;
export const ANIM_NAMES = { squat: 'Barbell squat', 'squat-free': 'Squat', hinge: 'Hinge', row: 'Row', bench: 'Bench press', 'bench-db': 'Dumbbell bench press', press: 'Overhead press', curl: 'Curl', pushdown: 'Pushdown', lateral: 'Side raise', jacks: 'Jumping jack', pullup: 'Pull-up', dip: 'Dip', pulldown: 'Pulldown', pushup: 'Push-up', plank: 'Plank', climber: 'Climber', lunge: 'Lunge', legpress: 'Leg press', legext: 'Leg extension', legcurl: 'Leg curl', bridge: 'Bridge', calf: 'Calf raise', crunch: 'Crunch', legraise: 'Leg raise', run: 'Run', walk: 'Walk', treadmill: 'Treadmill run', treadwalk: 'Treadmill walk',
  chestpress: 'Chest press machine', cablerow: 'Cable row', bike: 'Exercise bike', cross: 'Cross trainer', stairs: 'Stair climber', rower: 'Rowing machine', inclinewalk: 'Incline walk', goblet: 'Goblet squat', 'hinge-db': 'Dumbbell hinge', dbpress: 'Dumbbell press', frontraise: 'Front raise', triext: 'Overhead triceps', swing: 'Kettlebell swing', splitsquat: 'Split squat', thrust: 'Hip thrust', 'thrust-bar': 'Barbell hip thrust', stepup: 'Step-up', inclinepush: 'Incline push-up', birddog: 'Bird dog', deadbug: 'Dead bug', bicycle: 'Bicycle crunch', superman: 'Back extension', kneeraise: 'Knee raise', wallsit: 'Wall sit', skip: 'Skipping', sidebend: 'Side stretch', armswing: 'Arm swings', fold: 'Toe reach', hipstretch: 'Hip stretch' };

const go = ([x, y], deg, len) => [x + Math.cos((deg * Math.PI) / 180) * len, y + Math.sin((deg * Math.PI) / 180) * len];

/** Joint positions at k, from 0 (first pose) to 1 (second pose). */
export function joints(name, k) {
  const d = A[name] || A.squat, p = {};
  for (const key of Object.keys({ ...d.a, ...d.b })) p[key] = d.a[key] + (d.b[key] - d.a[key]) * k;
  const j = { hip: [0, 0] };
  j.shoulder = go(j.hip, p.torso, L.torso);
  j.mid = go(j.hip, p.torso, L.torso * 0.48);
  j.head = go(j.shoulder, p.torso + (d.front ? 0 : 4), 13.5);
  const limbs = (s) => {
    const side = d.front ? (s ? -1 : 1) : 0; // facing us, limbs hang from either side
    if (p['thigh' + s] !== undefined) {
      j['hp' + s] = [side * 3.8, 1];
      j['knee' + s] = go(j['hp' + s], p['thigh' + s], L.thigh);
      j['ankle' + s] = go(j['knee' + s], p['shin' + s], L.shin);
      const foot = p['foot' + s] ?? (d.front ? (s ? 150 : 30) : Math.max(0, p['shin' + s] - 90) * 0.9);
      j['toe' + s] = go(j['ankle' + s], foot, L.foot);
    }
    if (p['upper' + s] !== undefined) {
      j['sh' + s] = [j.shoulder[0] + side * 8.5, j.shoulder[1]];
      j['elbow' + s] = go(j['sh' + s], p['upper' + s], L.upper);
      j['hand' + s] = go(j['elbow' + s], p['fore' + s], L.fore);
    }
  };
  limbs(''); limbs('2');
  const now = (v) => (typeof v === 'function' ? v(k) : v), [pin, x, y] = d.pinAt || now(d.pin), dx = x - j[pin][0], dy = y - j[pin][1];
  for (const n in j) j[n] = [j[n][0] + dx, j[n][1] + dy];
  // Feet swinging past each other never dip through the floor.
  for (const n of ['ankle', 'ankle2', 'toe', 'toe2']) if (j[n]) j[n][1] = Math.min(j[n][1], 89.5);
  // Keep each planted hand or foot on its spot by solving the two-bone limb.
  for (const [end, tx, ty, bend] of now(d.plant) || []) {
    const s = end.endsWith('2') ? '2' : '', hand = end.startsWith('hand');
    const [root, mid, l1, l2] = hand ? ['sh' + s, 'elbow' + s, L.upper, L.fore] : ['hp' + s, 'knee' + s, L.thigh, L.shin];
    const ux = tx - j[root][0], uy = ty - j[root][1], r = Math.min(l1 + l2 - 0.01, Math.hypot(ux, uy));
    const a = Math.atan2(uy, ux) + bend * Math.acos((l1 * l1 + r * r - l2 * l2) / (2 * l1 * r));
    j[mid] = go(j[root], (a * 180) / Math.PI, l1);
    j[end] = [tx, ty];
    if (!hand) j['toe' + s] = [tx + L.foot, ty + 1.5];
  }
  return j;
}

const f = (n) => n.toFixed(1);
/** Outline of a limb that is radius a at P and radius b at Q. The arc flags depend only on a and b, so poses blend smoothly. */
function limb(P, Q, a, b) {
  const dx = Q[0] - P[0], dy = Q[1] - P[1], D = Math.max(Math.hypot(dx, dy), Math.abs(a - b) + 0.01);
  const t = Math.atan2(dy, dx), h = Math.acos((a - b) / D);
  const at = ([x, y], r, g) => `${f(x + r * Math.cos(g))} ${f(y + r * Math.sin(g))}`;
  return `M${at(P, a, t + h)}L${at(Q, b, t + h)}A${b} ${b} 0 ${b > a ? 1 : 0} 0 ${at(Q, b, t - h)}L${at(P, a, t - h)}A${a} ${a} 0 ${a > b ? 1 : 0} 0 ${at(P, a, t + h)}Z`;
}

const N = 10; // samples each way
const PROPS = {
  bench: 'M22 67H78M34 67V91M68 67V91', topbar: 'M36 6H88', dipbar: 'M46 51H82M78 51V91',
  seat: 'M34 72H60M47 72V91', recline: 'M20 60L46 87H62', treadmill: 'M95 91L101 44L89 40',
  pressing: 'M62 75H40L32 -2H66V4M50 75V91M38 91H62', rowing: 'M26 82.5H54M32 82.5V91M48 82.5V91M82 62V84L74 91M98 91V30', lowbench: 'M14 76H40M19 76V91M35 76V91', highbench: 'M76 71H104M82 71V91M98 71V91',
  bike: 'M36 59H52M44 59L48 76M48 76H84M78 76L82 40M76 39H87M52 76V91M84 76V91M93 76A9 9 0 1 1 75 76A9 9 0 1 1 93 76', cross: 'M84 91V58M26 91V82M35 82A9 9 0 1 1 17 82A9 9 0 1 1 35 82', stairs: 'M90 91V38H80',
  rower: 'M20 85H90M24 85V91M70 86L80 70M108 73A11 11 0 1 1 86 73A11 11 0 1 1 108 73', stool: 'M16 71.5H40M20 71.5V91M36 71.5V91', box: 'M58 91V76H90V91', highbar: 'M34 -7H80', wall: 'M36.5 4V91',
};
export function figure(name, { still = false, at = 0.5 } = {}) {
  const d = A[name] || A.squat, dur = d.dur || 2.4, hot = d.work.split(' ');
  // Ease in and out within each half, then mirror back.
  const times = still ? [at] : Array.from({ length: 2 * N + 1 }, (_, i) => (d.loop ? i / (2 * N) : (1 - Math.cos((i / N) * Math.PI)) / 2));
  const frames = times.map((k) => joints(name, k));
  const move = (attr, values, secs = dur) => (still ? '' : `<animate attributeName="${attr}" dur="${secs}s" repeatCount="indefinite" values="${values.join(';')}"/>`);
  const part = (kind, p, q, a, b, far) => {
    const v = frames.map((j) => limb(j[p], j[q], a, b));
    return `<path class="${far ? 'far' : hot.includes(kind) ? 'hot' : ''}" d="${v[0]}">${move('d', v)}</path>`;
  };
  const ball = (key, r, cls) => `<circle class="${cls}" r="${r}" cx="${f(frames[0][key][0])}" cy="${f(frames[0][key][1])}">${move('cx', frames.map((j) => f(j[key][0])))}${move('cy', frames.map((j) => f(j[key][1])))}</circle>`;
  const leg = (s, far) => (frames[0]['knee' + s] ? part('foot', 'ankle' + s, 'toe' + s, 2.5, 1.9, far) + part('shin', 'knee' + s, 'ankle' + s, 4.4, 2.5, far) + part('thigh', 'hp' + s, 'knee' + s, 6.2, 4.3, far) : '');
  const arm = (s, far) => (frames[0]['elbow' + s] ? part('fore', 'elbow' + s, 'hand' + s, 3.3, 2.3, far) + part('upper', 'sh' + s, 'elbow' + s, 4.6, 3.3, far) : '');
  const plate = (key, r) => ball(key, r, 'kit') + ball(key, r * 0.68, 'groove') + ball(key, r * 0.2, 'groove');
  const torso = (d.front ? part('chest', 'sh', 'sh2', 4.4, 4.4) : '') + part('belly', 'mid', 'hip', 5.9, 5.8) + part('chest', 'shoulder', 'mid', d.front ? 7.6 : 7.2, 5.9);
  const laps = d.laps || 1, kit = d.draw && (still ? [d.draw(frames[0], laps > 1 ? (at * laps) % 1 : at)] : frames.map((j, i) => d.draw(j, times[i])));
  return `<svg class="figure" viewBox="6 -16 108 112" aria-hidden="true">${d.tilt ? `<path class="prop" d="M10 95H110M94 95V84"/><g transform="rotate(${-d.tilt} 16 93)">` : ''}<path class="prop" d="${d.belt ? 'M14 95H108' : 'M10 91.5H110'}${PROPS[d.prop] || ''}"/>${kit ? `<path class="prop" d="${kit[0]}">${move('d', kit, dur / laps)}</path>` : ''}${d.belt ? `<path class="belt" d="M18 91H97" stroke-dasharray="7 5">${still ? '' : `<animate attributeName="stroke-dashoffset" dur="${d.belt}s" repeatCount="indefinite" values="0;12"/>`}</path>` : ''}`
    + (d.front ? '' : arm('2', 1) + leg('2', 1)) + leg('') + (d.front ? leg('2') : '')
    + part('neck', 'shoulder', 'head', 3.4, 3.2) + torso + (d.front ? '' : ball('hip', 6.3, hot.includes('glute') ? 'hot' : '')) + ball('head', 6.2, '')
    + (d.bar === 'shoulder' ? plate('shoulder', 10) + arm('') : arm('') + (d.front ? arm('2') : '') + (d.bar ? (d.front ? plate('hand', 4.6) + plate('hand2', 4.6) : plate(d.bar, d.small ? 6.5 : 10)) : '')) + `${d.tilt ? '</g>' : ''}</svg>`;
}

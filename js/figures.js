// Exercise figures. Each pose is a set of limb angles (0 right, 90 down, 180 left), so
// limbs keep their length. One joint is pinned in place and the rest follow.
const L = { torso: 30, thigh: 19, shin: 19, upper: 14, fore: 13, foot: 6.5 };
const stand = { torso: -88, thigh: 90, shin: 90 };
const both = (o, a, b) => ({ a: { ...o, ...a }, b: { ...o, ...b } });
// work = body parts to highlight, says = what to call them. plant = [joint, x, y, bend] for each hand or foot held in
// place; bend picks which way the elbow or knee points. draw = moving kit such as a cable. pin, plant and draw can
// depend on k. loop = k runs steadily round from 0 to 1, for pedalling, instead of there and back. laps = how many times
// draw repeats in one loop. tilt = degrees uphill. pose = a function of k, for moves with more than two positions.
// ground = slides the body up or down so the lower foot is on the floor. mat = lying down, seen from above.
// space = a press on a bench, worked out in 3D by benchPress, because side-on the elbows point at you and can't be seen to bend.
const mix = (a, b, k) => a + (b - a) * k;
const ease = (t) => t * t * (3 - 2 * t);
/** Goes through any number of positions: keys([0, pose], [0.5, pose], [1, pose])(k). Works for points as well as poses. */
const keys = (...at) => (k) => {
  const n = Math.max(1, at.findIndex(([t]) => t >= k)), [t0, a] = at[n - 1], [t1, b] = at[n], u = ease(Math.min(1, Math.max(0, (k - t0) / (t1 - t0))));
  return Array.isArray(a) ? a.map((v, i) => mix(v, b[i], u)) : Object.fromEntries(Object.keys(a).map((n) => [n, mix(a[n], b[n], u)]));
};
/** Facing us: the same limbs on the other side. */
const pair = (p) => ({ ...p, ...Object.fromEntries(Object.entries(p).filter(([n]) => n !== 'torso').map(([n, v]) => [n + '2', 180 - v])) });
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
  bench: { work: 'chest upper', says: 'Chest and triceps', space: { turn: 65, above: 16 } },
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
  bridge: { work: 'glute thigh', says: 'Glutes and hamstrings', pin: ['shoulder', 32, 84], plant: [['ankle', 80, 88, -1]], ...both({ neck: 180, upper: 12, fore: 6 }, { torso: 180, thigh: -50, shin: 65 }, { torso: 155, thigh: -8, shin: 77 }) },
  calf: { work: 'shin', says: 'Calves', pin: ['toe', 64, 89], ...both({ ...stand, upper: 88, fore: 85 }, { foot: 8 }, { foot: 62 }) },
  crunch: { work: 'belly', says: 'Abs', pin: ['hip', 62, 85], ...both({ thigh: -55, shin: 62 }, { torso: 182, upper: -60, fore: 200 }, { torso: 215, upper: -25, fore: 235 }) },
  legraise: { work: 'belly', says: 'Lower abs', pin: ['hip', 60, 84], ...both({ torso: 180, upper: 14, fore: 6 }, { thigh: -2, shin: -2, foot: -80 }, { thigh: -82, shin: -84, foot: -150 }) },
  run: { work: 'thigh shin', says: 'Cardio', pin: ['hip', 60, 50], dur: 0.9, ...both({ torso: -80 }, { thigh: 35, shin: 105, thigh2: 118, shin2: 185, upper: 135, fore: 40, upper2: 55, fore2: -40 }, { thigh: 118, shin: 185, thigh2: 35, shin2: 105, upper: 55, fore: -40, upper2: 135, fore2: 40 }) },
  walk: { work: 'thigh shin', says: 'Cardio', pin: ['hip', 60, 50], dur: 1.5, ...both({ torso: -87 }, { thigh: 68, shin: 80, thigh2: 108, shin2: 118, upper: 108, fore: 90, upper2: 72, fore2: 55 }, { thigh: 108, shin: 118, thigh2: 68, shin2: 80, upper: 72, fore: 55, upper2: 108, fore2: 90 }) },
};
A.treadmill = { ...A.run, prop: 'treadmill', belt: 0.35 };
A.treadwalk = { ...A.walk, prop: 'treadmill', belt: 0.8 };
A['bench-db'] = { ...A.bench, space: { ...A.bench.space, small: 1 } };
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
// Short lines that grow where you push against something that doesn't move.
const push = (x, y, k, way = 1) => [-5, 0, 5].map((d) => line([x, y + d], [x + way * (2 + 6 * k), y + d * 1.5])).join('');
const step = (k, from, to) => ease(Math.min(1, Math.max(0, (k - from) / (to - from))));
const lying = { torso: -90, thigh: 86, shin: 89 };
Object.assign(A, {
  // Running, jumping and quick feet
  highknees: { work: 'thigh shin', says: 'Warms you up for running', pin: ['hip', 60, 51], dur: 1, ...both({ torso: -86 }, { thigh: -4, shin: 92, thigh2: 91, shin2: 92, upper: 128, fore: 42, upper2: 52, fore2: -48 }, { thigh: 91, shin: 92, thigh2: -4, shin2: 92, upper: 52, fore: -48, upper2: 128, fore2: 42 }) },
  broadjump: { work: 'thigh glute shin', says: 'Jumping power', loop: 1, dur: 3.4, pin: (k) => ['hip', ...keys([0, [57, 50.5]], [0.2, [47, 66]], [0.34, [63, 47]], [0.46, [60, 39]], [0.6, [49, 67]], [0.82, [49, 67]], [1, [57, 50.5]])(k)],
    plant: (k) => { const p = keys([0, [58, 88]], [0.22, [58, 88]], [0.34, [52, 84]], [0.46, [70, 68]], [0.58, [60, 88]], [0.82, [60, 88]], [1, [58, 88]])(k); return [['ankle', ...p, -1], ['ankle2', p[0] + 1, p[1], -1]]; },
    draw: (j, k) => { const x = 46 * step(k, 0.24, 0.6); return [0, 46, 92].map((n) => n + 14 - x).filter((n) => n > 9).map((n) => line([n, 91.5], [n, 97])).join(''); },
    pose: keys([0, { torso: -88, upper: 84, fore: 70, ...legs }], [0.2, { torso: -42, upper: 158, fore: 140, ...legs }], [0.34, { torso: -66, upper: -30, fore: -40, ...legs }], [0.46, { torso: -58, upper: 8, fore: -6, ...legs }], [0.6, { torso: -48, upper: 20, fore: 0, ...legs }], [0.82, { torso: -48, upper: 20, fore: 0, ...legs }], [1, { torso: -88, upper: 84, fore: 70, ...legs }]) },
  start: { work: 'thigh glute shin', says: 'Speed off the mark', dur: 2, pin: ['toe', 52, 89.5], ...both({}, { torso: -38, thigh: 42, shin: 118, foot: 12, thigh2: 96, shin2: 148, upper: 128, fore: 60, upper2: 40, fore2: -30 }, { torso: -48, thigh: 128, shin: 130, foot: 62, thigh2: 2, shin2: 108, upper: 46, fore: -46, upper2: 136, fore2: 78 }) },
  shuffle: { work: 'thigh glute', says: 'Quick sideways feet', front: 1, ground: 1, dur: 2.2, pin: (k) => ['hip', mix(45, 75, k), 55], pose: keys(...[0, 0.25, 0.5, 0.75, 1].map((t, n) => [t, { torso: -90, ...pair(n % 2 ? { thigh: 62, shin: 94, upper: 48, fore: -28 } : { thigh: 38, shin: 96, upper: 42, fore: -24 }) }])) },
  farmer: { ...A.walk, work: 'fore upper', says: 'Grip, forearms and upper back', bar: 'hand', small: 1, ...both({ torso: -89, upper: 90, fore: 88, upper2: 90, fore2: 88 }, { thigh: 72, shin: 84, thigh2: 104, shin2: 114 }, { thigh: 104, shin: 114, thigh2: 72, shin2: 84 }) },
  wallmarch: { work: 'thigh glute belly', says: 'Running form', dur: 2, pin: ['hip', 62, 54.5], prop: 'wallright', plant: [['hand', 97, 31, 1], ['hand2', 97, 35, 1]], pose: keys([0, { torso: -62, upper: 0, fore: 0, upper2: 0, fore2: 0, thigh: -4, shin: 100, thigh2: 118, shin2: 118 }], [0.5, { torso: -62, upper: 0, fore: 0, upper2: 0, fore2: 0, thigh: 118, shin: 118, thigh2: 118, shin2: 118 }], [1, { torso: -62, upper: 0, fore: 0, upper2: 0, fore2: 0, thigh: 118, shin: 118, thigh2: -4, shin2: 100 }]) },
  // Core
  woodchop: { work: 'belly', says: 'Sides and core', front: 1, pin: (k) => ['hip', mix(58, 62, k), mix(50, 51.5, k)], ground: 1, prop: 'towerleft', draw: (j) => line([18, -6], j.hand), plant: (k) => [['hand', mix(46, 80, k), mix(4, 40, k), 1], ['hand2', mix(44, 78, k), mix(5, 43, k), -1]], ...both({ shin: 92, shin2: 88, upper: 0, fore: 0, upper2: 0, fore2: 0 }, { torso: -94, thigh: 76, thigh2: 104 }, { torso: -78, thigh: 68, thigh2: 108 }) },
  pallof: { work: 'belly', says: 'Stops your body twisting', pin: ['ankle', 56, 88], prop: 'towermid', plant: (k) => [['hand', mix(71, 86, k), mix(31, 28, k), 1], ['hand2', mix(71, 86, k), mix(33, 30, k), 1]], draw: (j) => line([22, 30], j.hand), ...both({ torso: -86, thigh: 82, shin: 98, thigh2: 78, shin2: 92, ...arms }, {}, {}) },
  reachthrough: { work: 'belly', says: 'Sides and core', dur: 3, pin: ['ankle', 15, 86], pose: keys([0, { upper: -88, fore: -90 }], [0.5, { upper: 8, fore: 142 }], [1, { upper: 112, fore: 174 }]), ...both({ torso: -9, thigh: 171, shin: 171, upper2: 90, fore2: 0 }, {}, {}) },
  shouldertap: { work: 'belly', says: 'Core and shoulders', loop: 1, dur: 2.8, pin: ['ankle', 22, 86], plant: (k) => { const u = Math.sin(2 * Math.PI * k), at = (v) => { const s = ease(Math.max(0, v)); return [mix(86, 79, s), mix(89.5, 66, s), 1]; }; return [['hand', ...at(u)], ['hand2', ...at(-u)]]; }, ...both({ torso: -18, thigh: 162, shin: 162, upper: 88, fore: 90, upper2: 88, fore2: 90 }, {}, {}) },
  revcrunch: { work: 'belly', says: 'Lower abs', pin: ['shoulder', 34, 85], ...both({ neck: 180, upper: 11, fore: 3 }, { torso: 180, thigh: -82, shin: 12 }, { torso: 155, thigh: -128, shin: -24 }) },
  // Chest, back and shoulders
  inclinebench: { work: 'chest upper', says: 'Upper chest and triceps', space: { turn: -48, above: 14, back: 38 } },
  chestrow: { work: 'chest upper', says: 'Back and biceps', pin: ['hip', 42, 57], bar: 'hand', small: 1, prop: 'inclinerow', ...both({ torso: -35, thigh: 122, shin: 122, foot: 30 }, { upper: 90, fore: 90 }, { upper: 172, fore: 80 }) },
  facepull: { work: 'upper chest', says: 'Rear shoulders and upper back', pin: ['ankle', 48, 88], prop: 'towerright', draw: (j) => line([102, 12], j.hand), pose: keys([0, { upper: 6, fore: -8 }], [0.5, { upper: 50, fore: -78 }], [1, { upper: 158, fore: -42 }]), ...both({ ...stand, torso: -92 }, {}, {}) },
  cablefly: { work: 'chest upper', says: 'Upper chest', front: 1, pin: ['hip', 60, 50], prop: 'towers', plant: (k) => [['hand', mix(91, 63, k), mix(33, 21, k), -1], ['hand2', mix(29, 57, k), mix(33, 21, k), 1]], draw: (j) => line([108, 88], j.hand) + line([12, 88], j.hand2), ...both(pair({ torso: -90, thigh: 84, shin: 90, upper: 0, fore: 0 }), {}, {}) },
  reversefly: { work: 'upper chest', says: 'Rear shoulders and upper back', front: 1, pin: ['hip', 60, 51], prop: 'chair', plant: (k) => [['hand', mix(66, 95, k), 22, -1], ['hand2', mix(54, 25, k), 22, 1]], ...both(pair({ torso: -90, thigh: 62, shin: 92, upper: 0, fore: 0 }), {}, {}) },
  pikepush: { work: 'upper', says: 'Shoulders and triceps', pin: ['ankle', 28, 86], plant: [['hand', 86, 89.5, 1]], ...both({ upper: 60, fore: 60 }, { torso: 22, thigh: 125, shin: 125 }, { torso: 36, thigh: 132, shin: 132 }) },
  wallpress: { work: 'upper', says: 'Side shoulders', front: 1, pin: ['hip', 58, 50], prop: 'wallside', draw: (j, k) => push(93, j.hand[1], k), ...both({ ...facing, upper2: 100, fore2: 96 }, { upper: 54, fore: 46 }, { upper: 48, fore: 52 }) },
  pronepull: { work: 'chest upper', says: 'Back, seen from above', front: 1, mat: 1, pin: ['hip', 60, 50], ...both(pair(lying), pair({ upper: -72, fore: -86 }), pair({ upper: 58, fore: -74 })) },
  backwidow: { work: 'chest upper', says: 'Upper back', pin: ['hip', 62, 84], ...both({ thigh: -55, shin: 62 }, { torso: 180, upper: 18, fore: -92 }, { torso: 194, upper: 50, fore: -84 }) },
  iytw: { work: 'upper chest', says: 'Rear shoulders, seen from above', front: 1, mat: 1, loop: 1, dur: 7, pin: ['hip', 60, 50], pose: keys(...[[-84, -89], [-84, -89], [-50, -50], [-50, -50], [-2, -2], [-2, -2], [38, -62], [38, -62], [-84, -89]].map(([upper, fore], n) => [n / 8, { torso: -90, ...pair({ thigh: 86, shin: 89, upper, fore }) }])) },
  snowangel: { work: 'upper chest', says: 'Upper back, seen from above', front: 1, mat: 1, dur: 3.2, pin: ['hip', 60, 50], ...both(pair(lying), pair({ upper: -76, fore: -80 }), pair({ upper: 72, fore: 78 })) },
  // Arms and grip
  selfcurl: { work: 'upper', says: 'Biceps, against your other hand', pin: ['ankle', 55, 88], dur: 3, plant: (k) => { const a = (mix(72, -58, k) * Math.PI) / 180; return [['hand2', 56.7 + 14 * Math.cos(1.55) + 13.5 * Math.cos(a), 20.5 + 14 + 13 * Math.sin(a) - 3, -1]]; }, ...both({ ...stand, upper2: 40, fore2: 40 }, { upper: 92, fore: 72 }, { upper: 86, fore: -58 }) },
  wristhold: { work: 'fore', says: 'Forearms and wrists', pin: ['ankle', 52, 88], dur: 3, plant: (k) => [['hand', 76, mix(38, 37, k), 1], ['hand2', 78, mix(33, 34, k), -1]], draw: (j, k) => push(82, 36, k), ...both({ ...stand, ...arms }, {}, {}) },
  wristcurl: { work: 'fore', says: 'Forearms and wrists', pin: ['hip', 42, 66], prop: 'stoolseat', bar: 'grip', small: 1, ...both({ torso: -56, thigh: 0, shin: 92, upper: 98, fore: 8 }, { palm: 72 }, { palm: -48 }) },
  // Legs and hips
  slrdl: { work: 'thigh glute', says: 'Hamstrings, glutes and balance', pin: ['ankle', 56, 88], dur: 3, ...both({}, { ...stand, thigh2: 92, shin2: 96, foot2: 6, upper: 88, fore: 86 }, { torso: -14, thigh: 84, shin: 94, thigh2: 170, shin2: 174, foot2: 120, upper: 92, fore: 92 }) },
  revlunge: { work: 'thigh glute', says: 'Quads and glutes', pin: ['ankle', 68, 88], dur: 2.8, ...both({}, { torso: -89, ...legs, upper: 84, fore: 60, upper2: 96, fore2: 70 }, { torso: -86, thigh: 8, shin: 92, thigh2: 98, shin2: 170, upper: 70, fore: -20, upper2: 90, fore2: 0 }) },
  sidelunge: { work: 'thigh glute', says: 'Inner thighs, quads and glutes', front: 1, pin: (k) => ['hip', mix(63, 75, k), mix(54.5, 67, k)], plant: [['ankle', 84, 88, -1], ['ankle2', 42, 88, 1]], ...both({ ...facing }, { torso: -90, upper: 62, fore: 196, upper2: 118, fore2: -16 }, { torso: -80, upper: 62, fore: 196, upper2: 118, fore2: -16 }) },
  trapbar: { work: 'thigh glute belly', says: 'Legs, glutes and back', pin: ['ankle', 54, 88], bar: 'hand', ...both({}, { ...stand, upper: 90, fore: 89 }, { torso: -42, thigh: 10, shin: 110, upper: 92, fore: 90 }) },
  walkout: { work: 'thigh glute', says: 'Hamstrings and glutes', pin: ['shoulder', 30, 84], dur: 4, plant: (k) => { const at = (u) => ['', mix(76, 95, u), 88 - 4 * Math.sin(Math.PI * u)], a = at(step(k, 0, 0.5)), b = at(step(k, 0.5, 1)); return [['ankle', a[1], a[2], -1], ['ankle2', b[1], b[2], -1]]; }, ...both({ neck: 180, upper: 14, fore: 6, ...legs }, { torso: 155 }, { torso: 167 }) },
  slbridge: { work: 'glute thigh', says: 'Glutes and hamstrings', pin: ['shoulder', 32, 84], plant: [['ankle', 80, 88, -1]], ...both({ neck: 180, upper: 12, fore: 6, thigh: 0, shin: 90, foot2: -70 }, { torso: 180, thigh2: -48, shin2: -46 }, { torso: 155, thigh2: -28, shin2: -28 }) },
  abductor: { work: 'thigh glute', says: 'Outer hips', front: 1, pin: ['hip', 60, 51], prop: 'chair', draw: (j) => line(add(j.knee, 7, -7), add(j.knee, 7, 7)) + line(add(j.knee2, -7, -7), add(j.knee2, -7, 7)), ...both(pair({ torso: -90, upper: 72, fore: 104 }), pair({ thigh: 80, shin: 90 }), pair({ thigh: 40, shin: 92 })) },
  sideleg: { work: 'thigh glute', says: 'Outer hips', pin: ['hip', 66, 82], ...both({ torso: 180, thigh2: 5, shin2: 2, foot2: -40, upper: 20, fore: 8, upper2: 176, fore2: 180 }, { thigh: -4, shin: -3, foot: -48 }, { thigh: -36, shin: -36, foot: -80 }) },
  innerleg: { work: 'thigh', says: 'Inner thighs', pin: ['hip', 66, 82], ...both({ torso: 180, thigh2: -50, shin2: 72, foot2: 0, upper: 20, fore: 8, upper2: 176, fore2: 180 }, { thigh: 6, shin: 3, foot: -40 }, { thigh: -14, shin: -15, foot: -58 }) },
  lyingcurl: { work: 'thigh', says: 'Hamstrings', pin: ['hip', 56, 62], prop: 'flatbench', draw: (j) => line([37, 76], j.ankle), ...both({ torso: 0, thigh: 180, upper: 74, fore: 40 }, { shin: 176, foot: 120 }, { shin: 278, foot: 225 }) },
  // Calves and shins
  slcalf: { work: 'shin', says: 'Calves', pin: ['toe', 64, 89], ...both({ ...stand, thigh2: 78, shin2: 150, upper: 88, fore: 85 }, { foot: 8 }, { foot: 62 }) },
  bentcalf: { work: 'shin', says: 'Lower calves', pin: ['toe', 66, 89], ...both({ torso: -80, thigh: 62, shin: 116, upper: 72, fore: 20 }, { foot: 8 }, { foot: 58 }) },
  seatedcalf: { work: 'shin', says: 'Lower calves', pin: ['hip', 42, 66], prop: 'stoolseat', bar: 'kneetop', small: 1, plant: (k) => [['ankle', mix(61, 62, k), mix(87.5, 80, k), -1, 67.5, 89.5]], ...both({ torso: -88, thigh: 0, shin: 90, upper: 62, fore: 30 }, {}, {}) },
  tibraise: { work: 'shin', says: 'Shins', pin: ['ankle', 60, 88], prop: 'wall', ...both({ torso: -94, thigh: 70, shin: 70, upper: 84, fore: 78 }, { foot: 10 }, { foot: -46 }) },
  squatcalf: { work: 'thigh glute shin', says: 'Quads, glutes and calves', dur: 3, pin: ['toe', 62, 89.5], pose: keys([0, { torso: -58, thigh: 5, shin: 112, foot: 10, upper: 5, fore: 0 }], [0.62, { torso: -88, thigh: 90, shin: 90, foot: 10, upper: 70, fore: 60 }], [1, { torso: -90, thigh: 90, shin: 90, foot: 60, upper: 86, fore: 82 }]) },
});
/** A point off the back of someone's torso: `along` from the hip towards the head, `off` behind it. */
const behind = (j, along, off) => { const x = (j.shoulder[0] - j.hip[0]) / L.torso, y = (j.shoulder[1] - j.hip[1]) / L.torso; return [j.hip[0] + x * along + y * off, j.hip[1] + y * along - x * off]; };
/** A pad resting on the outside of a raised arm, facing us. side is 1 or -1. */
const armPad = (e, h, side) => { const d = Math.hypot(h[0] - e[0], h[1] - e[1]), x = (h[0] - e[0]) / d, y = (h[1] - e[1]) / d, n = [side * y * 6.5, -side * x * 6.5]; return line(add(e, n[0] - x * 4, n[1] - y * 4), add(e, n[0] + x * 9, n[1] + y * 9)); };
Object.assign(A, {
  inclinepress: { work: 'chest upper', says: 'Upper chest and triceps', pin: ['hip', 50, 68], prop: 'pressback', draw: (j) => line([20, 8], j.hand), ...both({ torso: -118, thigh: -4, shin: 92 }, { upper: 96, fore: -50 }, { upper: -30, fore: -36 }) },
  pecdeck: { work: 'chest', says: 'Chest', front: 1, pin: ['hip', 60, 51], prop: 'chair', draw: (j) => line([60, -13], [j.hand[0], -13], add(j.hand, 0, 7)) + line([60, -13], [j.hand2[0], -13], add(j.hand2, 0, 7)), ...both(pair({ torso: -90, thigh: 62, shin: 92 }), pair({ upper: 8, fore: -22 }), pair({ upper: 88, fore: -103 })) },
  shoulderpress: { work: 'upper', says: 'Shoulders and triceps', pin: ['hip', 50, 68], prop: 'pressup', draw: (j) => line([20, 30], j.hand), ...both({ torso: -97, thigh: 2, shin: 90 }, { upper: 58, fore: -82 }, { upper: -78, fore: -88 }) },
  lateralmachine: { work: 'upper', says: 'Side shoulders', front: 1, pin: ['hip', 60, 51], prop: 'chair', draw: (j) => armPad(j.elbow, j.hand, 1) + armPad(j.elbow2, j.hand2, -1), ...both(pair({ torso: -90, thigh: 62, shin: 92 }), pair({ upper: 76, fore: 66 }), pair({ upper: -2, fore: -10 })) },
  cabletriext: { work: 'upper', says: 'Triceps', pin: ['ankle', 58, 88], prop: 'towerleft', draw: (j) => line([18, 24], j.hand), ...both({ torso: -74, thigh: 84, shin: 100 }, { upper: -52, fore: 178 }, { upper: -46, fore: 318 }) },
  assistdip: { work: 'chest upper', says: 'Chest and triceps', pin: ['hand', 62, 44], prop: 'dipbars', draw: (j) => line(add(j.knee, 6, 6.5), add(j.knee, -22, 6.5)) + line(add(j.knee, -14, 6.5), [j.knee[0] - 14, 91]), ...both({ thigh: 92, shin: 178, foot: 200 }, { torso: -86, upper: 90, fore: 90 }, { torso: -76, upper: 162, fore: 62 }) },
  dipmachine: { work: 'upper', says: 'Triceps and chest', pin: ['hip', 46, 68], prop: 'pressdown', draw: (j) => line([88, 54], j.hand), ...both({ torso: -95, thigh: 2, shin: 90 }, { upper: 138, fore: 22 }, { upper: 80, fore: 78 }) },
  abmachine: { work: 'belly', says: 'Abs', pin: ['hip', 46, 68], prop: 'seat', draw: (j) => line(behind(j, 4, 10), behind(j, 36, 10), j.hand), ...both({ thigh: 2, shin: 92 }, { torso: -98, upper: -22, fore: -128 }, { torso: -46, upper: 30, fore: -76 }) },
  machinerow: { work: 'chest upper', says: 'Back and biceps', pin: ['hip', 42, 68], prop: 'rowpad', draw: (j) => line([74, 89], j.hand), ...both({ torso: -88, thigh: 8, shin: 84 }, { upper: 14, fore: 4 }, { upper: 134, fore: -12 }) },
  cablecurl: { ...A.curl, bar: '', prop: 'towerright', draw: (j) => line([102, 84], j.hand) },
  tbar: { ...A.row, draw: (j) => line([12, 89], j.hand) },
  preacher: { work: 'upper', says: 'Biceps', pin: ['hip', 36, 70], bar: 'hand', small: 1, prop: 'preacher', ...both({ torso: -72, thigh: 2, shin: 94, upper: 42 }, { fore: 44 }, { fore: -74 }) },
  calfpress: { work: 'shin', says: 'Calves', pin: ['hip', 50, 78], bar: 'toe', small: 1, prop: 'recline', ...both({ torso: -140, upper: 60, fore: 40, thigh: -36, shin: -31 }, { foot: -112 }, { foot: -42 }) },
  hacksquat: { work: 'thigh glute', says: 'Quads and glutes', pin: (k) => ['hip', mix(53, 60.5, k), mix(55, 71, k)], prop: 'hack', plant: [['ankle', 74, 83, -1]], draw: (j) => line(behind(j, -3, 9.5), behind(j, 38, 9.5)), ...both({ torso: -115, thigh: 0, shin: 0, upper: 66, fore: -62 }, {}, {}) },
  hyperext: { work: 'belly glute', says: 'Lower back and glutes', pin: ['hip', 54, 52], prop: 'roman', bar: 'hand', small: 1, ...both({ thigh: 128, shin: 130 }, { torso: 48, upper: 194, fore: 68 }, { torso: -48, upper: 98, fore: -28 }) },
});
A['inclinebench-db'] = { ...A.inclinebench, space: { ...A.inclinebench.space, small: 1 } };
A['revlunge-db'] = { ...A.revlunge, bar: 'hand', small: 1, ...both({ upper: 90, fore: 88, upper2: 90, fore2: 88 }, { torso: -89, ...legs }, { torso: -86, thigh: 8, shin: 92, thigh2: 98, shin2: 170 }) };
A['sidelunge-db'] = { ...A.sidelunge, bar: 'hand', ...both({ ...facing }, { torso: -90, upper: 74, fore: 84, upper2: 106, fore2: 96 }, { torso: -80, upper: 84, fore: 88, upper2: 104, fore2: 96 }) };
A.adductor = { ...A.abductor, work: 'thigh', says: 'Inner thighs', draw: (j) => line(add(j.knee, -6, -6), add(j.knee, -6, 6)) + line(add(j.knee2, 6, -6), add(j.knee2, 6, 6)), a: A.abductor.b, b: A.abductor.a };
A['thrust-bar'] = { ...A.thrust, bar: 'hip', small: 1 };
A.inclinewalk = { ...A.walk, prop: 'treadmill', belt: 0.8, tilt: 7, says: 'Cardio and glutes', work: 'thigh shin glute', ...both({ torso: -76 }, A.walk.a, A.walk.b) };
A.inclinewalk.a.torso = A.inclinewalk.b.torso = -74;
export const ANIMS = Object.keys(A);
export const muscles = (name) => (A[name] || A.squat).says;
export const ANIM_NAMES = { squat: 'Barbell squat', 'squat-free': 'Squat', hinge: 'Hinge', row: 'Row', bench: 'Bench press', 'bench-db': 'Dumbbell bench press', press: 'Overhead press', curl: 'Curl', pushdown: 'Pushdown', lateral: 'Side raise', jacks: 'Jumping jack', pullup: 'Pull-up', dip: 'Dip', pulldown: 'Pulldown', pushup: 'Push-up', plank: 'Plank', climber: 'Climber', lunge: 'Lunge', legpress: 'Leg press', legext: 'Leg extension', legcurl: 'Leg curl', bridge: 'Bridge', calf: 'Calf raise', crunch: 'Crunch', legraise: 'Leg raise', run: 'Run', walk: 'Walk', treadmill: 'Treadmill run', treadwalk: 'Treadmill walk',
  chestpress: 'Chest press machine', cablerow: 'Cable row', bike: 'Exercise bike', cross: 'Cross trainer', stairs: 'Stair climber', rower: 'Rowing machine', inclinewalk: 'Incline walk', goblet: 'Goblet squat', 'hinge-db': 'Dumbbell hinge', dbpress: 'Dumbbell press', frontraise: 'Front raise', triext: 'Overhead triceps', swing: 'Kettlebell swing', splitsquat: 'Split squat', thrust: 'Hip thrust', 'thrust-bar': 'Barbell hip thrust', stepup: 'Step-up', inclinepush: 'Incline push-up', birddog: 'Bird dog', deadbug: 'Dead bug', bicycle: 'Bicycle crunch', superman: 'Back extension', kneeraise: 'Knee raise', wallsit: 'Wall sit', skip: 'Skipping', sidebend: 'Side stretch', armswing: 'Arm swings', fold: 'Toe reach', hipstretch: 'Hip stretch',
  highknees: 'High knees', broadjump: 'Broad jump', start: 'Sprint start', shuffle: 'Side shuffle', farmer: 'Farmer’s walk', wallmarch: 'Wall march', woodchop: 'Woodchop', pallof: 'Pallof press', reachthrough: 'Side plank reach', shouldertap: 'Shoulder tap', revcrunch: 'Reverse crunch', inclinebench: 'Incline press', 'inclinebench-db': 'Incline dumbbell press', chestrow: 'Chest-supported row', facepull: 'Face pull', cablefly: 'Cable fly', reversefly: 'Reverse fly', pikepush: 'Pike push-up', wallpress: 'Wall side press', pronepull: 'Prone pulldown', backwidow: 'Back widow', iytw: 'I-Y-T-W raise', snowangel: 'Reverse snow angel', selfcurl: 'Self-resisted curl', wristhold: 'Wrist hold', wristcurl: 'Wrist curl', slrdl: 'Single-leg deadlift', revlunge: 'Reverse lunge', 'revlunge-db': 'Dumbbell reverse lunge', sidelunge: 'Side lunge', 'sidelunge-db': 'Dumbbell side lunge', trapbar: 'Trap bar deadlift', walkout: 'Hamstring walkout', slbridge: 'Single-leg bridge', abductor: 'Hip abduction', adductor: 'Hip adduction', sideleg: 'Side leg raise', innerleg: 'Inner leg raise', lyingcurl: 'Lying leg curl', slcalf: 'Single-leg calf raise', bentcalf: 'Bent-knee calf raise', seatedcalf: 'Seated calf raise', tibraise: 'Shin raise', squatcalf: 'Squat to calf raise',
  inclinepress: 'Incline press machine', pecdeck: 'Chest fly machine', shoulderpress: 'Shoulder press machine', lateralmachine: 'Side raise machine', cabletriext: 'Overhead cable triceps', assistdip: 'Assisted dip', dipmachine: 'Dip machine', abmachine: 'Ab crunch machine', machinerow: 'Row machine', tbar: 'T-bar row', cablecurl: 'Cable curl', preacher: 'Preacher curl', calfpress: 'Calf press', hacksquat: 'Hack squat', hyperext: 'Hyperextension' };

const go = ([x, y], deg, len) => [x + Math.cos((deg * Math.PI) / 180) * len, y + Math.sin((deg * Math.PI) / 180) * len];

const minus = (a, b) => a.map((v, i) => v - b[i]), plus = (a, b, s = 1) => a.map((v, i) => v + b[i] * s), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), unit = (a) => a.map((v) => v / Math.hypot(...a));
/** Where everything is in a bench press, in 3D: x runs from head to feet, y is up and z goes out to the nearer arm. back = degrees the backrest is raised. small = dumbbells. */
export function benchPress(k, { back = 0, small }) {
  const rise = Math.sin((back * Math.PI) / 180), flat = Math.cos((back * Math.PI) / 180);
  const seat = back ? 26 : 33.5, knee = back ? [18.5, 23.5] : [14, 22], foot = back ? 17 : 13; // sitting back, or lying flat
  const on = (along, out, z = 0) => [-along * flat + out * rise, seat + along * rise + out * flat, z]; // a spot on the body: up from the hips, out from the back
  const p = { hip: on(0, 0), mid: on(15.6, 0), shoulder: on(28, 0.5), head: on(43.5, 1.5) }, low = on(25, 9.6), grip = small ? mix(9, 17, k) : 15, high = Math.sqrt((L.upper + L.fore - 0.1) ** 2 - ((small ? 9 : 15) - 8.5) ** 2); // arms straight
  for (const [s, side] of [['', 1], ['2', -1]]) {
    const sh = (p['sh' + s] = on(30, 0, 8.5 * side)), hand = (p['hand' + s] = [mix(sh[0], low[0], k), mix(sh[1] + high, low[1], k), grip * side]);
    // The elbow is where the two arm bones meet, out to the side and a little below.
    const reach = minus(hand, sh), r = Math.hypot(...reach), u = unit(reach), a = (L.upper ** 2 - L.fore ** 2 + r * r) / (2 * r), to = [0.3, -0.55, side];
    p['elbow' + s] = plus(plus(sh, u, a), unit(plus(to, u, -dot(to, u))), Math.sqrt(Math.max(0, L.upper ** 2 - a * a)));
    Object.assign(p, { ['hp' + s]: on(0, 0, 4 * side), ['knee' + s]: [...knee, 10 * side], ['ankle' + s]: [foot, 4, 11 * side], ['toe' + s]: [foot + 6, 2, 12 * side] });
    // A dumbbell in each hand, or one long bar.
    (small ? [5, -5] : [30]).forEach((z, i) => { const at = small ? hand[2] + z : z * side, n = s + (small ? 'ab'[i] : ''); p['disc' + n] = [hand[0], hand[1], at]; if (!small) p['tip' + n] = [hand[0], hand[1], at + 4 * side]; });
  }
  return p;
}
/** Turns a 3D spot into a place in the picture, seen from `turn` degrees round and `above` degrees up. */
function seen({ turn, above }) {
  const [c, s, C, S] = [Math.cos(turn * Math.PI / 180), Math.sin(turn * Math.PI / 180), Math.cos(above * Math.PI / 180), Math.sin(above * Math.PI / 180)], size = 1.18;
  return ([x, y, z]) => [60 + ((x + 16) * c + z * s) * size, 82 - (y * C - (z * c - (x + 16) * s) * S) * size];
}

/** Joint positions at k, from 0 (first pose) to 1 (second pose). */
export function joints(name, k) {
  const d = A[name] || A.squat, p = d.pose ? d.pose(k) : {};
  if (d.space) return Object.fromEntries(Object.entries(benchPress(k, d.space)).map(([n, at]) => [n, seen(d.space)(at)]));
  for (const key of Object.keys({ ...d.a, ...d.b })) p[key] = d.a[key] + (d.b[key] - d.a[key]) * k;
  const j = { hip: [0, 0] };
  j.shoulder = go(j.hip, p.torso, L.torso);
  j.mid = go(j.hip, p.torso, L.torso * 0.48);
  j.head = go(j.shoulder, p.neck ?? p.torso + (d.front ? 0 : 4), 13.5);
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
      if (p['palm' + s] !== undefined) j['grip' + s] = go(j['hand' + s], p['palm' + s], 7);
    }
  };
  limbs(''); limbs('2');
  const now = (v) => (typeof v === 'function' ? v(k) : v), [pin, x, y] = d.pinAt || now(d.pin), dx = x - j[pin][0], dy = d.ground ? 88 - Math.max(j.ankle[1], j.ankle2[1]) : y - j[pin][1];
  for (const n in j) j[n] = [j[n][0] + dx, j[n][1] + dy];
  // Feet swinging past each other never dip through the floor.
  for (const n of ['ankle', 'ankle2', 'toe', 'toe2']) if (j[n]) j[n][1] = Math.min(j[n][1], 89.5);
  // Keep each planted hand or foot on its spot by solving the two-bone limb.
  for (const [end, tx, ty, bend, ...toe] of now(d.plant) || []) {
    const s = end.endsWith('2') ? '2' : '', hand = end.startsWith('hand');
    const [root, mid, l1, l2] = hand ? ['sh' + s, 'elbow' + s, L.upper, L.fore] : ['hp' + s, 'knee' + s, L.thigh, L.shin];
    const ux = tx - j[root][0], uy = ty - j[root][1], r = Math.min(l1 + l2 - 0.01, Math.hypot(ux, uy));
    const a = Math.atan2(uy, ux) + bend * Math.acos((l1 * l1 + r * r - l2 * l2) / (2 * l1 * r));
    j[mid] = go(j[root], (a * 180) / Math.PI, l1);
    j[end] = [tx, ty];
    if (!hand) j['toe' + s] = toe.length ? toe : d.front ? j['toe' + s] : [tx + L.foot, ty + 1.5];
  }
  if (d.bar === 'kneetop') j.kneetop = add(j.knee, -3, -10);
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
  wallright: 'M102 4V91', wallside: 'M90 4V91', towerleft: 'M18 -6V91M10 91H28', towerright: 'M102 4V91', towermid: 'M22 18V91', towers: 'M12 18V91M108 18V91',
  incline: 'M32 52L61 73M58 76H80M62 76V91M38 58V91', inclinerow: 'M48 67L78 46M62 58V91M50 91H74', chair: 'M46 12V58H74V12M44 69H76M60 69V91', stoolseat: 'M30 74.5H52M34 74.5V91M48 74.5V91', flatbench: 'M34 71H98M40 71V91M90 71V91',
  pressback: 'M60 78H40L26 43L20 8M50 78V91M38 91H62', pressup: 'M62 78H40L34 34M50 78V91M38 91H62M20 91V30', pressdown: 'M58 78H37L32 32M47 78V91M36 91H60M88 91V54', dipbars: 'M50 45H84M80 45V91', rowpad: 'M32 77H52M42 77V91M32 91H80M54.5 34V60L62 91', preacher: 'M26 79H46M36 79V91M47 51L68 70M61 64V91M50 91H72', hack: 'M13 0L55 91M64 88.5H90V91', roman: 'M50 75L63 59M57 67L66 91M18 91H74M26 91L23 78',
};
/** The picture of a press on a bench, from the furthest thing to the nearest. */
function onBench({ space }, { frames, move, part, ball, leg, arm }) {
  const to = seen(space), draw = (...pts) => line(...pts.map(to)), back = space.back || 0, c = Math.cos((back * Math.PI) / 180), s = Math.sin((back * Math.PI) / 180);
  const high = back ? 17.5 : 25, slab = (a, b) => `<path class="pad" d="${draw([...a, -6], [...b, -6], [...b, 6], [...a, 6])}Z"/>`, post = (x, y) => draw([x, y, 0], [x, 0, 0]) + draw([x, 0, -9], [x, 0, 9]);
  const rod = (a, b) => `<path class="belt" d="${line(frames[0][a], frames[0][b])}">${move('d', frames.map((j) => line(j[a], j[b])))}</path>`;
  // Weights face along the bar, so from here they look narrow.
  const disc = (n, r) => { const w = f(Math.max(1.8, r * Math.cos((space.turn * Math.PI) / 180))), v = frames.map((j) => { const [x, y] = j['disc' + n]; return `M${f(x)} ${f(y - r)}A${w} ${r} 0 1 0 ${f(x)} ${f(y + r)}A${w} ${r} 0 1 0 ${f(x)} ${f(y - r)}Z`; }); return `<path d="${v[0]}">${move('d', v)}</path>`; };
  const trunk = part('neck', 'shoulder', 'head', 3.4, 3.2) + part('belly', 'mid', 'hip', 5.9, 5.8, !back) + part('chest', 'sh', 'sh2', 5, 5) + part('chest', 'shoulder', 'mid', 7.2, 5.9) + ball('head', 6.2, '');
  const kit = space.small ? ['2', ''].map((n) => disc(n + 'b', 5) + rod(`disc${n}a`, `disc${n}b`) + disc(n + 'a', 5)).join('') : rod('tip2', 'tip') + disc('2', 9) + disc('', 9);
  const frame = `<path class="prop" d="M10 91.5H110${post(-38 * c, high - 1 + 38 * s)}${post(-2, high - 1)}"/>`, legs = leg('2', 1) + leg('', !back);
  return back ? frame + slab([-5 - 46 * c, high + 46 * s], [-5, high]) + slab([-5, high], [11, high]) + trunk + legs + arm('2') + arm('') + kit : frame + legs + slab([-50, high], [10, high]) + arm('2') + trunk + arm('') + kit;
}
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
  const arm = (s, far) => (frames[0]['elbow' + s] ? part('fore', 'elbow' + s, 'hand' + s, 3.3, 2.3, far) + (frames[0]['grip' + s] ? part('fore', 'hand' + s, 'grip' + s, 2.5, 2.3, far) : '') + part('upper', 'sh' + s, 'elbow' + s, 4.6, 3.3, far) : '');
  const plate = (key, r) => ball(key, r, 'kit') + ball(key, r * 0.68, 'groove') + ball(key, r * 0.2, 'groove');
  const torso = (d.front ? part('chest', 'sh', 'sh2', 4.4, 4.4) : '') + part('belly', 'mid', 'hip', 5.9, 5.8) + part('chest', 'shoulder', 'mid', d.front ? 7.6 : 7.2, 5.9);
  if (d.space) return `<svg class="figure" viewBox="6 -16 108 112" aria-hidden="true">${onBench(d, { frames, move, part, ball, leg, arm })}</svg>`;
  const laps = d.laps || 1, kit = d.draw && (still ? [d.draw(frames[0], laps > 1 ? (at * laps) % 1 : at)] : frames.map((j, i) => d.draw(j, times[i])));
  return `<svg class="figure" viewBox="6 -16 108 112" aria-hidden="true">${d.tilt ? `<path class="prop" d="M10 95H110M94 95V84"/><g transform="rotate(${-d.tilt} 16 93)">` : ''}<path class="prop" d="${d.belt ? 'M14 95H108' : d.mat ? 'M30 -12H90V96H30Z' : 'M10 91.5H110'}${PROPS[d.prop] || ''}"/>${kit ? `<path class="prop" d="${kit[0]}">${move('d', kit, dur / laps)}</path>` : ''}${d.belt ? `<path class="belt" d="M18 91H97" stroke-dasharray="7 5">${still ? '' : `<animate attributeName="stroke-dashoffset" dur="${d.belt}s" repeatCount="indefinite" values="0;12"/>`}</path>` : ''}`
    + (d.front ? '' : arm('2', 1) + leg('2', 1)) + leg('') + (d.front ? leg('2') : '')
    + part('neck', 'shoulder', 'head', 3.4, 3.2) + torso + (d.front ? '' : ball('hip', 6.3, hot.includes('glute') ? 'hot' : '')) + ball('head', 6.2, '')
    + (d.bar === 'shoulder' ? plate('shoulder', 10) + arm('') : arm('') + (d.front ? arm('2') : '') + (d.bar ? (d.front ? plate('hand', 4.6) + plate('hand2', 4.6) : plate(d.bar, d.small ? 6.5 : 10)) : '')) + `${d.tilt ? '</g>' : ''}</svg>`;
}

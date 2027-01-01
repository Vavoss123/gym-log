// Exercise figures. Each pose is a set of limb angles (0 right, 90 down, 180 left), so
// limbs keep their length. One joint is pinned in place and the rest follow.
const L = { torso: 30, thigh: 19, shin: 19, upper: 14, fore: 13, foot: 6.5 };
const stand = { torso: -88, thigh: 90, shin: 90 };
const both = (o, a, b) => ({ a: { ...o, ...a }, b: { ...o, ...b } });
// work = body parts to highlight, says = what to call them.
const A = {
  squat: { work: 'thigh glute', says: 'Quads and glutes', pin: ['ankle', 55, 88], bar: 'shoulder', ...both({}, { ...stand, upper: 115, fore: -75 }, { torso: -55, thigh: 5, shin: 112, upper: 130, fore: -60 }) },
  'squat-free': { work: 'thigh glute', says: 'Quads and glutes', pin: ['ankle', 55, 88], ...both({}, { ...stand, upper: 80, fore: 75 }, { torso: -58, thigh: 5, shin: 112, upper: 5, fore: 0 }) },
  hinge: { work: 'thigh glute belly', says: 'Hamstrings, glutes and back', pin: ['ankle', 50, 88], bar: 'hand', ...both({}, { ...stand, upper: 88, fore: 85 }, { torso: -35, thigh: 52, shin: 100, upper: 98, fore: 98 }) },
  row: { work: 'chest upper', says: 'Back and biceps', pin: ['ankle', 50, 88], bar: 'hand', ...both({ torso: -35, thigh: 55, shin: 100 }, { upper: 92, fore: 92 }, { upper: 165, fore: 75 }) },
  bench: { work: 'chest upper', says: 'Chest and triceps', pin: ['hip', 68, 58], bar: 'hand', prop: 'bench', ...both({ torso: 180, thigh: 42, shin: 92 }, { upper: -90, fore: -90 }, { upper: 55, fore: -90 }) },
  press: { work: 'upper', says: 'Shoulders and triceps', pin: ['ankle', 58, 88], bar: 'hand', ...both(stand, { upper: 60, fore: -82 }, { upper: -84, fore: -90 }) },
  curl: { work: 'upper', says: 'Biceps', pin: ['ankle', 55, 88], bar: 'hand', small: 1, ...both(stand, { upper: 92, fore: 72 }, { upper: 86, fore: -58 }) },
  pushdown: { work: 'upper', says: 'Triceps', pin: ['ankle', 50, 88], bar: 'hand', small: 1, ...both({ ...stand, torso: -82 }, { upper: 92, fore: -35 }, { upper: 90, fore: 70 }) },
  lateral: { work: 'upper', says: 'Side shoulders', pin: ['hip', 60, 50], front: 1, bar: 'hand', ...both({ torso: -90, thigh: 86, shin: 88, thigh2: 94, shin2: 92 }, { upper: 78, fore: 84, upper2: 102, fore2: 96 }, { upper: -2, fore: 2, upper2: 182, fore2: 178 }) },
  jacks: { work: 'thigh shin upper', says: 'Whole body', pin: ['hip', 60, 50], front: 1, ...both({ torso: -90 }, { thigh: 89, shin: 90, thigh2: 91, shin2: 90, upper: 76, fore: 84, upper2: 104, fore2: 96 }, { thigh: 64, shin: 70, thigh2: 116, shin2: 110, upper: -48, fore: -75, upper2: 228, fore2: 255 }) },
  pullup: { work: 'chest upper', says: 'Back and biceps', pin: ['hand', 62, 6], prop: 'topbar', ...both({ torso: -88, thigh: 72, shin: 165 }, { upper: -88, fore: -90 }, { upper: 40, fore: -95 }) },
  dip: { work: 'chest upper', says: 'Chest and triceps', pin: ['hand', 62, 50], prop: 'dipbar', ...both({ thigh: 65, shin: 165 }, { torso: -85, upper: 90, fore: 90 }, { torso: -72, upper: 165, fore: 62 }) },
  pulldown: { work: 'chest upper', says: 'Back and biceps', pin: ['hip', 52, 64], bar: 'hand', small: 1, prop: 'seat', ...both({ torso: -94, thigh: 2, shin: 90 }, { upper: -62, fore: -80 }, { upper: 62, fore: -80 }) },
  pushup: { work: 'chest upper', says: 'Chest and triceps', pin: ['ankle', 22, 86], plant: ['hand', 86, 89.5, 1], ...both({}, { torso: -18, thigh: 162, shin: 162, upper: 88, fore: 90 }, { torso: -8, thigh: 172, shin: 172, upper: 160, fore: 46 }) },
  plank: { work: 'belly', says: 'Core', pin: ['ankle', 22, 86], ...both({ fore: 0, upper: 90 }, { torso: -9, thigh: 171, shin: 171 }, { torso: -7.5, thigh: 169, shin: 171 }) },
  climber: { work: 'belly thigh', says: 'Core and hips', pin: ['ankle', 22, 87], ...both({ torso: -18, upper: 88, fore: 90 }, { thigh: 162, shin: 162, foot: 65, thigh2: 35, shin2: 168, foot2: 25 }, { thigh: 35, shin: 168, foot: 25, thigh2: 162, shin2: 162, foot2: 65 }), pinAt: ['shoulder', 86.7, 63] },
  lunge: { work: 'thigh glute', says: 'Quads and glutes', pin: ['ankle', 66, 88], ...both({ torso: -90, upper: 85, fore: 85 }, { thigh: 62, shin: 88, thigh2: 112, shin2: 116 }, { thigh: 8, shin: 92, thigh2: 98, shin2: 172 }) },
  legpress: { work: 'thigh glute', says: 'Quads and glutes', pin: ['hip', 50, 78], bar: 'toe', prop: 'recline', ...both({ torso: -140, upper: 60, fore: 40, foot: -75 }, { thigh: -75, shin: 15 }, { thigh: -32, shin: -28 }) },
  legext: { work: 'thigh', says: 'Quads', pin: ['hip', 46, 64], prop: 'seat', ...both({ torso: -100, thigh: 0, upper: 82, fore: 60 }, { shin: 95, foot: 0 }, { shin: 4, foot: -80 }) },
  legcurl: { work: 'thigh', says: 'Hamstrings', pin: ['hip', 46, 64], prop: 'seat', ...both({ torso: -100, thigh: 0, upper: 82, fore: 60 }, { shin: 8, foot: -75 }, { shin: 118, foot: 30 }) },
  bridge: { work: 'glute thigh', says: 'Glutes and hamstrings', pin: ['shoulder', 32, 84], plant: ['ankle', 80, 88, -1], ...both({ upper: 12, fore: 6 }, { torso: 180, thigh: -50, shin: 65 }, { torso: 155, thigh: -8, shin: 77 }) },
  calf: { work: 'shin', says: 'Calves', pin: ['toe', 64, 89], ...both({ ...stand, upper: 88, fore: 85 }, { foot: 8 }, { foot: 62 }) },
  crunch: { work: 'belly', says: 'Abs', pin: ['hip', 62, 85], ...both({ thigh: -55, shin: 62 }, { torso: 182, upper: -60, fore: 200 }, { torso: 215, upper: -25, fore: 235 }) },
  legraise: { work: 'belly', says: 'Lower abs', pin: ['hip', 60, 84], ...both({ torso: 180, upper: 14, fore: 6 }, { thigh: -2, shin: -2, foot: -80 }, { thigh: -82, shin: -84, foot: -150 }) },
  run: { work: 'thigh shin', says: 'Cardio', pin: ['hip', 60, 50], dur: 0.9, ...both({ torso: -80 }, { thigh: 35, shin: 105, thigh2: 118, shin2: 185, upper: 135, fore: 40, upper2: 55, fore2: -40 }, { thigh: 118, shin: 185, thigh2: 35, shin2: 105, upper: 55, fore: -40, upper2: 135, fore2: 40 }) },
  walk: { work: 'thigh shin', says: 'Cardio', pin: ['hip', 60, 50], dur: 1.5, ...both({ torso: -87 }, { thigh: 68, shin: 80, thigh2: 108, shin2: 118, upper: 108, fore: 90, upper2: 72, fore2: 55 }, { thigh: 108, shin: 118, thigh2: 68, shin2: 80, upper: 72, fore: 55, upper2: 108, fore2: 90 }) },
};
A.treadmill = { ...A.run, prop: 'treadmill', belt: 0.35 };
A.treadwalk = { ...A.walk, prop: 'treadmill', belt: 0.8 };
export const ANIMS = Object.keys(A);
export const muscles = (name) => (A[name] || A.squat).says;
export const ANIM_NAMES = { squat: 'Barbell squat', 'squat-free': 'Squat', hinge: 'Hinge', row: 'Row', bench: 'Bench press', press: 'Overhead press', curl: 'Curl', pushdown: 'Pushdown', lateral: 'Side raise', jacks: 'Jumping jack', pullup: 'Pull-up', dip: 'Dip', pulldown: 'Pulldown', pushup: 'Push-up', plank: 'Plank', climber: 'Climber', lunge: 'Lunge', legpress: 'Leg press', legext: 'Leg extension', legcurl: 'Leg curl', bridge: 'Bridge', calf: 'Calf raise', crunch: 'Crunch', legraise: 'Leg raise', run: 'Run', walk: 'Walk', treadmill: 'Treadmill run', treadwalk: 'Treadmill walk' };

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
  const [pin, x, y] = d.pinAt || d.pin, dx = x - j[pin][0], dy = y - j[pin][1];
  for (const n in j) j[n] = [j[n][0] + dx, j[n][1] + dy];
  // Feet swinging past each other never dip through the floor.
  for (const n of ['ankle', 'ankle2', 'toe', 'toe2']) if (j[n]) j[n][1] = Math.min(j[n][1], 89.5);
  // Keep a planted hand or foot on its spot by solving the two-bone limb.
  if (d.plant) {
    const [end, tx, ty, bend] = d.plant, hand = end === 'hand';
    const [root, mid, l1, l2] = hand ? ['sh', 'elbow', L.upper, L.fore] : ['hp', 'knee', L.thigh, L.shin];
    const ux = tx - j[root][0], uy = ty - j[root][1], r = Math.min(l1 + l2 - 0.01, Math.hypot(ux, uy));
    const a = Math.atan2(uy, ux) + bend * Math.acos((l1 * l1 + r * r - l2 * l2) / (2 * l1 * r));
    j[mid] = go(j[root], (a * 180) / Math.PI, l1);
    j[end] = [tx, ty];
    if (!hand) j.toe = [tx + L.foot, ty + 1.5];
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
};
export function figure(name, { still = false, at = 0.5 } = {}) {
  const d = A[name] || A.squat, dur = d.dur || 2.4, hot = d.work.split(' ');
  // Ease in and out within each half, then mirror back.
  const frames = still ? [joints(name, at)]
    : Array.from({ length: 2 * N + 1 }, (_, i) => joints(name, (1 - Math.cos((i / N) * Math.PI)) / 2));
  const move = (attr, values) => (still ? '' : `<animate attributeName="${attr}" dur="${dur}s" repeatCount="indefinite" values="${values.join(';')}"/>`);
  const part = (kind, p, q, a, b, far) => {
    const v = frames.map((j) => limb(j[p], j[q], a, b));
    return `<path class="${far ? 'far' : hot.includes(kind) ? 'hot' : ''}" d="${v[0]}">${move('d', v)}</path>`;
  };
  const ball = (key, r, cls) => `<circle class="${cls}" r="${r}" cx="${f(frames[0][key][0])}" cy="${f(frames[0][key][1])}">${move('cx', frames.map((j) => f(j[key][0])))}${move('cy', frames.map((j) => f(j[key][1])))}</circle>`;
  const leg = (s, far) => (frames[0]['knee' + s] ? part('foot', 'ankle' + s, 'toe' + s, 2.5, 1.9, far) + part('shin', 'knee' + s, 'ankle' + s, 4.4, 2.5, far) + part('thigh', 'hp' + s, 'knee' + s, 6.2, 4.3, far) : '');
  const arm = (s, far) => (frames[0]['elbow' + s] ? part('fore', 'elbow' + s, 'hand' + s, 3.3, 2.3, far) + part('upper', 'sh' + s, 'elbow' + s, 4.6, 3.3, far) : '');
  const plate = (key, r) => ball(key, r, 'kit') + ball(key, r * 0.68, 'groove') + ball(key, r * 0.2, 'groove');
  const torso = (d.front ? part('chest', 'sh', 'sh2', 4.4, 4.4) : '') + part('belly', 'mid', 'hip', 5.9, 5.8) + part('chest', 'shoulder', 'mid', d.front ? 7.6 : 7.2, 5.9);
  return `<svg class="figure" viewBox="6 -16 108 112" aria-hidden="true"><path class="prop" d="${d.belt ? 'M14 95H108' : 'M10 91.5H110'}${PROPS[d.prop] || ''}"/>${d.belt ? `<path class="belt" d="M18 91H97" stroke-dasharray="7 5">${still ? '' : `<animate attributeName="stroke-dashoffset" dur="${d.belt}s" repeatCount="indefinite" values="0;12"/>`}</path>` : ''}`
    + (d.front ? '' : arm('2', 1) + leg('2', 1)) + leg('') + (d.front ? leg('2') : '')
    + part('neck', 'shoulder', 'head', 3.4, 3.2) + torso + (d.front ? '' : ball('hip', 6.3, hot.includes('glute') ? 'hot' : '')) + ball('head', 6.2, '')
    + (d.bar === 'shoulder' ? plate('shoulder', 10) + arm('') : arm('') + (d.front ? arm('2') : '') + (d.bar ? (d.front ? plate('hand', 4.6) + plate('hand2', 4.6) : plate(d.bar, d.small ? 6.5 : 10)) : '')) + '</svg>';
}

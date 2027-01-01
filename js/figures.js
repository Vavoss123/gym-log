// Stick figures. Each pose is a set of limb angles (0 right, 90 down, 180 left), so
// limbs keep their length. One joint is pinned in place and the rest follow.
const L = { torso: 30, thigh: 19, shin: 19, upper: 14, fore: 13, foot: 7 };
const stand = { torso: -88, thigh: 90, shin: 90 };
const both = (o, a, b) => ({ a: { ...o, ...a }, b: { ...o, ...b } });
const A = {
  squat: { pin: ['ankle', 55, 88], bar: 'shoulder', ...both({}, { ...stand, upper: 115, fore: -75 }, { torso: -55, thigh: 5, shin: 112, upper: 130, fore: -60 }) },
  'squat-free': { pin: ['ankle', 55, 88], ...both({}, { ...stand, upper: 80, fore: 75 }, { torso: -58, thigh: 5, shin: 112, upper: 5, fore: 0 }) },
  hinge: { pin: ['ankle', 50, 88], bar: 'hand', ...both({}, { ...stand, upper: 88, fore: 85 }, { torso: -35, thigh: 52, shin: 100, upper: 98, fore: 98 }) },
  row: { pin: ['ankle', 50, 88], bar: 'hand', ...both({ torso: -35, thigh: 55, shin: 100 }, { upper: 92, fore: 92 }, { upper: 165, fore: 75 }) },
  bench: { pin: ['hip', 68, 60], bar: 'hand', prop: 'bench', ...both({ torso: 180, thigh: 42, shin: 92 }, { upper: -90, fore: -90 }, { upper: 55, fore: -90 }) },
  press: { pin: ['ankle', 58, 88], bar: 'hand', ...both(stand, { upper: 60, fore: -82 }, { upper: -88, fore: -90 }) },
  curl: { pin: ['ankle', 55, 88], bar: 'hand', ...both(stand, { upper: 92, fore: 82 }, { upper: 86, fore: -58 }) },
  pushdown: { pin: ['ankle', 50, 88], bar: 'hand', ...both({ ...stand, torso: -82 }, { upper: 92, fore: -35 }, { upper: 90, fore: 80 }) },
  lateral: { pin: ['hip', 60, 50], front: 1, bar: 'hand', ...both({ torso: -90, thigh: 82, shin: 86, thigh2: 98, shin2: 94 }, { upper: 78, fore: 82, upper2: 102, fore2: 98 }, { upper: 0, fore: 2, upper2: 180, fore2: 178 }) },
  jacks: { pin: ['hip', 60, 50], front: 1, ...both({ torso: -90 }, { thigh: 86, shin: 88, thigh2: 94, shin2: 92, upper: 78, fore: 84, upper2: 102, fore2: 96 }, { thigh: 62, shin: 68, thigh2: 118, shin2: 112, upper: -55, fore: -70, upper2: 235, fore2: 250 }) },
  pullup: { pin: ['hand', 62, 8], prop: 'topbar', ...both({ torso: -88, thigh: 72, shin: 165 }, { upper: -88, fore: -90 }, { upper: 40, fore: -95 }) },
  dip: { pin: ['hand', 62, 50], prop: 'dipbar', ...both({ thigh: 65, shin: 165 }, { torso: -85, upper: 90, fore: 90 }, { torso: -72, upper: 165, fore: 62 }) },
  pulldown: { pin: ['hip', 52, 68], bar: 'hand', prop: 'seat', ...both({ torso: -94, thigh: 2, shin: 90 }, { upper: -62, fore: -80 }, { upper: 62, fore: -80 }) },
  pushup: { pin: ['ankle', 22, 87], plant: ['hand', 86, 91.5, 1], ...both({}, { torso: -18, thigh: 162, shin: 162, upper: 88, fore: 90 }, { torso: -7, thigh: 173, shin: 173, upper: 160, fore: 46 }) },
  plank: { pin: ['ankle', 22, 87], ...both({ fore: 0, upper: 90 }, { torso: -7, thigh: 173, shin: 173 }, { torso: -5.5, thigh: 171, shin: 173 }) },
  climber: { pin: ['ankle', 22, 87], ...both({ torso: -18, upper: 88, fore: 90 }, { thigh: 162, shin: 162, foot: 65, thigh2: 35, shin2: 168, foot2: 25 }, { thigh: 35, shin: 168, foot: 25, thigh2: 162, shin2: 162, foot2: 65 }), pinAt: ['shoulder', 86.7, 65.5] },
  lunge: { pin: ['ankle', 66, 88], ...both({ torso: -90, upper: 85, fore: 85 }, { thigh: 62, shin: 88, thigh2: 112, shin2: 116 }, { thigh: 8, shin: 92, thigh2: 98, shin2: 172 }) },
  legpress: { pin: ['hip', 50, 80], bar: 'ankle', prop: 'seat', ...both({ torso: -140, upper: 60, fore: 40, foot: -110 }, { thigh: -75, shin: 15 }, { thigh: -32, shin: -28 }) },
  legext: { pin: ['hip', 46, 64], prop: 'seat', ...both({ torso: -100, thigh: 0, upper: 82, fore: 60 }, { shin: 95, foot: 0 }, { shin: 4, foot: -80 }) },
  legcurl: { pin: ['hip', 46, 64], prop: 'seat', ...both({ torso: -100, thigh: 0, upper: 82, fore: 60 }, { shin: 8, foot: -75 }, { shin: 118, foot: 30 }) },
  bridge: { pin: ['shoulder', 30, 86], plant: ['ankle', 80, 88, -1], ...both({ upper: 4, fore: 4 }, { torso: 180, thigh: -50, shin: 65 }, { torso: 155, thigh: -8, shin: 77 }) },
  calf: { pin: ['toe', 64, 90], ...both({ ...stand, upper: 88, fore: 85 }, { foot: 8 }, { foot: 62 }) },
  crunch: { pin: ['hip', 62, 87], ...both({ thigh: -55, shin: 62 }, { torso: 182, upper: -60, fore: 200 }, { torso: 215, upper: -25, fore: 235 }) },
  legraise: { pin: ['hip', 58, 87], ...both({ torso: 180, upper: 4, fore: 4 }, { thigh: -4, shin: -4, foot: -80 }, { thigh: -82, shin: -84, foot: -150 }) },
  run: { pin: ['hip', 60, 50], dur: 0.9, ...both({ torso: -80 }, { thigh: 35, shin: 105, thigh2: 118, shin2: 185, upper: 135, fore: 40, upper2: 55, fore2: -40 }, { thigh: 118, shin: 185, thigh2: 35, shin2: 105, upper: 55, fore: -40, upper2: 135, fore2: 40 }) },
  walk: { pin: ['hip', 60, 50], dur: 1.5, ...both({ torso: -87 }, { thigh: 68, shin: 80, thigh2: 108, shin2: 118, upper: 108, fore: 90, upper2: 72, fore2: 55 }, { thigh: 108, shin: 118, thigh2: 68, shin2: 80, upper: 72, fore: 55, upper2: 108, fore2: 90 }) },
};
export const ANIMS = Object.keys(A);
export const ANIM_NAMES = { squat: 'Barbell squat', 'squat-free': 'Squat', hinge: 'Hinge', row: 'Row', bench: 'Bench press', press: 'Overhead press', curl: 'Curl', pushdown: 'Pushdown', lateral: 'Side raise', jacks: 'Jumping jack', pullup: 'Pull-up', dip: 'Dip', pulldown: 'Pulldown', pushup: 'Push-up', plank: 'Plank', climber: 'Climber', lunge: 'Lunge', legpress: 'Leg press', legext: 'Leg extension', legcurl: 'Leg curl', bridge: 'Bridge', calf: 'Calf raise', crunch: 'Crunch', legraise: 'Leg raise', run: 'Run', walk: 'Walk' };

const go = ([x, y], deg, len) => [x + Math.cos((deg * Math.PI) / 180) * len, y + Math.sin((deg * Math.PI) / 180) * len];

/** Joint positions at k, from 0 (first pose) to 1 (second pose). */
export function joints(name, k) {
  const d = A[name] || A.squat, p = {};
  for (const key of Object.keys({ ...d.a, ...d.b })) p[key] = d.a[key] + (d.b[key] - d.a[key]) * k;
  const j = { hip: [0, 0] };
  j.shoulder = go(j.hip, p.torso, L.torso);
  j.head = go(j.shoulder, p.torso, 10);
  const limbs = (s) => {
    if (p['thigh' + s] !== undefined) {
      j['knee' + s] = go(j.hip, p['thigh' + s], L.thigh);
      j['ankle' + s] = go(j['knee' + s], p['shin' + s], L.shin);
      const foot = p['foot' + s] ?? (d.front ? (s ? 150 : 30) : Math.max(0, p['shin' + s] - 90) * 0.9);
      j['toe' + s] = go(j['ankle' + s], foot, L.foot);
    }
    if (p['upper' + s] !== undefined) {
      j['elbow' + s] = go(j.shoulder, p['upper' + s], L.upper);
      j['hand' + s] = go(j['elbow' + s], p['fore' + s], L.fore);
    }
  };
  limbs(''); limbs('2');
  const [pin, x, y] = d.pinAt || d.pin, dx = x - j[pin][0], dy = y - j[pin][1];
  for (const n in j) j[n] = [j[n][0] + dx, j[n][1] + dy];
  // Feet swinging past each other never dip through the floor.
  for (const n of ['ankle', 'ankle2', 'toe', 'toe2']) if (j[n]) j[n][1] = Math.min(j[n][1], 91.5);
  // Keep a planted hand or foot on its spot by solving the two-bone limb.
  if (d.plant) {
    const [end, tx, ty, bend] = d.plant, hand = end === 'hand';
    const [root, mid, l1, l2] = hand ? ['shoulder', 'elbow', L.upper, L.fore] : ['hip', 'knee', L.thigh, L.shin];
    const ux = tx - j[root][0], uy = ty - j[root][1], r = Math.min(l1 + l2 - 0.01, Math.hypot(ux, uy));
    const a = Math.atan2(uy, ux) + bend * Math.acos((l1 * l1 + r * r - l2 * l2) / (2 * l1 * r));
    j[mid] = go(j[root], (a * 180) / Math.PI, l1);
    j[end] = [tx, ty];
    if (!hand) j.toe = [tx + L.foot, ty + 2];
  }
  return j;
}

const N = 10; // samples each way
const PROPS = {
  bench: '<path d="M26 66H76M34 66V92M66 66V92"/>', topbar: '<path d="M40 8H84"/>',
  dipbar: '<path d="M46 50H80M76 50V92"/>', seat: '<path d="M34 72H58M46 72V92"/>',
};
export function figure(name, { still = false } = {}) {
  const d = A[name] || A.squat, dur = d.dur || 2.4, f = (n) => n.toFixed(1);
  // Ease in and out within each half, then mirror back.
  const frames = still ? [joints(name, 0.5)]
    : Array.from({ length: 2 * N + 1 }, (_, i) => joints(name, (1 - Math.cos((i / N) * Math.PI)) / 2));
  const line = (keys, cls) => {
    const v = frames.map((j) => keys.map((k) => j[k].map(f).join(',')).join(' '));
    return `<polyline class="${cls}" points="${v[0]}">${still ? '' : `<animate attributeName="points" dur="${dur}s" repeatCount="indefinite" values="${v.join(';')}"/>`}</polyline>`;
  };
  const dot = (key, r, cls) => {
    const an = (attr, i) => (still ? '' : `<animate attributeName="${attr}" dur="${dur}s" repeatCount="indefinite" values="${frames.map((j) => f(j[key][i])).join(';')}"/>`);
    return `<circle class="${cls}" r="${r}" cx="${f(frames[0][key][0])}" cy="${f(frames[0][key][1])}">${an('cx', 0)}${an('cy', 1)}</circle>`;
  };
  const j0 = frames[0], legs = (s) => ['hip', 'knee' + s, 'ankle' + s, 'toe' + s], arm = (s) => ['shoulder', 'elbow' + s, 'hand' + s];
  const far = d.front ? 'fig' : 'fig far';
  return `<svg class="figure" viewBox="6 -16 108 112" aria-hidden="true"><g class="prop"><path d="M12 92H108"/>${PROPS[d.prop] || ''}</g>`
    + (j0.knee2 ? line(legs('2'), far) : '') + (j0.elbow2 ? line(arm('2'), far) : '')
    + line(legs(''), 'fig') + line(['hip', 'shoulder'], 'fig') + dot('head', 6.5, 'head')
    + line(arm(''), 'fig arm')
    + (d.bar ? dot(d.bar, d.front ? 4 : 7, 'plate') + (d.front ? dot(d.bar + '2', 4, 'plate') : '') : '') + '</svg>';
}

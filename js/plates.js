// What to put on the bar, and the lighter sets before a heavy one. Numbers here are in the unit you see, kg or lb.
export const KIT = {
  kg: { bars: [10, 15, 20, 25], plates: [25, 20, 15, 10, 5, 2.5, 1.25], bar: 20, trap: 25 },
  lb: { bars: [25, 35, 45, 55], plates: [55, 45, 35, 25, 10, 5, 2.5], bar: 45, trap: 55 },
};
const BARBELL = new Set(['squat', 'bench', 'press', 'hinge', 'row', 'thrust-bar', 'trapbar', 'inclinebench']);
const BIG = new Set(['bench-db', 'inclinebench-db', 'dbpress', 'chestpress', 'legpress', 'pulldown', 'cablerow', 'chestrow', 'goblet', 'hinge-db', 'lunge', 'splitsquat', 'revlunge-db', 'sidelunge-db']);
export const onBar = (anim) => BARBELL.has(anim);
/** Lifts worth warming up for. Small ones, like curls, aren't. */
export const warms = (anim) => onBar(anim) || BIG.has(anim);

const barName = (anim) => (anim === 'trapbar' ? 'trap' : 'bar');
/** The bar and plates for an exercise: yours if you've said, or the usual ones in a gym. */
export function kitFor(kit, unit, anim) { const k = KIT[unit], mine = kit?.[unit] || {}, n = barName(anim); return { name: n, bar: mine[n] ?? k[n], plates: mine.plates ?? (unit === 'lb' ? k.plates.slice(1) : k.plates) }; }
/** Saved choices, with anything that isn't a real bar or plate left out. */
export function cleanKit(kit) {
  const out = {};
  for (const u of ['kg', 'lb']) {
    const k = kit?.[u], o = {};
    if (!k || typeof k !== 'object') continue;
    for (const n of ['bar', 'trap']) if (KIT[u].bars.includes(k[n])) o[n] = k[n];
    const plates = Array.isArray(k.plates) ? KIT[u].plates.filter((p) => k.plates.includes(p)) : [];
    if (plates.length) o.plates = plates;
    if (Object.keys(o).length) out[u] = o;
  }
  return Object.keys(out).length ? out : null;
}

const Q = 4; // quarter units, so 1.25 is a whole number
/** The fewest plates for a total that counts the bar: { side: [20, 5], total, exact }. The closest there is if it can't be made. Null if it's less than the bar. */
export function load(total, { bar, plates }) {
  const want = ((Math.round(total * 100) / 100 - bar) / 2) * Q;
  if (want < -1e-6) return null;
  const top = Math.ceil(want) + plates[0] * Q, sizes = plates.map((p) => p * Q), few = new Array(top + 1).fill(Infinity);
  few[0] = 0;
  for (let s = 1; s <= top; s++) for (const p of sizes) if (p <= s && few[s - p] + 1 < few[s]) few[s] = few[s - p] + 1;
  let at = 0;
  for (let s = 0; s <= top; s++) if (few[s] < Infinity && Math.abs(s - want) < Math.abs(at - want) - 1e-9) at = s;
  const side = [];
  for (let s = at; s > 0;) { const p = sizes.find((x) => x <= s && few[s - x] === few[s] - 1); side.push(p / Q); s -= p; }
  return { side, total: bar + (2 * at) / Q, exact: Math.abs(at - want) < 0.02 };
}

/** Lighter sets before lifting `total`: [{ w, r, load }]. Few, and never tiring. Empty if it's light already. `kit` only for lifts with a bar. */
export function warmUps(total, unit, kit = null) {
  const out = [], light = unit === 'lb' ? 20 : 10, gap = unit === 'lb' ? 5 : 2.5;
  // A heavy lift doesn't need the smallest plates while you're warming up.
  const easy = kit?.plates.filter((p) => p >= gap), use = kit && total >= kit.bar * 2.5 && easy.length ? { ...kit, plates: easy } : kit;
  const near = (v) => { if (kit) return load(Math.max(v, kit.bar), use); const step = v >= 2 * light ? gap : unit === 'lb' ? 2.5 : 1; return { total: Math.round(v / step) * step }; };
  const plan = !kit ? (total < light ? [[0.5, 10]] : [[0.5, 8], [0.7, 5], [0.85, 2]]) : total > kit.bar * 6 ? [[0, 10], [0.4, 5], [0.6, 3], [0.75, 2], [0.88, 1]] : [[0, 10], [0.5, 5], [0.7, 3], [0.85, 2]];
  for (const [part, r] of plan) {
    const l = near(part * total), last = out.at(-1)?.w ?? 0;
    if (l.total > 0 && l.total >= last + (total < light ? 0.5 : gap) && l.total <= total * 0.93) out.push({ w: l.total, r, load: kit ? l : null });
  }
  return out;
}

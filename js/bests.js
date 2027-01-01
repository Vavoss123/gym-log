// Personal bests, and what to lift next. Pure maths; weights are in kg, whatever unit is shown.
import { cardio, fromWeight, oneRepMax, toWeight } from './calc.js';

const DAY = 86400000, EPS = 0.01;
const lifted = (sets) => sets.filter((s) => s.w > 0 && s.r > 0);
const top = (l, f) => l.reduce((a, b) => (!a || f(b) > f(a) ? b : a), null);
const most = (sets) => Math.max(0, ...sets.map((s) => s.r || 0));
/** An exercise that was switched from reps to seconds starts a new record. */
export const keyFor = (i) => `${i.exId}:${i.mode}`;

/** The best so far with some more sets counted in: { w, wr, wt } heaviest set and its day, e strongest (estimated one-rep max), r most reps or seconds, d furthest. */
export function grow(best, sets, mode, t = 0) {
  const b = { w: 0, wr: 0, wt: 0, e: 0, r: 0, rt: 0, d: 0, dt: 0, ...best };
  if (mode === 'cardio') {
    const c = cardio(sets);
    if (c.d > b.d) { b.d = c.d; b.dt = t; }
    if (c.r > b.r) { b.r = c.r; b.rt = t; }
    return b;
  }
  for (const s of lifted(sets)) {
    if (s.w > b.w + EPS || (s.w > b.w - EPS && s.r > b.wr)) { b.w = Math.max(b.w, s.w); b.wr = s.r; b.wt = t; }
    b.e = Math.max(b.e, oneRepMax(s.w, s.r));
  }
  if (most(sets) > b.r) { b.r = most(sets); b.rt = t; }
  return b;
}
/** What these sets beat, or null. The first time you do something isn't a record. */
export function record(best, sets, mode) {
  if (!best) return null;
  if (mode === 'cardio') {
    const c = cardio(sets);
    if (c.d && best.d) return c.d > best.d + 10 ? { kind: 'far', d: c.d, was: best.d } : null;
    return !c.d && best.r && c.r > best.r ? { kind: 'long', r: c.r, was: best.r } : null;
  }
  const l = mode === 'weight' ? lifted(sets) : [];
  if (l.length) {
    if (!best.w) return null;
    const heavy = top(l, (s) => s.w + s.r / 1e6), strong = top(l, (s) => oneRepMax(s.w, s.r));
    if (heavy.w > best.w + EPS) return { kind: 'weight', w: heavy.w, r: heavy.r, was: best.w };
    return oneRepMax(strong.w, strong.r) > best.e * 1.001 ? { kind: 'reps', w: strong.w, r: strong.r } : null;
  }
  return !best.w && best.r && most(sets) > best.r ? { kind: mode === 'time' ? 'time' : 'count', r: most(sets), was: best.r } : null;
}
/** Goes through your history in order. `best` is where each exercise stands now; `won` lists the records set in each session. */
export function records(sessions) {
  const best = new Map(), won = new Map();
  for (const s of [...sessions].sort((a, b) => a.t - b.t)) {
    const by = new Map();
    for (const i of s.items) { const k = keyFor(i); by.set(k, { ...i, sets: [...(by.get(k)?.sets || []), ...i.sets] }); }
    for (const [k, i] of by) {
      const r = record(best.get(k), i.sets, i.mode);
      if (r) won.set(s.id, [...(won.get(s.id) || []), { exId: i.exId, name: i.name, ...r }]);
      if (i.sets.length) best.set(k, grow(best.get(k), i.sets, i.mode, s.t));
    }
  }
  return { best, won };
}

const LEGS = new Set(['squat', 'goblet', 'hinge', 'legpress', 'bridge', 'thrust-bar', 'trapbar', 'hacksquat', 'calfpress']);
/** The next jump in weight that makes sense: bigger for heavy leg lifts, small for light ones. */
const stepFor = (n, anim, unit) => (unit === 'lb' ? (LEGS.has(anim) && n >= 110 ? 10 : n >= 45 ? 5 : 2.5) : LEGS.has(anim) && n >= 50 ? 5 : n >= 20 ? 2.5 : 1);
/**
 * What to lift today. past: [{ t, sets }] for this exercise, newest first. target and sets are today's plan.
 * up: every rep done, so go heavier. stay: some reps missed. sets: too few sets to tell.
 * stuck: three tries at this weight. back: a month or more off. Null with no history, or if you've already planned to go heavier.
 */
export function advise(past, { target, sets, targetW = null, anim, unit = 'kg', now }) {
  const real = past.map((p) => ({ t: p.t, sets: lifted(p.sets) })).filter((p) => p.sets.length);
  if (!real.length) return null;
  const peak = (p) => Math.max(...p.sets.map((s) => s.w)), w = peak(real[0]);
  if (targetW > w + EPS) return null;
  const n = toWeight(w, unit), step = stepFor(n, anim, unit), done = (p) => p.sets.filter((s) => s.w > w - EPS), hit = (p) => done(p).every((s) => s.r >= target);
  const less = Math.min(Math.round((n * 0.9) / step) * step, n - step), lighter = less > 0 ? fromWeight(less, unit) : null;
  const weeks = Math.floor((now - real[0].t) / (7 * DAY));
  if (weeks >= 4 && lighter) return { kind: 'back', w: lighter, weeks };
  if (hit(real[0])) return done(real[0]).length >= Math.min(sets, 3) ? { kind: 'up', w: fromWeight(Math.round((n + step) * 2) / 2, unit), from: w } : { kind: 'sets', w };
  let tries = 0;
  while (tries < real.length && Math.abs(peak(real[tries]) - w) < EPS && !hit(real[tries])) tries++;
  return tries >= 3 && lighter ? { kind: 'stuck', w: lighter, tries, from: w } : { kind: 'stay', w };
}

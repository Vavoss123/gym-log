// How strength, endurance and cardio have moved since you started, in percent. Pure maths.
import { cardio, oneRepMax, runMet } from './calc.js';
import { keyFor } from './bests.js';
import { keyOf } from './schedule.js';

const RECENT = 28 * 86400000;
const top = (l) => Math.max(0, ...l);
/**
 * One line from many things. entries: [{ t, key, v }], where a bigger v is better and v is only compared within its key.
 * Each key counts by its best of the last four weeks you did it, so an easy day doesn't pull it down.
 * A new key joins at the level you're at, and one you've stopped keeps its last level, so changing exercises doesn't move the line.
 */
export function trend(entries) {
  const by = new Map(), out = [], days = new Map();
  for (const e of [...entries].sort((a, b) => a.t - b.t)) if (e.v > 0) { const k = keyOf(new Date(e.t)); days.set(k, [...(days.get(k) || []), e]); }
  let now = 1;
  for (const day of days.values()) {
    for (const e of day) if (!by.has(e.key)) by.set(e.key, { from: now, first: top(day.filter((x) => x.key === e.key).map((x) => x.v)), log: [] });
    for (const e of day) { const k = by.get(e.key); k.log = [...k.log.filter((x) => x.t > e.t - RECENT), e]; k.v = top(k.log.map((x) => x.v)); }
    now = Math.exp([...by.values()].reduce((n, k) => n + Math.log((k.from * k.v) / k.first), 0) / by.size);
    out.push({ t: day.at(-1).t, v: (now - 1) * 100 });
  }
  return out;
}

const each = (sessions, pick) => sessions.flatMap((s) => s.items.map((i) => ({ t: s.t, key: keyFor(i), v: pick(i) })));
/** The most you could lift once, estimated from every weighted lift. */
export const strength = (sessions) => trend(each(sessions, (i) => (i.mode === 'weight' ? top(i.sets.map((s) => oneRepMax(s.w, s.r))) : 0)));
/** Most reps and longest holds in exercises without weights. */
export const endurance = (sessions) => trend(each(sessions, (i) => (i.mode === 'reps' || i.mode === 'time' ? top(i.sets.map((s) => s.r || 0)) : 0)));

/** About how long 5 km would take at the effort of this run, in ms. Uphill counts as further. Null for anything under 1 km, which says little. */
export function fiveK(m, ms, incline = 0) {
  if (!(m >= 1000) || !(ms > 0)) return null;
  const flat = (m * runMet(m, ms, incline)) / runMet(m, ms);
  return ms * (5000 / flat) ** 1.06;
}
/** Cardio from runs and from cardio in workouts: { points, five } where five is your recent 5 km time in ms, or null if you haven't run. animOf(exId) gives an exercise's figure. */
export function cardioTrend({ runs, sessions }, animOf) {
  const all = runs.map((r) => ({ t: r.t, key: 'run', five: fiveK(r.m, r.ms, r.incline) }));
  for (const s of sessions) for (const i of s.items) if (i.mode === 'cardio') {
    const key = ['run', 'treadmill'].includes(animOf(i.exId)) ? 'run' : i.exId;
    for (const x of i.sets) all.push({ t: s.t, key, five: fiveK(x.d, (x.r || 0) * 1000, x.g) });
  }
  const good = all.filter((x) => x.five), ran = good.filter((x) => x.key === 'run'), last = Math.max(...ran.map((x) => x.t));
  return { points: trend(good.map(({ t, key, five }) => ({ t, key, v: 1 / five }))), five: ran.length ? Math.min(...ran.filter((x) => x.t > last - RECENT).map((x) => x.five)) : null };
}

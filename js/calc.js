// Pure maths: calories, timers, lifts, units. Storage units are kg, metres, ms.
import { left, paired, removeItem } from './superset.js';

export const LB = 0.45359237, MILE = 1609.344;
export const EFFORT = {
  light: { label: 'Light', met: 3.5 },
  moderate: { label: 'Moderate', met: 5 },
  hard: { label: 'Hard', met: 6 },
};

/** Resting kcal per day (Mifflin-St Jeor). Null without height and weight. */
export function restingPerDay({ kg, heightCm, age, sex }) {
  if (!kg || !heightCm) return null;
  const s = sex === 'male' ? 5 : sex === 'female' ? -161 : -78;
  return Math.max(500, 10 * kg + 6.25 * heightCm - 5 * (age || 30) + s);
}
export function calories(body, met, ms) {
  const r = restingPerDay(body);
  return r === null ? null : (met * r * Math.max(0, ms)) / 86400000;
}
/** Energy cost of covering `m` metres in `ms`, with the treadmill's incline in percent (ACSM equations). */
export function runMet(m, ms, incline = 0) {
  if (!m || !ms) return 8;
  const v = m / (ms / 60000), walk = v < 120;
  const vo2 = (walk ? 0.1 : 0.2) * v + (walk ? 1.8 : 0.9) * v * (incline / 100) + 3.5;
  return Math.min(23, vo2 / 3.5);
}

// Timers: always worked out from timestamps, so sleep and reloads can't skew them.
export const elapsed = (a, now) => Math.max(0, (a.pausedAt ?? now) - a.startedAt - a.pausedMs);
export const remaining = (a, now) => (a.cd ? a.cd.endsAt - (a.pausedAt ?? now) : 0);
export function pause(a, now) { if (a.pausedAt == null) a.pausedAt = now; }
export function resume(a, now) {
  if (a.pausedAt == null) return;
  const gap = now - a.pausedAt;
  a.pausedMs += gap;
  if (a.cd) a.cd.endsAt += gap;
  a.pausedAt = null;
}

/** Changes the break after each set for some exercises of a running workout, and the break counting down if it belongs to one of them. */
export function setBreaks(a, which, sec, now) {
  const cd = a.cd, hit = cd?.kind === 'break' && which.includes(cd.ei), by = hit ? (sec - a.items[cd.ei].rest) * 1000 : 0;
  for (const n of which) a.items[n].rest = sec;
  if (!hit) return;
  cd.endsAt += by; cd.total = Math.max(1000, cd.total + by);
  if (!sec || remaining(a, now) <= 0) a.cd = null;
}

// Changing the exercises of a running workout. `item` comes without its sets. One in a superset stays in it.
const blanks = (n) => Array.from({ length: n }, () => ({ w: null, r: null, done: false }));
export const addItem = (a, item, sets) => a.items.push({ ...item, sets: blanks(sets) }) - 1;
/** Puts another exercise in place of number n and returns where it is. Sets already done stay with the old one. */
export function swapItem(a, n, item, sets) {
  const old = a.items[n], done = old.sets.filter((s) => s.done), next = { ...item, sets: blanks(sets ?? Math.max(1, old.sets.length - done.length)) };
  if (a.cd?.kind === 'work' && a.cd.ei === n) a.cd = null;
  const pair = paired(a.items, n);
  delete old.skip;
  if (!done.length) { a.items[n] = { ...next, ...(old.join && { join: true }), ...(pair && { rest: old.rest }) }; return n; }
  old.sets = done;
  if (pair) { next.join = true; next.rest = old.rest; }
  a.items.splice(n + 1, 0, next);
  if (a.cd?.ei > n) a.cd.ei++;
  return n + 1;
}
/** Skips what's left of an exercise, or puts it back. Sets already done stay either way. */
export function skipItem(a, n) {
  const i = a.items[n];
  if (i.skip) { delete i.skip; return false; }
  i.skip = true;
  if (a.cd && ((a.cd.kind === 'work' && a.cd.ei === n) || !a.items.some(left))) a.cd = null;
  return true;
}
/** Takes out what's left of an exercise. Sets already done stay. */
export function dropItem(a, n) {
  const done = a.items[n].sets.filter((s) => s.done);
  if (a.cd?.ei === n && (a.cd.kind === 'work' || !done.length)) a.cd = null;
  if (done.length) { a.items[n].sets = done; return; }
  removeItem(a.items, n);
  if (a.cd?.ei > n) a.cd.ei--;
}

/** Body measurements, kept in cm. */
export const PARTS = { waist: 'Waist', hips: 'Hips', chest: 'Chest', arm: 'Upper arm', thigh: 'Thigh', calf: 'Calf' };

/** Epley estimate. */
export const oneRepMax = (w, r) => (!w || !r ? 0 : r === 1 ? w : w * (1 + r / 30));

/** Heaviest set, then most reps. */
export const bestSet = (sets) => sets.reduce((a, b) => (!a || (b.w || 0) > (a.w || 0) || ((b.w || 0) === (a.w || 0) && (b.r || 0) > (a.r || 0)) ? b : a), null);
/** How today's best set compares with last time's: { w, r } differences. Reps only count at the same weight. */
export function change(now, before) {
  const a = bestSet(now), b = bestSet(before);
  if (!a || !b) return null;
  const w = (a.w || 0) - (b.w || 0);
  return Math.abs(w) > 0.01 ? { w, r: 0 } : { w: 0, r: (a.r || 0) - (b.r || 0) };
}

/** Total seconds and metres over some cardio sets. */
export const cardio = (sets) => sets.reduce((a, s) => ({ r: a.r + (s.r || 0), d: a.d + (s.d || 0) }), { r: 0, d: 0 });

/** One point per session for an exercise. */
export function liftSeries(sessions, exId) {
  const out = [];
  for (const s of sessions) {
    const sets = s.items.filter((i) => i.exId === exId).flatMap((i) => i.sets);
    if (!sets.length) continue;
    const all = cardio(sets);
    out.push({
      t: s.t,
      weight: Math.max(0, ...sets.map((x) => x.w || 0)),
      e1rm: Math.max(0, ...sets.map((x) => oneRepMax(x.w, x.r))),
      reps: Math.max(0, ...sets.map((x) => x.r || 0)),
      time: all.r, dist: all.d,
    });
  }
  return out.sort((a, b) => a.t - b.t);
}

export function parseNum(s) {
  const t = String(s ?? '').trim().replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : null;
}
/** "25", "25:30", "25.30" or "1:05:00" to ms. A bare number is minutes. */
export function parseDuration(s) {
  const parts = String(s ?? '').trim().replace(/^(\d+)[.,]([0-5]\d)$/, '$1:$2').split(':').map(parseNum);
  if (!parts.length || parts.length > 3 || parts.includes(null)) return null;
  const sec = parts.length === 1 ? parts[0] * 60 : parts.reduce((a, b) => a * 60 + b, 0);
  return sec > 0 ? Math.round(sec * 1000) : null;
}
/** Typed minutes and seconds to seconds. 0 means no break. Null if it isn't a time of up to 15 minutes. */
export function breakSec(min, sec) {
  const [m, s] = [min, sec].map((v) => (String(v ?? '').trim() ? parseNum(v) : 0)), t = m * 60 + s;
  return m === null || s === null || t > 900 || !(String(min ?? '') + String(sec ?? '')).trim() ? null : Math.round(t);
}
const trim = (n, d) => String(Number(n.toFixed(d)));
export const toWeight = (kg, u) => (u === 'lb' ? kg / LB : kg);
export const fromWeight = (n, u) => (u === 'lb' ? n * LB : n);
export const fmtWeight = (kg, u) => trim(toWeight(kg, u), 1);
export const toDist = (m, u) => m / (u === 'mi' ? MILE : 1000);
export const fromDist = (n, u) => n * (u === 'mi' ? MILE : 1000);
export const fmtDist = (m, u) => trim(toDist(m, u), 2);
/** Seconds per km or mile. */
export const pace = (m, ms, u) => ms / 1000 / toDist(m, u);
export function clock(ms, up = false) {
  const s = Math.max(0, (up ? Math.ceil : Math.floor)(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
}

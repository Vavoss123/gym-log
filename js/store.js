// Saved data. Everything read back (storage or a backup file) goes through sanitizeState.
import { EXERCISES, MODES, starterWorkouts } from './data.js';
import { ANIMS } from './figures.js';
import { EFFORT } from './calc.js';

export const KEY = 'gym.v1';
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const arr = (v, max) => (Array.isArray(v) ? v.slice(0, max).filter((x) => x && typeof x === 'object') : []);
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v, lo, hi, d = null) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const int = (v, lo, hi, d) => Math.round(num(v, lo, hi, d));
const id = (v) => (typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : newId());
const pick = (v, obj, d) => (typeof v === 'string' && Object.hasOwn(obj, v) ? v : d);
const T = 8.64e15;

export function safeUrl(v) {
  const s = str(v, 500).trim();
  if (!s) return '';
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(s) ? s : 'https://' + s);
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.includes('.') ? u.href : '';
  } catch { return ''; }
}
export const cleanExercise = (e) => ({ id: id(e.id), name: str(e.name, 60).trim() || 'Exercise', anim: ANIMS.includes(e.anim) ? e.anim : 'squat', mode: pick(e.mode, MODES, 'reps') });
export const cleanItem = (i) => ({ exId: id(i.exId), sets: int(i.sets, 1, 20, 3), reps: int(i.reps, 1, 3600, 10), rest: int(i.rest, 0, 900, 90), video: safeUrl(i.video) });
export const cleanWorkout = (w) => ({ id: id(w.id), name: str(w.name, 60).trim() || 'Workout', effort: pick(w.effort, EFFORT, 'moderate'), video: safeUrl(w.video), items: arr(w.items, 40).map(cleanItem) });

function cleanActive(a) {
  if (!a || typeof a !== 'object' || !['workout', 'run'].includes(a.type) || num(a.startedAt, 0, T) === null) return null;
  const cd = a.cd && num(a.cd.endsAt, 0, T) !== null
    ? { kind: a.cd.kind === 'work' ? 'work' : 'break', endsAt: a.cd.endsAt, total: num(a.cd.total, 1000, 3.6e6, 60000), ei: int(a.cd.ei, 0, 99, 0), si: int(a.cd.si, 0, 99, 0) } : null;
  const items = arr(a.items, 40).map((i) => ({ ...cleanExercise({ ...i, id: i.exId }), exId: id(i.exId), rest: int(i.rest, 0, 900, 90), target: int(i.target, 1, 3600, 10), video: safeUrl(i.video), sets: arr(i.sets, 20).map((s) => ({ w: num(s.w, 0, 2000), r: num(s.r, 0, 10000), done: s.done === true })) }));
  if (cd?.kind === 'work' && !items[cd.ei]?.sets[cd.si]) return null;
  return { type: a.type, name: str(a.name, 60), effort: pick(a.effort, EFFORT, 'moderate'), startedAt: a.startedAt, pausedAt: num(a.pausedAt, 0, T), pausedMs: num(a.pausedMs, 0, T, 0), cd, items };
}

export function sanitizeState(s) {
  s = s && typeof s === 'object' ? s : {};
  const p = s.profile || {}, u = s.units || {};
  const exercises = arr(s.exercises, 500).map(cleanExercise).filter((e) => !EXERCISES.some((b) => b.id === e.id));
  const known = new Set([...EXERCISES, ...exercises].map((e) => e.id));
  return {
    profile: { heightCm: num(p.heightCm, 50, 280), age: num(p.age, 5, 120), sex: pick(p.sex, { male: 1, female: 1 }, '') },
    units: { weight: u.weight === 'lb' ? 'lb' : 'kg', dist: u.dist === 'mi' ? 'mi' : 'km' },
    weights: arr(s.weights, 20000).filter((w) => num(w.kg, 1, 700) !== null && num(w.t, 0, T) !== null).map((w) => ({ id: id(w.id), t: w.t, kg: num(w.kg, 1, 700) })),
    exercises,
    workouts: Array.isArray(s.workouts) ? arr(s.workouts, 500).map(cleanWorkout).map((w) => ({ ...w, items: w.items.filter((i) => known.has(i.exId)) })) : starterWorkouts(),
    sessions: arr(s.sessions, 20000).filter((x) => num(x.t, 0, T) !== null).map((x) => ({
      id: id(x.id), t: x.t, name: str(x.name, 60) || 'Workout', ms: num(x.ms, 0, 8.64e7, 0), kcal: num(x.kcal, 0, 50000),
      items: arr(x.items, 40).map((i) => ({ exId: id(i.exId), name: str(i.name, 60) || 'Exercise', mode: pick(i.mode, MODES, 'reps'), sets: arr(i.sets, 20).map((q) => ({ w: num(q.w, 0, 2000), r: num(q.r, 0, 10000) })) })),
    })),
    runs: arr(s.runs, 20000).filter((r) => num(r.t, 0, T) !== null && r.m > 0 && r.ms > 0).map((r) => ({ id: id(r.id), t: r.t, ms: num(r.ms, 1, 8.64e7), m: num(r.m, 1, 1e6), kcal: num(r.kcal, 0, 50000) })),
    active: cleanActive(s.active),
  };
}

/** Returns { state, damaged }. Unreadable data is set aside, never thrown away. */
export function load(storage) {
  const raw = storage.getItem(KEY);
  if (raw === null) return { state: sanitizeState({}), damaged: false };
  try { return { state: sanitizeState(JSON.parse(raw)), damaged: false }; } catch {
    try { storage.setItem(KEY + '.damaged', raw); } catch { /* storage full */ }
    return { state: sanitizeState({}), damaged: true };
  }
}
export function save(storage, state) {
  try { storage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}
export const latestKg = (s) => s.weights.reduce((a, b) => (!a || b.t >= a.t ? b : a), null)?.kg ?? null;

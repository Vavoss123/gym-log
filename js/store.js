// Saved data. Everything read back (storage or a backup file) goes through sanitizeState.
import { COLORS, EXERCISES, LIB, MODES, starterWorkouts } from './data.js';
import { ANIMS } from './figures.js';
import { EFFORT, PARTS } from './calc.js';
import { cleanMusic } from './music.js';
import { cleanKit } from './plates.js';
import { cleanTaken } from './doses.js';
import { isKey, isTime } from './schedule.js';
import { tidy } from './superset.js';
import { isRoute } from './track.js';

export const KEY = 'gym.v1';
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const arr = (v, max) => (Array.isArray(v) ? v.slice(0, max).filter((x) => x && typeof x === 'object') : []);
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v, lo, hi, d = null) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const int = (v, lo, hi, d) => Math.round(num(v, lo, hi, d));
const id = (v) => (typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : newId());
const pick = (v, obj, d) => (typeof v === 'string' && Object.hasOwn(obj, v) ? v : d);
const T = 8.64e15;
/** A note, only if there is one. Spread into the thing it belongs to. */
const spot = (p) => (p && num(p.lat, -90, 90) !== null && num(p.lon, -180, 180) !== null && num(p.t, 0, T) !== null ? { lat: num(p.lat, -90, 90), lon: num(p.lon, -180, 180), t: p.t } : null);
/** A run being measured. It carries on from where it was last counted. */
function cleanTrack(t) {
  if (!t || typeof t !== 'object') return {};
  const at = spot(t.at), pts = (Array.isArray(t.pts) ? t.pts : []).slice(0, 50000).filter((p) => Array.isArray(p) && p.slice(0, 4).filter(Number.isFinite).length === 4 && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180).map((p) => [...p.slice(0, 4), num(p[4], -500, 9000)]);
  return { track: { m: num(t.m, 0, 1e6, 0), at, raw: at, est: at && { ...at, v: 100 }, alt: null, ...(num(t.sure, 2, 30) && { sure: num(t.sure, 2, 30) }), ...(num(t.seen, 0, T) && { seen: t.seen }), pts } };
}
const goal = (v) => (num(v, 0, 1e6) >= 100 ? { goal: num(v, 100, 1e6) } : {});
const secs = (v) => (Array.isArray(v) ? v : []).slice(0, 1000).filter((n) => num(n, 0, 86400) > 0).map(Math.round);
/** Pace and height along a run, in equal parts. */
function cleanProf(p) {
  const d = num(p?.d, 50, 50000), s = secs(p?.s).slice(0, 60);
  if (!d || s.length < 2 || s.length !== p.s.length) return {};
  return { prof: { d, s, ...(Array.isArray(p.h) && p.h.length === s.length + 1 && p.h.every(Number.isFinite) && { h: p.h.map((n) => num(n, -9000, 9000)) }) } };
}
function gpsDetails(r) {
  const s = r.splits && typeof r.splits === 'object' ? { km: secs(r.splits.km), mi: secs(r.splits.mi) } : null;
  return { ...(isRoute(r.route) && { route: r.route }), ...(s?.km.length && { splits: s }), ...cleanProf(r.prof), ...(num(r.up, 0, 2e4) !== null && { up: int(r.up, 0, 2e4), down: int(r.down, 0, 2e4, 0) }) };
}
const memo = (v) => { const note = str(v, 1000).trim(); return note ? { note } : {}; };
/** One logged set: weight and reps, or seconds with distance and incline for cardio. */
const cleanSet = (s) => ({ w: num(s.w, 0, 2000), r: num(s.r, 0, 14400), ...(num(s.d, 0, 2e5) > 0 && { d: num(s.d, 0, 2e5) }), ...(num(s.g, 0, 40) > 0 && { g: num(s.g, 0, 40) }) });

export function safeUrl(v) {
  const s = str(v, 500).trim();
  if (!s) return '';
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(s) ? s : 'https://' + s);
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.includes('.') ? u.href : '';
  } catch { return ''; }
}
export const cleanExercise = (e) => ({ id: id(e.id), name: str(e.name, 60).trim() || 'Exercise', anim: ANIMS.includes(e.anim) ? e.anim : 'squat', mode: pick(e.mode, MODES, 'reps') });
/** The low end of a rep range such as 8 to 12. Spread next to its top. */
const range = (low, top) => (low && num(low, 1, 14400) === low && Math.round(low) < top ? { low: int(low, 1, 14400) } : {});
export const cleanItem = (i) => ({ exId: id(i.exId), sets: int(i.sets, 1, 20, 3), reps: int(i.reps, 1, 14400, 10), ...range(i.low, int(i.reps, 1, 14400, 10)), rest: int(i.rest, 0, 900, 90), weight: num(i.weight, 0, 2000) || null, video: safeUrl(i.video), ...memo(i.note), ...(i.join === true && { join: true }) });
/** Workouts saved before colours existed get a steady one from their id. */
const colorOf = (w) => LIB[w.id]?.color ?? [...String(w.id)].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length;
export const cleanWorkout = (w) => ({ id: id(w.id), color: int(w.color, 0, COLORS.length - 1, colorOf(w)), name: str(w.name, 60).trim() || 'Workout', effort: pick(w.effort, EFFORT, 'moderate'), video: safeUrl(w.video), ...memo(w.note), items: tidy(arr(w.items, 40).map(cleanItem)) });

const cleanPlan = (p, ok) => {
  const days = arr(p.days, 50).filter((d) => ok(d.wid)).map((d) => ({ dow: int(d.dow, 0, 6, 0), time: isTime(d.time) ? d.time : '18:00', wid: d.wid }));
  const weeks = int(p.weeks, 1, 52, 8);
  return { id: id(p.id), name: str(p.name, 60).trim() || 'My plan', weeks, ...(p.at > 1 && p.at <= weeks && { at: Math.round(p.at) }), ...(cleanMusic(p.music) && { music: cleanMusic(p.music) }), days: days.filter((d, n) => days.findIndex((x) => x.dow === d.dow) === n).sort((a, b) => a.dow - b.dow) };
};
function cleanActive(a) {
  if (!a || typeof a !== 'object' || !['workout', 'run'].includes(a.type) || num(a.startedAt, 0, T) === null) return null;
  const cd = a.cd && num(a.cd.endsAt, 0, T) !== null
    ? { kind: a.cd.kind === 'work' ? 'work' : 'break', endsAt: a.cd.endsAt, total: num(a.cd.total, 1000, 1.44e7, 60000), ei: int(a.cd.ei, 0, 99, 0), si: int(a.cd.si, 0, 99, 0) } : null;
  const items = tidy(arr(a.items, 40).map((i) => [i, cleanExercise({ ...i, id: i.exId }), arr(i.sets, 20)]).map(([i, e, sets]) => ({ ...e, exId: e.id, rest: int(i.rest, 0, 900, 90), target: int(i.target, 1, 14400, 10), ...range(i.low, int(i.target, 1, 14400, 10)), targetW: num(i.targetW, 0, 2000), video: safeUrl(i.video), ...memo(i.note), ...(i.join === true && { join: true }), ...(i.skip === true && { skip: true }), ...(Array.isArray(i.warm) && { warm: i.warm.slice(0, 5).map((x) => x === true) }), sets: (sets.length ? sets : [{}]).map((s) => ({ ...cleanSet(s), done: s.done === true })) })));
  if (cd?.kind === 'work' && !items[cd.ei]?.sets[cd.si]) return null;
  return { type: a.type, wid: str(a.wid, 40), color: int(a.color, 0, COLORS.length - 1, 4), name: str(a.name, 60), effort: pick(a.effort, EFFORT, 'moderate'), startedAt: a.startedAt, pausedAt: num(a.pausedAt, 0, T), pausedMs: num(a.pausedMs, 0, T, 0), cd, items, ...(a.type === 'run' && (a.place === 'treadmill' ? { place: a.place } : { ...goal(a.goal), ...(a.hit === true && { hit: true }), ...cleanTrack(a.track) })) };
}

const cleanSupp = (x) => { const times = [...new Set((Array.isArray(x.times) ? x.times : []).filter(isTime))].sort().slice(0, 12); return { id: id(x.id), name: str(x.name, 60).trim() || 'Supplement', amount: num(x.amount, 0.01, 10000, 1), unit: str(x.unit, 20).trim(), times: times.length ? times : ['08:00'], url: safeUrl(x.url), ...(x.quiet === true && { quiet: true }) }; };

export function sanitizeState(s) {
  s = s && typeof s === 'object' ? s : {};
  const p = s.profile || {}, u = s.units || {};
  const exercises = arr(s.exercises, 500).map(cleanExercise).filter((e) => !EXERCISES.some((b) => b.id === e.id));
  const known = new Set([...EXERCISES, ...exercises].map((e) => e.id));
  const workouts = Array.isArray(s.workouts) ? arr(s.workouts, 500).map(cleanWorkout).map((w) => ({ ...w, items: tidy(w.items.filter((i) => known.has(i.exId))) })) : starterWorkouts();
  const real = (wid) => wid === 'run' || workouts.some((w) => w.id === wid);
  const supps = arr(s.supps, 50).map(cleanSupp).filter((x, n, l) => l.findIndex((y) => y.id === x.id) === n);
  const plans = arr(s.plans, 200).map((p) => cleanPlan(p, real)), pr = s.prefs || {}, kept = s.backup && typeof s.backup === 'object' ? s.backup : {};
  // Older data had room for one running plan, in `schedule`.
  const running = arr(s.running ?? [s.schedule], 50).filter((r, n, l) => isKey(r.start) && plans.some((p) => p.id === r.planId) && l.findIndex((x) => x.planId === r.planId) === n).map((r) => ({ planId: r.planId, start: r.start, ...(isKey(r.from) && r.from > r.start && { from: r.from }) }));
  return {
    profile: { heightCm: num(p.heightCm, 50, 280), age: num(p.age, 5, 120), sex: pick(p.sex, { male: 1, female: 1 }, '') },
    units: { weight: u.weight === 'lb' ? 'lb' : 'kg', dist: u.dist === 'mi' ? 'mi' : 'km' },
    weights: arr(s.weights, 20000).filter((w) => num(w.kg, 1, 700) !== null && num(w.t, 0, T) !== null).map((w) => ({ id: id(w.id), t: w.t, kg: num(w.kg, 1, 700) })),
    measures: arr(s.measures, 20000).filter((m) => typeof m.part === 'string' && Object.hasOwn(PARTS, m.part) && num(m.cm, 1, 400) !== null && num(m.t, 0, T) !== null).map((m) => ({ id: id(m.id), t: m.t, part: m.part, cm: num(m.cm, 1, 400) })),
    supps, taken: cleanTaken(s.taken, supps),
    backup: { at: num(kept.at, 0, T), later: num(kept.later, 0, T) },
    exercises,
    workouts,
    plans,
    running,
    picks: Object.fromEntries(Object.entries(s.picks && typeof s.picks === 'object' ? s.picks : {}).filter(([k, v]) => isKey(k) && running.some((r) => r.planId === v)).slice(-2000)),
    skips: Array.isArray(s.skips) ? [...new Set(s.skips.filter(isKey))].slice(0, 2000) : [],
    extras: arr(s.extras, 2000).filter((e) => isKey(e.date) && isTime(e.time) && real(e.wid)).map((e) => ({ id: id(e.id), date: e.date, time: e.time, wid: e.wid, ...(plans.some((p) => p.id === e.plan) && { plan: e.plan, ...(isKey(e.of) && { of: e.of }) }) })),
    prefs: { notify: pr.notify === true, lead: [15, 30, 60, 120].includes(pr.lead) ? pr.lead : 60, ...(num(pr.rest, 0, 900) !== null && { rest: int(pr.rest, 0, 900) }), ...(pr.place === 'treadmill' && { place: pr.place }), ...(pr.sound === true && { sound: true }), ...goal(pr.goal), ...(cleanKit(pr.kit) && { kit: cleanKit(pr.kit) }) },
    calendar: typeof s.calendar === 'string' ? s.calendar.slice(0, 200000) : null,
    sessions: arr(s.sessions, 20000).filter((x) => num(x.t, 0, T) !== null).map((x) => ({
      id: id(x.id), t: x.t, wid: str(x.wid, 40), name: str(x.name, 60) || 'Workout', ms: num(x.ms, 0, 8.64e7, 0), kcal: num(x.kcal, 0, 50000), ...memo(x.note),
      items: arr(x.items, 40).map((i) => ({ exId: id(i.exId), name: str(i.name, 60) || 'Exercise', mode: pick(i.mode, MODES, 'reps'), ...(num(i.goal, 1, 14400) && { goal: int(i.goal, 1, 14400) }), sets: arr(i.sets, 20).map(cleanSet) })),
    })),
    runs: arr(s.runs, 20000).filter((r) => num(r.t, 0, T) !== null && num(r.m, 0, 1e6) > 0 && num(r.ms, 0, 8.64e7) > 0).map((r) => ({ id: id(r.id), t: r.t, ms: num(r.ms, 1, 8.64e7), m: num(r.m, 1, 1e6), kcal: num(r.kcal, 0, 50000), ...(r.place === 'treadmill' ? { place: r.place, ...(num(r.incline, 0, 40) > 0 && { incline: num(r.incline, 0, 40) }) } : gpsDetails(r)), ...memo(r.note) })),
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
/** Returns the text it saved, or false if it couldn't. */
export function save(storage, state) {
  try { const s = JSON.stringify(state); storage.setItem(KEY, s); return s; } catch { return false; }
}
export const latestKg = (s) => s.weights.reduce((a, b) => (!a || b.t >= a.t ? b : a), null)?.kg ?? null;

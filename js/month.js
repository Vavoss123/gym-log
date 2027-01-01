// What you did in a month, for the summary picture. Pure: weights in kg, distances in metres.
import { bestSet, oneRepMax } from './calc.js';

export const monthOf = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
export const isMonth = (m) => typeof m === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m);
export const addMonths = (m, n) => { const [y, k] = m.split('-').map(Number); return monthOf(new Date(y, k - 1 + n, 1).getTime()); };
/** The months you can look at: from your first session to this one. */
export const firstMonth = (s, now) => monthOf([...s.sessions, ...s.runs].reduce((a, x) => Math.min(a, x.t), now));

/** color(wid) is a workout's colour number. won is a map of session id to the records set in it. */
export function monthStats(s, m, { color, won = new Map() }) {
  const [y, k] = m.split('-').map(Number), here = (x) => monthOf(x.t) === m, sessions = s.sessions.filter(here).sort((a, b) => a.t - b.t), runs = s.runs.filter(here), before = addMonths(m, -1);
  const days = Array.from({ length: new Date(y, k, 0).getDate() }, () => []), put = (t, c) => { const l = days[new Date(t).getDate() - 1]; if (!l.includes(c)) l.push(c); };
  for (const x of sessions) put(x.t, color(x.wid));
  for (const r of runs) put(r.t, 4);
  const sets = sessions.flatMap((x) => x.items.flatMap((i) => i.sets.map((z) => ({ ...z, mode: i.mode })))), by = new Map(), records = new Set(sessions.flatMap((x) => (won.get(x.id) || []).map((r) => r.exId)));
  for (const x of sessions) for (const i of x.items) {
    if (i.mode === 'cardio') continue;
    const old = by.get(i.exId), same = old?.mode === i.mode, all = [...(same ? old.sets : []), ...i.sets];
    by.set(i.exId, { exId: i.exId, name: i.name, mode: i.mode, sets: all });
  }
  // Lifts with weight first, by how strong they were; then the most reps and the longest holds.
  const lifts = [...by.values()].map((i) => {
    const heavy = i.mode === 'weight' ? i.sets.filter((z) => z.w > 0 && z.r > 0) : [], top = heavy.length ? heavy.reduce((a, b) => (oneRepMax(b.w, b.r) > oneRepMax(a.w, a.r) ? b : a)) : bestSet(i.sets.map((z) => ({ ...z, w: 0 })));
    return { exId: i.exId, name: i.name, mode: i.mode, set: top, power: heavy.length ? 1e6 + oneRepMax(top.w, top.r) : top?.r || 0, record: records.has(i.exId) };
  }).filter((i) => i.set?.r > 0).sort((a, b) => b.record - a.record || b.power - a.power).slice(0, 3);
  return {
    month: m, lead: (new Date(y, k - 1, 1).getDay() + 6) % 7, days, count: sessions.length + runs.length, trained: days.filter((d) => d.length).length,
    was: [...s.sessions, ...s.runs].filter((x) => monthOf(x.t) === before).length, records: sessions.reduce((n, x) => n + (won.get(x.id)?.length || 0), 0), lifts,
    ms: [...sessions, ...runs].reduce((n, x) => n + x.ms, 0), kg: sets.reduce((n, z) => n + (z.mode === 'weight' ? (z.w || 0) * (z.r || 0) : 0), 0), m: runs.reduce((n, r) => n + r.m, 0) + sets.reduce((n, z) => n + (z.mode === 'cardio' ? z.d || 0 : 0), 0),
  };
}

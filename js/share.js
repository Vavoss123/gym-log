// Workouts and plans packed into text, for codes (code.js) and links. In a link it sits after the #, so browsers never send it to the host.
import { EXERCISES, LIB } from './data.js';
import { cleanExercise, cleanWorkout, newId } from './store.js';
import { tidy } from './superset.js';
import { isTime } from './schedule.js';

const pack = (data) => {
  let bin = '';
  for (const b of new TextEncoder().encode(JSON.stringify(data))) bin += String.fromCharCode(b);
  return btoa(bin).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
};
/** What was packed, or null. */
const unpack = (code, max) => {
  if (typeof code !== 'string' || code.length > max) return null;
  const d = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))));
  return Array.isArray(d) && d[0] === 1 ? d : null;
};
/** Notes that came with a ready-made workout, such as "Each side." They aren't private, so they always go along. */
const built = (w, i) => !!i.note && !!LIB[w.id]?.items.some((x) => x.exId === i.exId && x.note === i.note);
/** Does a workout have notes you wrote? */
export const ownNotes = (w) => w.items.some((i) => i.note && !built(w, i));

function rowOf(w, findEx, notes) {
  const items = w.items.map((i) => {
    const e = findEx(i.exId), ref = EXERCISES.some((b) => b.id === i.exId) ? i.exId : [e.name, e.anim, e.mode];
    const row = [ref, i.sets, i.reps, i.rest, i.video || 0, i.low || 0, notes || built(w, i) ? i.note || 0 : 0, i.join ? 1 : 0];
    while (row.length > 5 && !row.at(-1)) row.pop();
    return row;
  });
  return [1, w.name, w.effort, w.video || 0, items, w.color];
}
/** The workout in a row. Exercises of the sender's own are added to `exercises`. Null if it's no good. */
function fromRow(d, exercises) {
  if (!Array.isArray(d) || !Array.isArray(d[4])) return null;
  const items = [];
  for (const row of d[4].slice(0, 40)) {
    if (!Array.isArray(row)) return null;
    let [ref, sets, reps, rest, video, low, note, join] = row;
    if (Array.isArray(ref)) {
      const e = cleanExercise({ id: newId(), name: ref[0], anim: ref[1], mode: ref[2] });
      const same = exercises.find((x) => x.name === e.name && x.anim === e.anim && x.mode === e.mode);
      if (!same) exercises.push(e);
      ref = (same || e).id;
    } else if (!EXERCISES.some((b) => b.id === ref)) continue;
    items.push({ exId: ref, sets, reps, rest, video, low, note, join: join === 1 });
  }
  return items.length ? cleanWorkout({ id: newId(), name: d[1], effort: d[2], video: d[3], color: d[5], items }) : null;
}

export const encodeWorkout = (workout, findEx) => pack(rowOf(workout, findEx, false));
/** Returns { workout, exercises } (exercises = custom ones it needs), or null if the link is no good. */
export function decodeWorkout(code) {
  try {
    const exercises = [], workout = fromRow(unpack(code, 60000), exercises);
    return workout && { workout, exercises };
  } catch { return null; }
}

/** What makes two workouts the same. Weights and notes are personal, so they don't count. */
export const sameAs = (w) => JSON.stringify([w.name, w.video || 0, w.items.map((i) => [i.exId, i.sets, i.reps, i.low || 0, i.rest, i.join ? 1 : 0, i.video || 0])]);
/** A ready-made workout you haven't changed. */
export const asMade = (w) => !!LIB[w.id] && sameAs(w) === sameAs(LIB[w.id]);
/** A whole plan. Ready-made workouts you haven't changed only need their name. `notes` sends the ones you wrote too. */
export function encodePlan(plan, workouts, findEx, notes = false) {
  const wids = [...new Set(plan.days.map((d) => d.wid))].filter((x) => x !== 'run');
  const rows = wids.map((wid) => { const w = workouts.find((x) => x.id === wid); return asMade(w) && !(notes && ownNotes(w)) ? wid : [...rowOf(w, findEx, notes), LIB[wid] ? wid : 0]; });
  return pack([1, plan.name, plan.weeks, plan.days.map((d) => [d.dow, d.time, wids.indexOf(d.wid)]), rows]);
}
/** Returns { name, weeks, days, workouts, exercises }, or null. A workout keeps its ready-made id, so plans that change by week still do. */
export function decodePlan(code) {
  try {
    const d = unpack(code, 200000);
    if (!d || !Array.isArray(d[3]) || !Array.isArray(d[4])) return null;
    const exercises = [], ids = new Set(), workouts = d[4].slice(0, 7).map((row) => {
      const ready = typeof row === 'string', w = ready ? Object.hasOwn(LIB, row) && cleanWorkout(structuredClone(LIB[row])) : fromRow(row, exercises);
      if (!w) return null;
      if (!ready && typeof row[6] === 'string' && Object.hasOwn(LIB, row[6])) w.id = row[6];
      if (ids.has(w.id)) w.id = newId();
      ids.add(w.id); tidy(w.items);
      return w;
    });
    const days = d[3].slice(0, 7).filter((x) => Array.isArray(x) && Number.isInteger(x[0]) && x[0] >= 0 && x[0] < 7 && (x[2] === -1 || workouts[x[2]])).map(([dow, time, n]) => ({ dow, time: isTime(time) ? time : '18:00', wid: n === -1 ? 'run' : workouts[n].id })).sort((a, b) => a.dow - b.dow);
    if (!days.length || new Set(days.map((x) => x.dow)).size < days.length) return null;
    return { name: (typeof d[1] === 'string' && d[1].trim().slice(0, 60)) || 'Shared plan', weeks: Number.isInteger(d[2]) ? Math.min(52, Math.max(1, d[2])) : 8, days, workouts: workouts.filter((w) => w && days.some((x) => x.wid === w.id)), exercises };
  } catch { return null; }
}
/** Finds the code in a pasted link or message. */
export const codeFrom = (text) => /#w=([\w-]+)/.exec(text)?.[1] ?? null;
export const planFrom = (text) => /#p=([\w-]+)/.exec(text)?.[1] ?? null;

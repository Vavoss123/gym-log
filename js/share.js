// A workout packed into a link. It sits after the #, so browsers never send it to the host.
import { EXERCISES } from './data.js';
import { cleanExercise, cleanWorkout, newId } from './store.js';

export function encodeWorkout(workout, findEx) {
  const items = workout.items.map((i) => {
    const e = findEx(i.exId);
    const ref = EXERCISES.some((b) => b.id === i.exId) ? i.exId : [e.name, e.anim, e.mode];
    return [ref, i.sets, i.reps, i.rest, i.video || 0, ...(i.low ? [i.low] : [])];
  });
  const bytes = new TextEncoder().encode(JSON.stringify([1, workout.name, workout.effort, workout.video || 0, items, workout.color]));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

/** Returns { workout, exercises } (exercises = custom ones it needs), or null if the link is no good. */
export function decodeWorkout(code) {
  try {
    if (typeof code !== 'string' || code.length > 60000) return null;
    const bin = atob(code.replaceAll('-', '+').replaceAll('_', '/'));
    const d = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    if (!Array.isArray(d) || d[0] !== 1 || !Array.isArray(d[4])) return null;
    const exercises = [], items = [];
    for (const row of d[4].slice(0, 40)) {
      if (!Array.isArray(row)) return null;
      let [ref, sets, reps, rest, video, low] = row;
      if (Array.isArray(ref)) {
        const e = cleanExercise({ id: newId(), name: ref[0], anim: ref[1], mode: ref[2] });
        const same = exercises.find((x) => x.name === e.name && x.anim === e.anim && x.mode === e.mode);
        if (!same) exercises.push(e);
        ref = (same || e).id;
      } else if (!EXERCISES.some((b) => b.id === ref)) continue;
      items.push({ exId: ref, sets, reps, rest, video, low });
    }
    if (!items.length) return null;
    return { workout: cleanWorkout({ id: newId(), name: d[1], effort: d[2], video: d[3], color: d[5], items }), exercises };
  } catch { return null; }
}
/** Finds the code in a pasted link or message. */
export const codeFrom = (text) => /#w=([\w-]+)/.exec(text)?.[1] ?? null;

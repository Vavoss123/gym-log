// Supplements: what's due, what's been taken and what to remind you about. No screen needed, so it can be tested by itself.
// A supplement is { id, name, amount, unit, times: ['08:00'], url, quiet? }. s.taken is { day: { id: [times ticked] } }.
import { addDays, fromKey, isKey, isTime, keyOf } from './schedule.js';

const num = (n) => String(Number(n.toFixed(2)));
/** One capsule, two capsules, whichever way you typed it. */
const unitFor = (unit, n) => unit.replace(/^(capsule|tablet|pill|scoop|softgel|sachet|drop|teaspoon|tablespoon|spoon)s?$/i, (_, one) => one + (n === 1 ? '' : 's'));
/** "2 capsules", "5 g" or "1". times = how many lots of it. */
export const amountText = (x, times = 1) => { const n = num(x.amount * times); return `${n}${x.unit ? ` ${unitFor(x.unit, +n)}` : ''}`; };
export const ticksOn = (s, k, x) => (s.taken[k]?.[x.id] || []).filter((t) => x.times.includes(t));
/** How far you've got with one on a day: { done, of }. */
export const countOn = (s, k, x) => ({ done: ticksOn(s, k, x).length, of: x.times.length });
/** Ticks a time, or takes the tick away. Returns whether it's ticked now. */
export function tickDose(s, k, id, time) {
  const day = (s.taken[k] ??= {}), l = day[id] || [], on = !l.includes(time);
  day[id] = on ? [...l, time].sort() : l.filter((t) => t !== time);
  if (!day[id].length) delete day[id];
  if (!Object.keys(day).length) delete s.taken[k];
  return on;
}
/** Saves a new or changed supplement. Moving a time keeps today's ticks, so changing 08:00 to 08:30 doesn't ask you to take it again. */
export function saveSupp(s, x, today) {
  const at = s.supps.findIndex((o) => o.id === x.id), old = s.supps[at], ticks = s.taken[today]?.[x.id];
  if (at < 0) return void s.supps.push(x);
  s.supps[at] = x;
  if (!ticks || old.times.length !== x.times.length) return;
  s.taken[today][x.id] = ticks.map((t) => x.times[old.times.indexOf(t)] ?? t).sort();
}
export function dropSupp(s, id) {
  s.supps = s.supps.filter((x) => x.id !== id);
  for (const k in s.taken) { delete s.taken[k][id]; if (!Object.keys(s.taken[k]).length) delete s.taken[k]; }
}

const names = (l) => l.map((x) => x.name).join(', ');
const call = (l) => ({ title: `Time for ${names(l)}`, text: `Take ${l.map((x) => (l.length > 1 ? `${x.name}: ${amountText(x)}` : amountText(x))).join(', ')}, then tick it off.` });
/** What's still to take at each time on a day, with reminders on: [{ time, list }]. */
function slots(s, k) {
  const at = new Map();
  for (const x of s.supps) if (!x.quiet) for (const t of x.times) if (!ticksOn(s, k, x).includes(t)) at.set(t, [...(at.get(t) || []), x]);
  return [...at].map(([time, list]) => ({ time, list })).sort((a, b) => a.time.localeCompare(b.time));
}
/** The next reminders, soonest first, for a phone that can be told ahead of time. Ones due together share an alert. */
export function aheadOf(s, now, max = 32) {
  const out = [], from = keyOf(new Date(now));
  for (let n = 0; n < 60 && out.length < max && s.supps.some((x) => !x.quiet); n++) for (const { time, list } of slots(s, addDays(from, n))) {
    const at = fromKey(addDays(from, n), time).getTime();
    if (at > now && out.length < max) out.push({ at, ...call(list) });
  }
  return out;
}
/** A reminder that came due in the last half hour and hasn't been ticked: { id, title, text } or null. */
export function dueNow(s, now) {
  const k = keyOf(new Date(now)), x = slots(s, k).findLast(({ time }) => { const at = fromKey(k, time).getTime(); return at <= now && now - at < 1800000; });
  return x ? { id: `${k} ${x.time}`, ...call(x.list) } : null;
}
/** Keeps only ticks that make sense, for supplements you still have, and the last 400 days of them. */
export function cleanTaken(v, supps) {
  const out = {}, has = new Set(supps.map((x) => x.id));
  for (const k of Object.keys(v && typeof v === 'object' ? v : {}).filter(isKey).sort().slice(-400)) {
    const day = Object.entries(v[k] && typeof v[k] === 'object' ? v[k] : {}).filter(([id, l]) => has.has(id) && Array.isArray(l)).map(([id, l]) => [id, [...new Set(l.filter(isTime))].sort().slice(0, 12)]).filter(([, l]) => l.length);
    if (day.length) out[k] = Object.fromEntries(day);
  }
  return out;
}

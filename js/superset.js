// Supersets: exercises done one after the other, with one break at the end of the round.
// An exercise with `join` belongs with the one above it. The last one's break is the break for all of them.
/** Still to do? Not once every set is done, or you've skipped it for this session. */
export const left = (i) => !i.skip && i.sets.some((s) => !s.done);
const done = (i) => i.sets.filter((s) => s.done).length;

/** [first, after last] of the superset exercise n is in. Just itself if it isn't in one. */
export function groupOf(items, n) {
  let a = n, b = n + 1;
  while (a > 0 && items[a].join) a--;
  while (b < items.length && items[b].join) b++;
  return [a, b];
}
export const paired = (items, n) => { const [a, b] = groupOf(items, n); return b - a > 1; };
export const lastOf = (items, n) => groupOf(items, n)[1] - 1;
/** Every superset and single exercise, in order: [[first, after last], …] */
export function groups(items) { const out = []; for (let n = 0; n < items.length; n = out.at(-1)[1]) out.push(groupOf(items, n)); return out; }

/** What to do after a set of exercise n: the next one round with a set left. -1 if they're all done. */
export function nextIn(items, n) {
  const [a, b] = groupOf(items, n), size = b - a;
  for (let k = 1; k <= size; k++) { const m = a + ((n - a + k) % size); if (left(items[m])) return m; }
  return -1;
}
/** After a set of exercise n, is there another in the same round? Then there's no break yet. */
export const midRound = (items, n) => nextIn(items, n) > n;
/** Where to pick a superset up again: the one you've done fewest sets of. */
export function firstIn(items, n) {
  const [a, b] = groupOf(items, n);
  let best = n;
  for (let m = a; m < b; m++) if (left(items[m]) && (!left(items[best]) || done(items[m]) < done(items[best]) || (done(items[m]) === done(items[best]) && m < best))) best = m;
  return best;
}

/** The first exercise has nothing above it to join. */
export const tidy = (items) => { if (items[0]?.join) delete items[0].join; return items; };
/** Swaps two places but leaves the joins and breaks where they are. */
function trade(items, i, j) {
  const x = items[i], y = items[j], put = (o, join, rest) => { if (join) o.join = true; else delete o.join; o.rest = rest; }, [xj, xr, yj, yr] = [x.join, x.rest, y.join, y.rest];
  put(x, yj, yr); put(y, xj, xr); items[i] = y; items[j] = x;
}
/** Moves an exercise up (-1) or down (1). Inside a superset the order changes; at its edge the whole superset moves. */
export function moveItem(items, i, by) {
  const [a, b] = groupOf(items, i), j = i + by;
  if (j < 0 || j >= items.length) return;
  if (j >= a && j < b) return trade(items, i, j);
  const [c, d] = groupOf(items, j);
  if (by < 0) items.splice(c, 0, ...items.splice(a, b - a)); else items.splice(a, 0, ...items.splice(c, d - c));
}
/** Takes one out. The rest of its superset stays together and keeps its break. */
export function removeItem(items, n) {
  const [a, b] = groupOf(items, n);
  if (b - a > 1) { if (n === a) delete items[a + 1].join; else if (n === b - 1) items[n - 1].rest = items[n].rest; }
  return items.splice(n, 1)[0];
}
/** Makes a superset of some exercises, where the first of them is. Returns where each one went: to[old] = new. */
export function joinItems(items, which) {
  const pick = [...which].sort((a, b) => a - b), old = [...items], rest = Math.max(...pick.map((n) => items[n].rest)), rows = [];
  for (const n of pick) if (n + 1 < old.length && old[n + 1].join && !pick.includes(n + 1) && !old[n].join) delete old[n + 1].join;
  old.forEach((i, n) => { if (n === pick[0]) rows.push(...pick); else if (!pick.includes(n)) rows.push(n); });
  pick.forEach((n, k) => { if (k) old[n].join = true; else delete old[n].join; });
  old[pick.at(-1)].rest = rest;
  items.splice(0, items.length, ...rows.map((n) => old[n]));
  return old.map((_, n) => rows.indexOf(n));
}
export function split(items, n) { const [a, b] = groupOf(items, n); for (let m = a + 1; m < b; m++) delete items[m].join; }

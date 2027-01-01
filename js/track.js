// Turns GPS readings into distance, splits and a route. Pure maths.
const R = 6371000, rad = Math.PI / 180, MILE = 1609.344;
/** Metres between two places. */
export function between(a, b) {
  const p = (b.lat - a.lat) * rad, l = (b.lon - a.lon) * rad, h = Math.sin(p / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(l / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

const POOR = 35, FIRST = 25; // metres: readings vaguer than this are ignored, and the first has to be better
const FASTEST = 12, SLOWEST = 0.5; // metres a second: anything quicker is GPS jumping about, and anything slower is it drifting while you stand still
/** at: where you were last counted. raw: the last reading used. est: the smoothed position. alt: the smoothed height. sure: how far out heights have been, on average. pts: [lat, lon, seconds, metres, height or null] along the way. */
export const newTrack = () => ({ m: 0, at: null, raw: null, est: null, alt: null, pts: [] });
const r5 = (n) => Math.round(n * 1e5) / 1e5;
function keep(t, p, ms, force) {
  const last = t.pts.at(-1);
  if (force || !last || t.m - last[3] >= 12) t.pts.push([r5(p.lat), r5(p.lon), Math.round(ms / 1000), Math.round(t.m * 10) / 10, t.alt ? Math.round(t.alt.h * 10) / 10 : null]);
}
/** After a pause: carry on from wherever you are now, without counting how you got there. */
export function lift(t) { t.at = null; t.raw = null; t.est = null; t.odd = null; t.alt = null; }
/** Height is a phone's weakest reading, so it's smoothed hard. altAcc is how far out it might be, in metres. */
function rise(t, { alt, altAcc, t: now }) {
  if (!Number.isFinite(alt) || alt < -500 || alt > 9000 || altAcc <= 0 || altAcc > 30) return;
  const r = Math.max(2, altAcc ?? 12) ** 2, v = t.alt ? t.alt.v + Math.max(0, now - t.alt.t) / 5000 : r, k = t.alt ? v / (v + r) : 1;
  t.sure = t.sure ? t.sure + (Math.sqrt(r) - t.sure) / 60 : Math.sqrt(r);
  t.alt = { h: t.alt ? t.alt.h + k * (alt - t.alt.h) : alt, t: now, v: (1 - k) * v || r };
}
/**
 * Adds one reading { lat, lon, acc (metres), t (time), and alt and altAcc if the phone knows its height } taken `ms` into the run. True if it was good enough to use.
 * GPS wobbles by a few metres even when you stand still, so readings are smoothed by how sure the phone is,
 * and distance only counts once you've clearly moved.
 */
export function addFix(t, f, ms) {
  if (![f.lat, f.lon, f.acc, f.t].every(Number.isFinite) || Math.abs(f.lat) > 90 || Math.abs(f.lon) > 180 || f.acc < 0 || f.acc > POOR) return false;
  const acc = Math.max(3, f.acc), start = () => { t.est = { lat: f.lat, lon: f.lon, t: f.t, v: acc * acc }; t.at = { lat: f.lat, lon: f.lon, t: f.t }; t.raw = t.at; t.odd = null; };
  if (!t.at || !t.est || !t.raw) { if (acc > FIRST) return false; start(); rise(t, f); keep(t, f, ms, true); return true; }
  const dt = (f.t - t.est.t) / 1000;
  if (dt <= 0) return false;
  if (between(t.raw, f) > FASTEST * dt + 2 * acc) {
    // A jump. If the next few readings agree with it, the old position was the wrong one: move there, but don't count the jump.
    const o = t.odd;
    t.odd = o && between(o, f) <= FASTEST * ((f.t - o.t) / 1000) + 2 * acc ? { lat: f.lat, lon: f.lon, t: f.t, n: o.n + 1 } : { lat: f.lat, lon: f.lon, t: f.t, n: 1 };
    if (t.odd.n >= 4) { start(); keep(t, f, ms, true); return true; }
    return false;
  }
  t.odd = null; t.raw = { lat: f.lat, lon: f.lon, t: f.t }; rise(t, f);
  const v = t.est.v + dt * 9, k = v / (v + acc * acc);
  t.est = { lat: t.est.lat + k * (f.lat - t.est.lat), lon: t.est.lon + k * (f.lon - t.est.lon), t: f.t, v: (1 - k) * v };
  const d = between(t.at, t.est);
  if (d >= Math.max(6, acc * 0.8)) {
    if (d >= (SLOWEST * (f.t - t.at.t)) / 1000) t.m += d;
    t.at = { lat: t.est.lat, lon: t.est.lon, t: f.t };
    keep(t, t.est, ms);
  }
  return true;
}

/** Seconds for each whole km and mile. */
export function splits(pts) {
  const per = (unit) => {
    const out = []; let from = 0, last = pts[0];
    for (const p of pts.slice(1)) {
      while (p[3] >= (out.length + 1) * unit) {
        const at = last[2] + ((p[2] - last[2]) * ((out.length + 1) * unit - last[3])) / (p[3] - last[3] || 1);
        out.push(Math.round(at - from)); from = at;
      }
      last = p;
    }
    return out;
  };
  return { km: per(1000), mi: per(MILE) };
}

/** Heights averaged over the 30 m either side, as [metres, height]. Empty if the phone didn't know its height. */
function heights(pts) {
  const l = pts.filter((p) => p[4] !== null && p[4] !== undefined), out = []; let a = 0, b = 0, sum = 0;
  for (const p of l) {
    while (b < l.length && l[b][3] <= p[3] + 30) sum += l[b++][4];
    while (l[a][3] < p[3] - 30) sum -= l[a++][4];
    out.push([p[3], sum / (b - a)]);
  }
  return out;
}
/** Metres climbed and come down. A rise or fall only counts once it's more than heights wander by on the flat, which depends on how sure the phone is of them. Null if the height isn't known. */
export function climbs({ pts, sure = 6 }) {
  const WANDER = Math.max(5, sure * 1.7), l = heights(pts); let up = 0, down = 0, lo = l[0]?.[1], hi = lo, way = 0;
  if (l.length < 2) return null;
  for (const [, h] of l) {
    lo = Math.min(lo, h); hi = Math.max(hi, h);
    if (way >= 0 && hi - h >= WANDER) { if (way) up += hi - lo; way = -1; lo = h; } else if (way <= 0 && h - lo >= WANDER) { if (way) down += hi - lo; way = 1; hi = h; } else continue;
  }
  if (way > 0) up += hi - lo; else if (way < 0) down += hi - lo;
  return { up: Math.round(up), down: Math.round(down) };
}
/** How steep it is right now, in percent: the line of best fit through the last 100 m. Null until there's enough to go on. */
export function slope(pts) {
  const end = pts.at(-1)?.[3], l = []; for (let i = pts.length - 1; i >= 0 && pts[i][3] >= end - 100; i--) if (Number.isFinite(pts[i][4])) l.push(pts[i]);
  if (l.length < 4 || l[0][3] - l.at(-1)[3] < 60) return null;
  const mx = l.reduce((n, p) => n + p[3], 0) / l.length, my = l.reduce((n, p) => n + p[4], 0) / l.length;
  return (100 * l.reduce((n, p) => n + (p[3] - mx) * (p[4] - my), 0)) / l.reduce((n, p) => n + (p[3] - mx) ** 2, 0);
}
/** Seconds a metre over about the last half minute. Null if you've only just started or have stopped. `secs` is how long you've been going. */
export function paceNow(pts, secs) {
  const b = pts.at(-1); let a = b;
  for (let i = pts.length - 1; i >= 0 && pts[i][2] >= b[2] - 35; i--) a = pts[i];
  return b && secs - b[2] <= 20 && b[2] - a[2] >= 12 && b[3] - a[3] >= 15 ? (b[2] - a[2]) / (b[3] - a[3]) : null;
}

const STEPS = [100, 200, 250, 500, 1000, 2000, 5000, 10000, 20000];
/** The run cut into equal parts, at most 50: d metres each, s the seconds each one took, h the height where each starts and ends, from 0. */
export function profile(pts) {
  const total = pts.at(-1)?.[3] || 0, d = STEPS.find((n) => total / n <= 50) ?? 50000, n = Math.floor(total / d), s = [], h = [], hs = heights(pts);
  if (n < 3) return null;
  const at = (l, x, k, m) => { let i = l.findIndex((p) => p[k] >= x); if (i < 1) i = i < 0 ? l.length - 1 : 1; const a = l[i - 1], b = l[i]; return a[m] + ((b[m] - a[m]) * (x - a[k])) / (b[k] - a[k] || 1); };
  let was = pts[0][2];
  for (let i = 1; i <= n; i++) { const now = at(pts, i * d, 3, 2); s.push(Math.max(1, Math.round(now - was))); was = now; }
  if (hs.length > 1 && hs.at(-1)[0] - hs[0][0] >= total * 0.8) for (let i = 0; i <= n; i++) h.push(Math.round((at(hs, i * d, 0, 1) - hs[0][1]) * 10) / 10);
  return { d, s, ...(h.length && { h }) };
}

/** Drops the points a line doesn't need, staying within `tol` metres of it. */
function thin(pts, tol) {
  const flat = pts.map((p) => ({ x: p[1] * rad * R * Math.cos(pts[0][0] * rad), y: p[0] * rad * R })), use = new Set([0, pts.length - 1]), todo = [[0, pts.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop(), A = flat[a], dx = flat[b].x - A.x, dy = flat[b].y - A.y, len = dx * dx + dy * dy;
    let far = tol, at = -1;
    for (let i = a + 1; i < b; i++) {
      const s = len ? Math.max(0, Math.min(1, ((flat[i].x - A.x) * dx + (flat[i].y - A.y) * dy) / len)) : 0, d = Math.hypot(flat[i].x - A.x - s * dx, flat[i].y - A.y - s * dy);
      if (d > far) { far = d; at = i; }
    }
    if (at > 0) { use.add(at); todo.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => use.has(i));
}
/** A route as a short piece of text, at most 400 points. */
export function packRoute(pts) {
  if (pts.length < 2) return '';
  let tol = 4, l = thin(pts, tol);
  while (l.length > 400) l = thin(pts, tol *= 1.6);
  let out = '', was = [0, 0];
  for (const p of l) for (const k of [0, 1]) {
    const n = Math.round(p[k] * 1e5); let v = n - was[k]; was[k] = n;
    v = v < 0 ? ~(v << 1) : v << 1;
    while (v >= 32) { out += String.fromCharCode((32 | (v & 31)) + 63); v >>>= 5; }
    out += String.fromCharCode(v + 63);
  }
  return out;
}
export const isRoute = (s) => typeof s === 'string' && s.length > 3 && s.length <= 6000 && /^[?-~]+$/.test(s);
/** [[lat, lon], …] */
export function readRoute(s) {
  const nums = []; let v = 0, shift = 0;
  for (const ch of s) { const c = ch.charCodeAt(0) - 63; v |= (c & 31) << shift; shift += 5; if (c < 32) { nums.push(v & 1 ? ~(v >> 1) : v >> 1); v = 0; shift = 0; } }
  const out = []; let lat = 0, lon = 0;
  for (let i = 0; i + 1 < nums.length; i += 2) { lat += nums[i]; lon += nums[i + 1]; out.push([lat / 1e5, lon / 1e5]); }
  return out;
}

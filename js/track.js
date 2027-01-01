// Turns GPS readings into distance, splits and a route. Pure maths.
const R = 6371000, rad = Math.PI / 180, MILE = 1609.344;
/** Metres between two places. */
export function between(a, b) {
  const p = (b.lat - a.lat) * rad, l = (b.lon - a.lon) * rad, h = Math.sin(p / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(l / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

const POOR = 35, FIRST = 25; // metres: readings vaguer than this are ignored, and the first has to be better
const FASTEST = 12, SLOWEST = 0.5; // metres a second: anything quicker is GPS jumping about, and anything slower is it drifting while you stand still
/** at: where you were last counted. raw: the last reading used. est: the smoothed position. pts: [lat, lon, seconds, metres] along the way. */
export const newTrack = () => ({ m: 0, at: null, raw: null, est: null, pts: [] });
const r5 = (n) => Math.round(n * 1e5) / 1e5;
function keep(t, p, ms, force) {
  const last = t.pts.at(-1);
  if (force || !last || t.m - last[3] >= 12) t.pts.push([r5(p.lat), r5(p.lon), Math.round(ms / 1000), Math.round(t.m * 10) / 10]);
}
/** After a pause: carry on from wherever you are now, without counting how you got there. */
export function lift(t) { t.at = null; t.raw = null; t.est = null; t.odd = null; }
/**
 * Adds one reading { lat, lon, acc (metres), t (time) } taken `ms` into the run. True if it was good enough to use.
 * GPS wobbles by a few metres even when you stand still, so readings are smoothed by how sure the phone is,
 * and distance only counts once you've clearly moved.
 */
export function addFix(t, f, ms) {
  if (![f.lat, f.lon, f.acc, f.t].every(Number.isFinite) || Math.abs(f.lat) > 90 || Math.abs(f.lon) > 180 || f.acc < 0 || f.acc > POOR) return false;
  const acc = Math.max(3, f.acc), start = () => { t.est = { lat: f.lat, lon: f.lon, t: f.t, v: acc * acc }; t.at = { lat: f.lat, lon: f.lon, t: f.t }; t.raw = t.at; t.odd = null; };
  if (!t.at || !t.est || !t.raw) { if (acc > FIRST) return false; start(); keep(t, f, ms, true); return true; }
  const dt = (f.t - t.est.t) / 1000;
  if (dt <= 0) return false;
  if (between(t.raw, f) > FASTEST * dt + 2 * acc) {
    // A jump. If the next few readings agree with it, the old position was the wrong one: move there, but don't count the jump.
    const o = t.odd;
    t.odd = o && between(o, f) <= FASTEST * ((f.t - o.t) / 1000) + 2 * acc ? { lat: f.lat, lon: f.lon, t: f.t, n: o.n + 1 } : { lat: f.lat, lon: f.lon, t: f.t, n: 1 };
    if (t.odd.n >= 4) { start(); keep(t, f, ms, true); return true; }
    return false;
  }
  t.odd = null; t.raw = { lat: f.lat, lon: f.lon, t: f.t };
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

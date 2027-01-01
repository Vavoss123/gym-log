// Pure maths: calories, timers, lifts, units. Storage units are kg, metres, ms.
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
/** Energy cost of covering `m` metres in `ms`, flat ground (ACSM equations). */
export function runMet(m, ms) {
  if (!m || !ms) return 8;
  const v = m / (ms / 60000);
  const vo2 = (v < 120 ? 0.1 : 0.2) * v + 3.5;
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

/** Epley estimate. */
export const oneRepMax = (w, r) => (!w || !r ? 0 : r === 1 ? w : w * (1 + r / 30));

/** One point per session for an exercise. */
export function liftSeries(sessions, exId) {
  const out = [];
  for (const s of sessions) {
    const sets = s.items.filter((i) => i.exId === exId).flatMap((i) => i.sets);
    if (!sets.length) continue;
    out.push({
      t: s.t,
      weight: Math.max(0, ...sets.map((x) => x.w || 0)),
      e1rm: Math.max(0, ...sets.map((x) => oneRepMax(x.w, x.r))),
      reps: Math.max(0, ...sets.map((x) => x.r || 0)),
    });
  }
  return out.sort((a, b) => a.t - b.t);
}

export function parseNum(s) {
  const t = String(s ?? '').trim().replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
/** "25", "25:30" or "1:05:00" to ms. A bare number is minutes. */
export function parseDuration(s) {
  const parts = String(s ?? '').trim().split(':').map(parseNum);
  if (!parts.length || parts.length > 3 || parts.includes(null)) return null;
  const sec = parts.length === 1 ? parts[0] * 60 : parts.reduce((a, b) => a * 60 + b, 0);
  return sec > 0 ? Math.round(sec * 1000) : null;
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

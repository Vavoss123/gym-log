// A run's pace along the way: which parts were quicker or slower than your average, and the hills underneath.
import * as C from './calc.js';
import { du, esc, km, paceText } from './core.js';

const W = 340, L = 8, MID = 50, TALL = 42, HILL = 40, NEAR = 0.03; // within 3% of your average counts as the same
const short = (m) => String(+C.toDist(m, du()).toFixed(2)), perUnit = (secs, m) => paceText(C.pace(m, secs * 1000, du()));
/** A height difference: metres, or feet if you use miles. */
export const tall = (m) => `${Math.round(du() === 'mi' ? m * 3.28084 : m)} ${du() === 'mi' ? 'ft' : 'm'}`;
export const slopeText = (g) => (g === null ? '' : Math.abs(g) < 2.5 ? 'Flat' : `${g > 0 ? 'Uphill' : 'Downhill'} ${Math.round(Math.abs(g))}%`);

/** Each part of the run: where it was, its seconds, and how its speed compares with your average (0.1 is 10% quicker). */
export function parts({ d, s, h }) {
  const avg = s.reduce((n, x) => n + x, 0) / s.length;
  return s.map((x, i) => { const than = avg / x - 1; return { from: i * d, to: (i + 1) * d, s: x, than, kind: than > NEAR ? 'quick' : than < -NEAR ? 'slow' : 'even', slope: h ? (100 * (h[i + 1] - h[i])) / d : null }; });
}
const where = (p) => `${short(p.from)} to ${short(p.to)} ${du()}`;
function readout(prof, i) {
  const l = parts(prof), say = (p, name) => `<span class="${p.kind}"><i></i>${name}<b>${perUnit(p.s, prof.d)}</b></span><span>${where(p)}${p.slope !== null && Math.abs(p.slope) >= 2.5 ? `, ${slopeText(p.slope).toLowerCase()}` : ''}</span>`;
  if (l[i]) return `<div>${say(l[i], '')}</div>`;
  const by = [...l].sort((a, b) => a.s - b.s);
  return by[0].s === by.at(-1).s ? `<div>${say(by[0], 'Steady ')}</div>` : `<div>${say(by[0], 'Fastest ')}</div><div>${say(by.at(-1), 'Slowest ')}</div>`;
}
/** Bars up for the parts you ran quicker than average and down for slower, with the shape of the hills below. */
export function paceChart(prof, hills, title = 'Pace along the way') {
  const l = parts(prof), n = l.length, step = (W - 2 * L) / n, gap = n > 30 ? 1 : 2, most = Math.min(0.5, Math.max(0.12, ...l.map((p) => Math.abs(p.than)))), x = (i) => L + i * step;
  const bars = l.map((p, i) => { const t = Math.max(2, (TALL * Math.min(most, Math.abs(p.than))) / most); return `<rect class="${p.kind}" x="${(x(i) + gap / 2).toFixed(1)}" y="${(p.than >= 0 ? MID - t : MID).toFixed(1)}" width="${(step - gap).toFixed(1)}" height="${t.toFixed(1)}" rx="1.5"/>`; }).join('');
  const h = prof.h, lo = h && Math.min(...h), span = h && Math.max(20, Math.max(...h) - lo), top = 2 * MID + 6, base = top + HILL, hy = (v) => (base - 3 - ((v - lo) / span) * (HILL - 6)).toFixed(1), end = h ? base : 2 * MID;
  const line = h?.map((v, i) => `${x(i).toFixed(1)} ${hy(v)}`).join('L'), avg = l.reduce((a, p) => a + p.s, 0) / (n * prof.d);
  return `<figure class="chart pacing" data-pace="${esc(JSON.stringify(prof))}"><figcaption>${title}</figcaption><div class="readout" aria-live="off">${readout(prof, -1)}</div>
    <svg viewBox="0 0 ${W} ${end + 18}" tabindex="0" role="img" aria-label="${title}, in ${n} parts. Use the left and right arrow keys to read them.">${bars}<path class="avg" d="M${L} ${MID}H${W - L}"/>${h ? `<path class="hill" d="M${x(0)} ${base}L${line}L${x(n).toFixed(1)} ${base}Z"/><path class="ridge" d="M${line}"/>` : ''}<path class="cross" d=""/>
    <text x="${L}" y="${end + 14}">0</text><text x="${W / 2}" y="${end + 14}" text-anchor="middle">${short((n * prof.d) / 2)}</text><text x="${W - L}" y="${end + 14}" text-anchor="end">${short(n * prof.d)} ${du()}</text></svg>
    <p class="routekey small soft"><span><i class="quick"></i>Quicker than your ${perUnit(avg * prof.d, prof.d)} average</span><span><i class="slow"></i>Slower</span>${hills ? `<span><i class="hills"></i>Hills: up ${tall(hills.up)}, down ${tall(hills.down)}</span>` : ''}</p></figure>`;
}
let held = 0;
/** True while someone is reading the chart, so a live one doesn't change under their finger. */
export const reading = () => Date.now() - held < 4000;
function show(el, i) {
  const prof = JSON.parse(el.dataset.pace), n = prof.s.length, at = Math.max(0, Math.min(n - 1, i)), x = (L + ((W - 2 * L) * (at + 0.5)) / n).toFixed(1);
  held = Date.now(); el.dataset.at = at;
  el.querySelector('.readout').innerHTML = readout(prof, at);
  el.querySelector('.cross').setAttribute('d', `M${x} 4V${prof.h ? 2 * MID + 6 + HILL : 2 * MID}`);
}
for (const type of ['pointerdown', 'pointermove']) document.addEventListener(type, (e) => {
  const svg = e.target.closest?.('[data-pace] svg'), el = svg?.parentElement;
  if (!svg || (type === 'pointermove' && e.pointerType === 'touch' && !e.isPrimary)) return;
  const r = svg.getBoundingClientRect(), n = JSON.parse(el.dataset.pace).s.length;
  show(el, Math.floor((((e.clientX - r.left) / r.width) * W - L) / ((W - 2 * L) / n)));
});
document.addEventListener('keydown', (e) => {
  const el = e.target.closest?.('[data-pace] svg')?.parentElement, by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (el && by) { e.preventDefault(); show(el, el.dataset.at === undefined ? 0 : +el.dataset.at + by); }
});

/** How much each whole km or mile rose or fell from its start to its end, where that's known. */
export function rises(prof, count) {
  const unit = du() === 'mi' ? C.MILE : 1000, { d, h } = prof || {};
  if (!h) return [];
  const at = (m) => { const i = Math.min(h.length - 2, Math.floor(m / d)); return h[i] + (h[i + 1] - h[i]) * Math.min(1, m / d - i); };
  return Array.from({ length: count }, (_, i) => at((i + 1) * unit) - at(i * unit));
}
/** The route cut where your pace changed: [{ kind, line: [[lat, lon], …] }]. `m` is how far the run was. */
export function routeByPace(l, prof, m) {
  const k = Math.cos((l[0][0] * Math.PI) / 180), far = [0];
  for (let i = 1; i < l.length; i++) far.push(far[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], (l[i][1] - l[i - 1][1]) * k));
  const all = far.at(-1), z = all / m;
  if (!prof || !all) return [{ kind: 'quick', line: l }];
  const at = (f) => { let i = far.findIndex((x) => x >= f); if (i < 1) i = i < 0 ? far.length - 1 : 1; const t = Math.min(1, (f - far[i - 1]) / (far[i] - far[i - 1] || 1)); return [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t]; };
  const out = [], ps = parts(prof); if (ps.at(-1).to < m) ps.push({ from: ps.at(-1).to, to: m, kind: ps.at(-1).kind });
  for (const p of ps) {
    const a = p.from * z, b = Math.min(all, p.to * z), last = out.at(-1), line = [at(a), ...l.filter((_, i) => far[i] > a && far[i] < b), at(b)];
    if (last?.kind === p.kind) last.line.push(...line.slice(1)); else out.push({ kind: p.kind, line });
  }
  return out;
}
/** For the list of runs. */
export const climbText = (r) => (r.up >= 10 ? `up ${tall(r.up)}` : '');

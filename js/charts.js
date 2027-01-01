// Line chart over time. The readout above it doubles as the legend and the tooltip.
const W = 340, H = 190, P = { l: 42, r: 12, t: 10, b: 24 };
const day = (t, long) => new Date(t).toLocaleDateString(undefined, long ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' });

export function ticks(lo, hi, steps = [1, 2, 2.5, 5, 10]) {
  if (hi === lo) { const d = Math.abs(hi) * 0.1 || 1; lo -= d; hi += d; }
  const raw = (hi - lo) / 3, mag = 10 ** Math.floor(Math.log10(raw));
  const step = steps.map((s) => s * mag).find((s) => s >= raw) ?? 10 * mag;
  const out = [];
  for (let i = Math.floor(lo / step); i <= Math.ceil(hi / step); i++) out.push(Number((i * step).toFixed(6)));
  return out;
}
const specs = new Map();
let n = 0;
export const resetCharts = () => specs.clear();

/** series: [{ name, cls, points: [{ t, v }] }], all sharing the same dates. */
export function lineChart({ title, series, fmt, axis = fmt }) {
  const all = series.flatMap((s) => s.points);
  const ts = series[0].points.map((p) => p.t), t0 = ts[0], t1 = ts.at(-1);
  const ys = ticks(Math.min(...all.map((p) => p.v)), Math.max(...all.map((p) => p.v)));
  const x = (t) => (t1 === t0 ? (P.l + W - P.r) / 2 : P.l + ((t - t0) / (t1 - t0)) * (W - P.l - P.r));
  const y = (v) => H - P.b - ((v - ys[0]) / (ys.at(-1) - ys[0])) * (H - P.t - P.b);
  const id = 'c' + n++;
  specs.set(id, { series, ts, x, y, fmt });
  const dots = ts.length <= 30;
  return `<figure class="chart" data-chart="${id}"><figcaption>${title}</figcaption>
    <div class="readout" aria-live="polite">${readout(specs.get(id), ts.length - 1)}</div>
    <svg viewBox="0 0 ${W} ${H}" tabindex="0" role="img" aria-label="${title}, ${ts.length} entries. Use the left and right arrow keys to read them.">
    ${ys.map((v) => `<path class="grid" d="M${P.l} ${y(v).toFixed(1)}H${W - P.r}"/><text x="${P.l - 6}" y="${(y(v) + 3.5).toFixed(1)}" text-anchor="end">${axis(v)}</text>`).join('')}
    ${day(t0) === day(t1) ? `<text x="${(P.l + W - P.r) / 2}" y="${H - 6}" text-anchor="middle">${day(t0)}</text>` : `<text x="${P.l}" y="${H - 6}">${day(t0)}</text><text x="${W - P.r}" y="${H - 6}" text-anchor="end">${day(t1)}</text>`}
    <path class="cross" d=""/>
    ${series.map((s) => `<g class="${s.cls}"><polyline points="${s.points.map((p) => `${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')}"/>${dots ? s.points.map((p) => `<circle r="4" cx="${x(p.t).toFixed(1)}" cy="${y(p.v).toFixed(1)}"/>`).join('') : ''}<circle class="hot" r="6" cx="-20" cy="-20"/></g>`).join('')}
    </svg></figure>`;
}
const readout = (c, i) => c.series.map((s) => `<span class="${s.cls}"><i></i>${c.series.length > 1 ? s.name + ' ' : ''}<b>${c.fmt(s.points[i].v)}</b></span>`).join('') + `<time>${day(c.ts[i], 1)}</time>`;

export function bindCharts(root) {
  for (const el of root.querySelectorAll('[data-chart]')) {
    const c = specs.get(el.dataset.chart), svg = el.querySelector('svg');
    let at = c.ts.length - 1;
    const show = (i) => {
      at = Math.max(0, Math.min(c.ts.length - 1, i));
      el.querySelector('.readout').innerHTML = readout(c, at);
      const px = c.x(c.ts[at]);
      el.querySelector('.cross').setAttribute('d', `M${px} ${P.t}V${H - P.b}`);
      el.querySelectorAll('.hot').forEach((h, k) => { h.setAttribute('cx', px); h.setAttribute('cy', c.y(c.series[k].points[at].v)); });
    };
    const move = (e) => {
      const r = svg.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W;
      let best = 0;
      c.ts.forEach((t, i) => { if (Math.abs(c.x(t) - px) < Math.abs(c.x(c.ts[best]) - px)) best = i; });
      show(best);
    };
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerdown', move);
    svg.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (d) { e.preventDefault(); show(at + d); }
    });
  }
}

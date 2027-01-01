// A month as one picture: days trained, hours, weight lifted, distance and best lifts, to save or send.
import * as C from './calc.js';
import { figure } from './figures.js';
import { addMonths, firstMonth, isMonth, monthOf, monthStats } from './month.js';
import { $, bests, du, esc, findEx, icon, kg, saveFile, setText, state, toast, what, wu } from './core.js';

const W = 1080, H = 1350, M = 64;
const label = (m, o) => new Date(+m.slice(0, 4), m.slice(5) - 1, 1).toLocaleDateString(undefined, o), nameOf = (m) => label(m, { month: 'long' });
const colorOf = (wid) => state.workouts.find((w) => w.id === wid)?.color ?? what(wid).color;
const stats = (m) => monthStats(state, m, { color: colorOf, won: bests().won });
const counted = (n) => `${n} session${n === 1 ? '' : 's'}`;
/** Big numbers: [value, caption], leaving out what there's none of. */
function numbers(s) {
  const min = s.ms / 60000, kilos = Math.round(C.toWeight(s.kg, wu())), far = C.toDist(s.m, du());
  return [min >= 1 && (min < 60 ? [String(Math.round(min)), 'minutes'] : [String(Number((min / 60).toFixed(1))), 'hours']), kilos && [kilos.toLocaleString(), `${wu()} lifted`], s.m >= 10 && [String(Number(far.toFixed(far < 10 ? 2 : 1))), du() === 'mi' ? 'miles covered' : 'km covered'], s.records && [String(s.records), s.records === 1 ? 'new best' : 'new bests']].filter(Boolean);
}
const liftText = (l) => (l.mode === 'weight' && l.set.w ? `${kg(l.set.w)} × ${l.set.r}` : setText(l.set, l.mode));

/** A way in from other screens, for the month you're in or the last one you trained in. */
export function monthLink() {
  const all = [...state.sessions, ...state.runs];
  if (!all.length) return '';
  const now = monthOf(Date.now()), m = all.some((x) => monthOf(x.t) === now) ? now : monthOf(Math.max(...all.map((x) => x.t))), n = all.filter((x) => monthOf(x.t) === m).length;
  return `<a class="rowlink" href="#/month/${m}"><span class="row ends"><b>Your ${nameOf(m)}${m === now ? ' so far' : ''}</b><span class="soft small">${counted(n)}</span></span></a>`;
}
/** On Today for the first week of a month: last month is ready. */
export function monthReady() {
  const d = new Date(), last = addMonths(monthOf(d.getTime()), -1), n = [...state.sessions, ...state.runs].filter((x) => monthOf(x.t) === last).length;
  return d.getDate() <= 7 && n ? `<a class="rowlink" href="#/month/${last}"><span class="row ends"><b>Your ${nameOf(last)} is ready</b><span class="soft small">${counted(n)}</span></span><span class="soft small">See it as a picture you can save or send.</span></a>` : '';
}
let month = '';
const fileOf = (blob) => new File([blob], `gym-log-${month}.png`, { type: 'image/png' });
const canSend = () => { try { return !!navigator.canShare?.({ files: [fileOf(new Blob(['x']))] }); } catch { return false; } };
export function monthView(m) {
  const now = monthOf(Date.now()), first = firstMonth(state, Date.now());
  month = isMonth(m) && m <= now ? m : now;
  const s = stats(month), arrow = (to, on, text, d) => (on ? `<a class="arrow" href="#/month/${to}" aria-label="${text}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></a>` : '');
  const head = `<a class="back" href="#/progress">Progress</a><div class="head"><h1>${nameOf(month)} <span class="soft">${month.slice(0, 4)}</span></h1><div class="arrows">${arrow(addMonths(month, -1), month > first, 'Previous month', 'M15 5l-7 7 7 7')}${arrow(addMonths(month, 1), month < now, 'Next month', 'M9 5l7 7-7 7')}</div></div>`;
  if (!s.count) return `${head}<p class="panel">Nothing logged ${month === now ? 'yet this month. Finish a workout or a run and your picture starts here.' : 'this month.'}</p>`;
  const says = [counted(s.count), ...numbers(s).map((x) => x.join(' ')), ...s.lifts.map((l) => `${l.name} ${liftText(l)}`)].join('. '), send = canSend();
  return `${head}<div class="stack"><canvas id="monthpic" width="${W}" height="${H}" role="img" aria-label="${esc(`${nameOf(month)}: ${says}`)}"></canvas>
    <div class="${send ? 'grid2' : 'stack'}"><button class="btn ${send ? 'alt' : ''}" data-act="savePic">${icon('save')}${send ? 'Save' : 'Save picture'}</button>${send ? `<button class="btn" data-act="sendPic">${icon('share')}Share</button>` : ''}</div>
    ${s.was ? `<p class="soft">${s.count === s.was ? `The same as ${nameOf(addMonths(month, -1))}` : `${Math.abs(s.count - s.was)} ${s.count > s.was ? 'more' : 'fewer'} than ${nameOf(addMonths(month, -1))}`}${month === now ? ', with the month still going' : ''}.</p>` : ''}</div>`;
}

const FIELD = ['#d6362c', '#1f57d0', '#f2b705', '#187a40', '#2b2d31'], DOT = ['#e5473c', '#3f74ea', '#f2b705', '#2c9a58', '#ffffff'], HEAD = '"DIN Condensed", "Roboto Condensed", "sans-serif-condensed", Bahnschrift, "Avenir Next Condensed", "Arial Narrow", sans-serif', TEXT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
/** The moving figure, held still, as an image in the poster's colours. */
async function person(anim, c) {
  const white = c === 4, fig = white ? '#fff' : '#000', hot = white ? '#e5584c' : c === 2 ? '#d6362c' : '#fff', field = FIELD[c], mix = (n) => `color-mix(in srgb, ${fig} ${n}%, ${field})`;
  const css = `path,circle{fill:${fig};stroke:${field};stroke-width:1.3}.hot{fill:${hot}}.far{fill:${mix(42)}}.pad{fill:${mix(22)}}.prop{fill:none;stroke:${mix(35)};stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}.belt{fill:none;stroke:${fig};stroke-width:2.6}.groove{fill:none;stroke-width:1.4}`;
  const img = new Image();
  img.src = 'data:image/svg+xml,' + encodeURIComponent(figure(anim, { still: true, at: 0.7 }).replace(/^<svg([^>]*)>/, `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1120"$1><style>${css}</style>`));
  await img.decode();
  return img;
}
/** Draws the month shown on screen. Safe to call for any screen. */
export async function paintMonth() {
  const canvas = $('#monthpic');
  if (!canvas) return;
  const s = stats(month), g = canvas.getContext('2d'), font = (size, head = true, weight = head ? 800 : 500) => { g.font = `${weight} ${head ? 'condensed ' : ''}${size}px ${head ? HEAD : TEXT}`; };
  /** Text made small enough for the room. */
  const put = (text, x, y, size, room, { head = true, weight, color = '#fff', align = 'left' } = {}) => {
    let n = size;
    for (font(n, head, weight); g.measureText(text).width > room && n > size * 0.5; n -= 1) font(n - 1, head, weight);
    while (g.measureText(text).width > room && text.length > 2) text = text.replace(/.…?$/u, '…');
    g.fillStyle = color; g.textAlign = align; g.fillText(text, x, y);
    return g.measureText(text).width;
  };
  const tally = [0, 1, 2, 3, 4].map((c) => s.days.filter((d) => d.includes(c)).length), c = Math.max(...tally.slice(0, 4)) ? tally.indexOf(Math.max(...tally.slice(0, 4))) : 4, on = c === 2 ? '#000' : '#fff', best = s.lifts[0];
  const top = 800, img = await person(best ? findEx(best.exId)?.anim || 'squat' : 'run', c).catch(() => null);
  if (!canvas.isConnected) return;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.fillStyle = FIELD[c]; g.fillRect(0, 0, W, top);
  if (img) g.drawImage(img, W - 470, top - 460, 444, 460);
  put(month.slice(0, 4), M, 112, 58, 300, { color: on });
  put(nameOf(month).toLocaleUpperCase(), M, 330, 250, W - 2 * M, { color: on });
  put(String(s.count), M - 6, top - 128, 330, 420, { color: on });
  put((s.count === 1 ? 'session' : 'sessions').toUpperCase(), M, top - 52, 66, 420, { color: on });
  // The month as dots, in the colours of what you did.
  const rows = Math.ceil((s.lead + s.days.length) / 7), step = rows > 5 ? 50 : 56, y0 = top + 66;
  s.days.forEach((d, n) => {
    const at = s.lead + n, x = M + 22 + (at % 7) * 64, y = y0 + Math.floor(at / 7) * step;
    if (!d.length) { g.fillStyle = '#3a3d45'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); return; }
    d.forEach((k, j) => { const a = -Math.PI / 2 + (j * 2 * Math.PI) / d.length; g.fillStyle = DOT[k]; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 22, a, a + (2 * Math.PI) / d.length); g.fill(); });
  });
  numbers(s).slice(0, 4).forEach(([v, text], n) => { const x = 590 + (n % 2) * 226, y = top + 112 + Math.floor(n / 2) * 148; put(v, x, y, 92, 204); put(text, x, y + 38, 30, 204, { head: false, color: '#a9aeb6' }); });
  const from = top + 66 + rows * step + 14;
  s.lifts.forEach((l, n) => {
    const y = from + 34 + n * 62, w = put(liftText(l), W - M, y, 54, 460, { align: 'right' });
    put(l.name, M, y, 40, W - 2 * M - w - 40, { head: false, weight: 650 });
  });
  put('Gym log', W - M, 108, 36, 300, { head: false, weight: 700, color: on, align: 'right' });
}
const blobOf = () => new Promise((ok, no) => { const c = $('#monthpic'); if (c) c.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/png'); else no(new Error('no picture')); });
export const summaryActs = {
  async savePic() { try { saveFile(fileOf(await blobOf())); toast('Picture saved to your downloads'); } catch { toast('The picture couldn’t be saved.'); } },
  async sendPic() { try { await navigator.share({ files: [fileOf(await blobOf())] }); } catch (e) { if (e.name !== 'AbortError') summaryActs.savePic(); } },
};

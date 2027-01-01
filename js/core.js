// Shared by every screen: saved state, dialogs, formatting and the building blocks of the look.
import { records } from './bests.js';
import * as C from './calc.js';
import { toCode } from './code.js';
import { demo, EXERCISES, LIB, madeBy } from './data.js';
import { figure } from './figures.js';
import { LEON_WEEKS, leonWeek, phaseAt } from './leon.js';
import { MOVING, STRETCHES } from './muscles.js';
import { musicApp } from './music.js';
import { either, fromKey, keyOf, running, weekOf } from './schedule.js';
import * as S from './store.js';
import { firstIn, lastOf, left, midRound, nextIn } from './superset.js';

export const $ = (s, r = document) => r.querySelector(s);
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const dlg = $('#dlg');
/** Filled in by app.js: render redraws the screen, saved runs after each save, pick opens the exercise list. */
export const hooks = { render() {}, saved() {}, pick() {}, reached() {} };

/** This browser's storage, or a stand-in that forgets everything if it's blocked. */
export const store = (() => { try { localStorage.getItem(S.KEY); return localStorage; } catch { const m = new Map(); return { blocked: true, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) }; } })();
const first = S.load(store);
let saved = store.getItem(S.KEY);
export let state = first.state;
export const damaged = first.damaged;
export const setState = (s) => { state = s; tops = null; };
let tops = null;
/** Your personal bests, worked out again after anything is saved: { best, won } from bests.js. */
export const bests = () => (tops ??= records(state.sessions));
export function commit() {
  tops = null;
  const text = S.save(store, state);
  if (text) saved = text; else toast('Not saved: this browser’s storage is full or blocked.');
  hooks.saved();
}
/** Picks up what another window of the app has saved. Returns true if there was anything. */
export function sync() {
  const now = store.getItem(S.KEY);
  if (now === saved) return false;
  saved = now; setState(S.load(store).state);
  return true;
}

let toastT;
/** Shown as a popover so it sits above an open dialog. */
export function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  try { if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); } catch { /* older browsers show it as a plain box */ }
  clearTimeout(toastT); toastT = setTimeout(() => { t.textContent = ''; }, 4000);
}
let bannerT, grab = null;
const putAway = () => { const b = $('#banner'); clearTimeout(bannerT); b.classList.add('up'); bannerT = setTimeout(() => { b.textContent = ''; b.className = b.style.translate = ''; try { b.hidePopover(); } catch { /* wasn't a popover */ } }, 200); };
/** A message that drops down from the top of the screen, above any dialog. Tapping it runs `then`; swiping it up puts it away. */
export function dropDown(title, text, then) {
  const b = $('#banner');
  clearTimeout(bannerT); b.className = b.style.translate = '';
  b.innerHTML = `<button><img src="icons/icon-192.png" alt="" draggable="false"><span><b>${esc(title)}</b>${esc(text)}</span></button>`;
  try { if (b.matches(':popover-open')) b.hidePopover(); b.showPopover(); } catch { /* older browsers show it as a plain box */ }
  b.onpointerdown = (e) => { grab = { y: e.clientY, dy: 0 }; b.setPointerCapture?.(e.pointerId); };
  b.onpointermove = (e) => { if (grab) { grab.dy = Math.min(0, e.clientY - grab.y); b.style.translate = `0 ${grab.dy}px`; } };
  b.onpointerup = b.onpointercancel = (e) => { const dy = grab?.dy ?? 0; grab = null; if (dy < -24) putAway(); else { b.style.translate = ''; if (e.type === 'pointerup') { putAway(); then?.(); } } };
  b.onclick = (e) => { if (!e.detail) { putAway(); then?.(); } }; // from a keyboard or screen reader
  bannerT = setTimeout(putAway, 7000);
}
let leaving = 0;
/** True between the tap that changes screen and the new screen, so a double tap counts once. */
export const moving = () => performance.now() < leaving;
export const arrived = () => { leaving = 0; };
/** Opens a screen. `instead` takes the place of this one, so Back doesn't return to something finished. */
export const go = (h, instead) => { if (location.hash === h) return hooks.render(); leaving = performance.now() + 400; if (instead) location.replace(h); else location.hash = h; };

// Dialogs
let onForm = null;
export const submitDialog = (f) => onForm?.(f);
export function open(html, submit) { onForm = submit; dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
export const close = () => { dlg.close(); dlg.innerHTML = ''; onForm = null; };
export const buttons = (ok, cls = '') => `<div class="row end"><button type="button" class="btn alt" data-act="close">Cancel</button><button class="btn ${cls}">${ok}</button></div>`;
export const confirmBox = (title, text, ok, fn, cls = 'danger') => open(`<form class="stack"><h2>${esc(title)}</h2><p>${esc(text)}</p>${buttons(ok, cls)}</form>`, () => { close(); fn(); });

/** Has the phone agreed not to clear the app's data by itself? Null until it answers. */
let kept = null;
export const keptText = () => (kept === null ? '' : kept ? 'Your phone has agreed not to clear it to free up space.' : 'Your phone could still clear it to free up space. Putting the app on your home screen makes that less likely.');
/** Asks for that. Browsers often say no at first and yes once you use the app regularly, so it's asked again now and then. */
export async function keepData() {
  if (kept) return;
  try { kept = (await navigator.storage.persisted()) || (await navigator.storage.persist()); } catch { kept = false; }
  const p = $('#kept');
  if (p) p.textContent = keptText();
}
/** Adds exercises that came with a link, unless you have the same one. Returns their ids here: { theirs: yours }. */
export function mergeExercises(list) {
  const map = {};
  for (const e of list) {
    const same = state.exercises.find((x) => x.name === e.name && x.anim === e.anim && x.mode === e.mode);
    if (!same) state.exercises.push(e);
    map[e.id] = (same || e).id;
  }
  return map;
}

// Looking things up
let lately = null;
/** Remembers the exercise you last did a set of. */
export const didSet = (i) => { lately = i; };
/** Number of the exercise to do next: the rest of the one you were on, or the next in its superset, then the ones below it, then any you skipped. -1 when every set is done. */
export function current(a) {
  const at = a.items.indexOf(lately), on = at < 0 ? -1 : nextIn(a.items, at);
  if (on >= 0) return on;
  const from = at < 0 ? -1 : lastOf(a.items, at), below = a.items.findIndex((i, k) => k >= from && left(i)), n = below < 0 ? a.items.findIndex(left) : below;
  return n < 0 ? n : firstIn(a.items, n);
}
/** Partway through a round of a superset: go straight to the next exercise. */
export function inRound(a) {
  const at = a.items.indexOf(lately), n = current(a);
  return n > 0 && !!a.items[n].join && (at >= 0 ? midRound(a.items, at) : a.items[n - 1].sets.filter((s) => s.done).length > a.items[n].sets.filter((s) => s.done).length);
}
export const findEx = (id) => EXERCISES.find((e) => e.id === id) || state.exercises.find((e) => e.id === id);
export const body = () => ({ ...state.profile, kg: S.latestKg(state) });
export const wu = () => state.units.weight, du = () => state.units.dist;
export const RUN = { name: 'Run', color: 4, anim: 'run', says: 'Distance and pace', mins: 45 };
/** The figure for a whole workout: its first exercise, skipping short cardio and stretches that are there to warm up. */
export const faceOf = (items, find = findEx) => { const e = items.map((i) => [i, find(i.exId)]).filter(([, x]) => x); return (e.find(([i, x]) => i.reps > 300 || !(x.mode === 'cardio' || STRETCHES.has(x.anim) || (i.sets === 1 && MOVING.has(x.anim)))) || e[0])?.[1].anim || 'squat'; };
/** The video for an exercise in a workout: your own link, or else a built-in one. { url, text } or null. */
export const clipOf = (i) => { const own = S.safeUrl(i.video), d = demo(i.exId); return own ? { url: own, text: madeBy(own) ? `Video by ${madeBy(own)}` : 'Watch video' } : d && { url: d.url, text: `Video by ${d.by}` }; };
/** Offers a link through the phone's own share menu, or shows it to copy. */
export async function sendLink({ title, text, url, says }) {
  const local = /^(localhost|127\.|\[::1)/.test(location.hostname);
  if (navigator.share && !local) { try { return await navigator.share({ title, text, url }); } catch (e) { if (e.name === 'AbortError') return; } }
  open(`<form class="stack"><h2>Share ${esc(title)}</h2><p${local ? ' class="note"' : ''}>${local ? 'The app is running only on this computer, so this link won’t open for other people until it’s put online.' : says}</p><label>Link<input id="shareUrl" readonly value="${esc(url)}"></label>${buttons('Copy link')}</form>`, async () => {
    try { await navigator.clipboard.writeText(url); close(); toast('Link copied'); } catch { $('#shareUrl').select(); toast('Press and hold the link to copy it.'); }
  });
}
let message = '';
/** Makes a code for a workout ('w') or plan ('p') and shows it, ready to copy or send. */
export async function sendCode({ kind, title, packed, says }) {
  let code;
  try { code = await toCode(kind, packed); } catch { return toast('This browser is too old to make a code. Update it and try again.'); }
  const site = location.href.split('#')[0].split('?')[0];
  message = `${title}: a gym ${kind === 'p' ? 'plan' : 'workout'} for you. Open ${site}, go to Workouts, tap “Add with a code” and paste this in:\n\n${code}`;
  open(`<form class="stack"><h2>Share ${esc(title)}</h2><p>Send this code to a friend. In the app, they go to Workouts, tap “Add with a code” and paste it in.</p><label>Code<textarea id="shareCode" class="code" readonly rows="5">${code}</textarea></label><p class="soft small">${says}</p>${navigator.share ? `<button type="button" class="btn alt wide" data-act="sendMessage">${icon('share')}Send with instructions</button>` : ''}${buttons('Copy code')}</form>`, async () => {
    try { await navigator.clipboard.writeText(code); close(); toast('Code copied'); } catch { $('#shareCode').select(); toast('Press and hold the code to copy it.'); }
  });
}
export const codeActs = {
  async sendMessage() { try { await navigator.share({ text: message }); close(); } catch (e) { if (e.name !== 'AbortError') toast('That didn’t open. Copy the code instead.'); } },
};
/** Puts a file in your downloads. */
export function saveFile(file) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
/** Hands over a calendar file. Returns false if you changed your mind. */
export async function giveCalendar(body, name, said) {
  const file = new File([body], name, { type: 'text/calendar' });
  if (ios && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return false; } } else { saveFile(file); toast(said); }
  return true;
}
/** For plans that change from week to week, the week a workout is in today: { week, focus, how, … } or null. */
export function weekFor(wid) {
  if (!/^p-leon-/.test(wid)) return null;
  for (const r of running(state)) if (r.plan.weeks === LEON_WEEKS && r.plan.days.some((d) => d.wid === wid)) { const week = weekOf(r, today()); if (week) return { ...phaseAt(week), week }; }
  return null;
}
/** A workout's exercises with this week's changes. */
export const thisWeek = (wid, items) => { const w = weekFor(wid); return w ? leonWeek(items, w.week) : items; };
const ua = navigator.userAgent;
export const android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
export const canNotify = () => 'Notification' in window && 'serviceWorker' in navigator;
export const allowed = () => canNotify() && state.prefs.notify && Notification.permission === 'granted';
/** A button that opens a playlist in its music app. */
export const musicBtn = (url, cls = 'link') => { const { name, href } = musicApp(url, android); return `<a class="${cls}" href="${esc(href)}" ${href === url ? 'target="_blank" rel="noopener noreferrer"' : ''}>${icon('music')}${name ? `Play in ${name}` : 'Open playlist'}</a>`; };
/** The same for a workout or 'run', from the plan it's part of: the one chosen today, then the others you're following. */
export function musicFor(wid) {
  const has = (p) => p?.music && p.days.some((d) => d.wid === wid), on = running(state).map((r) => r.plan), p = [state.plans.find((x) => x.id === state.picks[today()]), ...on, ...state.plans].find(has);
  return p ? musicBtn(p.music) : '';
}
/** A planned session is either a workout id or 'run'. Ready-made plans may name workouts not added yet. */
export function what(wid) {
  if (wid === 'run') return RUN;
  const w = state.workouts.find((x) => x.id === wid) || LIB[wid];
  if (!w) return { name: 'Deleted workout', color: 4, anim: 'squat', says: '', mins: 45 };
  return { name: w.name, color: w.color, anim: faceOf(w.items), says: about({ ...w, items: thisWeek(wid, w.items) }), mins: Math.max(30, Math.ceil(guessMs(w) / 900000) * 15) };
}
/** A planned slot's name: its workout, or "Push, Pull or Legs" while there's a choice to make. */
export const slotName = (x) => (x.open ? either(x.options.map((o) => what(o.wid).name)) : what(x.wid).name);
/** Modes whose reps are really seconds. */
export const isTimed = (mode) => mode === 'time' || mode === 'cardio';
/** Rough length: 4 seconds a rep plus breaks. A superset has one break a round. */
export const guessMs = (w, find = findEx) => w.items.reduce((t, i, n, l) => t + i.sets * ((isTimed(find(i.exId).mode) ? i.reps : i.reps * 4) + (l[n + 1]?.join ? 0 : i.rest)), 0) * 1000;
export const about = (w, find) => `${w.items.length} exercise${w.items.length === 1 ? '' : 's'}, about ${Math.max(1, Math.round(guessMs(w, find) / 60000))} min`;
export const guessKcal = (w) => C.calories(body(), C.EFFORT[w.effort].met, guessMs(w));

// Formatting
export const kg = (n) => `${C.fmtWeight(n, wu())} ${wu()}`;
export const km = (m) => `${C.fmtDist(m, du())} ${du()}`;
export const paceText = (s) => `${C.clock(Math.round(s) * 1000)} /${du()}`;
export const dateText = (t) => new Date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
export const today = () => keyOf(new Date());
export const dateMs = (v) => (!v || v === today() ? Date.now() : fromKey(v, '12:00').getTime());
export const keyText = (k, o = { weekday: 'long', day: 'numeric', month: 'long' }) => fromKey(k).toLocaleDateString(undefined, o);
export const timeText = (t) => fromKey('2000-01-01', t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
export const whenText = (k, t) => { const n = Math.round((fromKey(k) - fromKey(today())) / 86400000); return `${n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : keyText(k, n < 7 ? { weekday: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' })} at ${timeText(t)}`; };
/** Minutes for a box you can type in. */
export const minutes = (sec) => String(Number((sec / 60).toFixed(1)));
/** Minutes, for cardio: "10 min" or "7:30" */
export const minText = (sec) => (sec % 60 ? C.clock(sec * 1000) : `${sec / 60} min`);
/** Seconds, for holds and runs: "45 s" or "20 min" */
const secText = (n) => (n >= 120 ? minText(n) : `${n} s`);
export const setText = (s, mode) => (mode === 'cardio' ? [minText(s.r ?? 0), s.d && km(s.d), s.g && `${s.g}% incline`].filter(Boolean).join(', ') : mode === 'time' ? secText(s.r ?? 0) : s.w ? `${C.fmtWeight(s.w, wu())} × ${s.r ?? 0}` : `${s.r ?? 0} reps`);

/** "4 × 8 at 60 kg" or "3 × 8–12" */
export const goal = (e, i) => (e.mode === 'cardio' ? `${i.sets > 1 ? `${i.sets} × ` : ''}${minText(i.reps)}` : e.mode === 'time' && i.sets === 1 && i.reps >= 60 ? minText(i.reps) : e.mode === 'reps' && i.reps === 1 ? `${i.sets} time${i.sets === 1 ? '' : 's'}` : `${i.sets} × ${i.low ? `${e.mode === 'time' ? C.clock(i.low * 1000) : i.low}–` : ''}${e.mode === 'time' ? C.clock(i.reps * 1000) : i.reps}${e.mode === 'weight' && i.weight ? ` at ${kg(i.weight)}` : ''}`);
/** "2.5 kg heavier than last time", or '' when there's nothing to compare. */
export function changeText(now, before, mode) {
  if (mode === 'cardio') {
    const a = C.cardio(now), b = C.cardio(before), far = a.d && b.d ? a.d - b.d : 0, t = a.r - b.r;
    if (Math.abs(far) >= 10) return `${km(Math.abs(far))} ${far > 0 ? 'further' : 'less'} than last time`;
    return Math.abs(t) < 1 ? 'Same as last time' : `${C.clock(Math.abs(t) * 1000)} ${t > 0 ? 'longer' : 'shorter'} than last time`;
  }
  const d = C.change(now, before);
  if (!d) return '';
  if (d.w) return `${kg(Math.abs(d.w))} ${d.w > 0 ? 'heavier' : 'lighter'} than last time`;
  const unit = mode === 'time' ? 'second' : 'rep', n = Math.abs(d.r);
  return n ? `${n} ${unit}${n === 1 ? '' : 's'} ${d.r > 0 ? 'more' : 'fewer'} than last time` : 'Same as last time';
}

// Personal bests, in words
/** Your best so far at an exercise: "62.5 kg × 8" */
export const bestText = (b, mode) => (mode === 'cardio' ? (b.d ? km(b.d) : minText(b.r)) : mode === 'time' ? secText(b.r) : b.w ? `${kg(b.w)} × ${b.wr}` : `${b.r} reps`);
/** A record: "Heaviest yet: 65 kg × 5" */
export const recordText = (r) => ({ weight: () => `Heaviest yet: ${kg(r.w)} × ${r.r}`, reps: () => `Strongest set yet: ${kg(r.w)} × ${r.r}`, count: () => `Most reps yet: ${r.r}`, time: () => `Longest yet: ${secText(r.r)}`, far: () => `Furthest yet: ${km(r.d)}`, long: () => `Longest yet: ${minText(r.r)}` })[r.kind]();
/** Keeps "65 kg × 8" on one line. */
export const tight = (text) => text.replace(/ (?=kg|lb|×)|(?<=×) /g, '\u00a0');
export const wonLine = (text) => `<p class="won">${icon('cup')}<span>${tight(text)}</span></p>`;
export const newBests = (n) => `${n} new best${n === 1 ? '' : 's'}`;

// Look
const ICONS = {
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', clock: 'M12 7.5V12l3 2M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17', note: 'M6 3.5h12v17H6zM9.5 8.5h5M9.5 12h5M9.5 15.5h3',
  pause: 'M8.5 5v14M15.5 5v14', play: 'M8 5l11 7-11 7z', share: 'M12 15V4M8 7.5L12 3.5l4 4M5 12v8h14v-8', edit: 'M4 20h4L19.5 8.5l-4-4L4 16zM13 7l4 4', copy: 'M9 9h11v11H9zM5.5 15H4V4h11v1.5',
  music: 'M9 17.5V6l10.5-2.5v11.5M9 17.5a2.7 2.5 0 1 1-5.4 0a2.7 2.5 0 1 1 5.4 0M19.5 15a2.7 2.5 0 1 1-5.4 0a2.7 2.5 0 1 1 5.4 0', lock: 'M6 10.5h12V20H6zM8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3M12 14v2.5',
  link: 'M9.5 14.5l5-5M8 11l-2.5 2.5a3.5 3.5 0 0 0 5 5L13 16M16 13l2.5-2.5a3.5 3.5 0 0 0-5-5L11 8', plate: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17M12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5', flame: 'M12 3.5c.8 3.8 5.5 5.3 5.5 10.8a5.5 5.5 0 0 1-11 0c0-2.4 1.4-3.9 2.4-4.8.3 1.4.9 2.1 1.7 2.4-.3-3.4.3-6 1.4-8.4z', save: 'M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14',
  swap: 'M7.5 4L4 7.5 7.5 11M4 7.5h14M16.5 13l3.5 3.5-3.5 3.5M20 16.5H6', cup: 'M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0zM7.5 5.5h-3V7a3 3 0 0 0 3 3M16.5 5.5h3V7a3 3 0 0 1-3 3M12 14v4.5M8.5 20h7',
  trash: 'M4.5 7h15M9.5 7V4h5v3M6.5 7l1 13h9l1-13', next: 'M9 5l7 7-7 7', back: 'M15 5l-7 7 7 7', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', video: 'M3.5 6.5h11v11h-11zM14.5 11l6-3.5v9l-6-3.5',
};
export const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;
/** A note as it was written, line breaks kept. */
export const said = (note, when = '') => (note ? `<p class="said">${esc(note)}${when ? `<span class="soft small">${when}</span>` : ''}</p>` : '');
/** A box that saves while you type. `key` says what the note belongs to; see saveNote in app.js. */
export const noteBox = (key, label, value, hint = '') => `<label>${label}<textarea id="note-${esc(key)}" data-note="${esc(key)}" rows="2" maxlength="1000" placeholder="${hint}">${esc(value)}</textarea></label>`;
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const fig = (a) => figure(a, { still: calm.matches });
export const still = (a, at = 0.5) => figure(a, { still: true, at });
/** The colour block with a figure. `more` sits above the link that covers the poster. */
export const poster = ({ color, name, says = '', anim, href, tag = 'h2', cls = '', more = '', top = '', moves = false }) => `<div class="poster c${color} ${cls}">${moves ? fig(anim) : still(anim, 0.7)}<div class="words">${top}<${tag}${name.length > 14 ? ' class="long"' : ''}>${href ? `<a href="${href}">${esc(name)}</a>` : esc(name)}</${tag}>${says ? `<p>${esc(says)}</p>` : ''}</div>${more}</div>`;
export const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>';
export const playBtn = (wid, name) => `<button class="play" data-act="begin" data-wid="${wid}" aria-label="Start ${esc(name)}">${PLAY}</button>`;
export const train = (cur) => `<div class="seg">${[['workouts', 'Workouts'], ['plans', 'Plans'], ['run', 'Runs']].map(([k, t]) => `<a href="#/${k}" ${k === cur ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</div>`;
export const gone = (t) => `<div class="stack"><h1>Nothing to show</h1><p>${t}</p><a class="btn" href="#/today">Go to Today</a></div>`;
export const needStats = () => (C.restingPerDay(body()) ? '' : '<p class="note">Add your height and weight to see calorie estimates. <a href="#/you">Add them</a></p>');

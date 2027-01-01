// Live distance and pace for outdoor runs, from the phone's GPS. Nothing leaves the phone.
import * as C from './calc.js';
import { $, buttons, close, commit, dlg, du, hooks, icon, km, open, paceText, state, toast } from './core.js';
import { addFix, lift, newTrack, readRoute } from './track.js';

const can = 'geolocation' in navigator;
/** A run that GPS can measure: outdoors, or about to be. */
export const outdoors = (a) => (a ? a.type === 'run' && a.place !== 'treadmill' : state.prefs.place !== 'treadmill');
let watch = null, blocked = false, good = 0, savedAt = 0, hiddenAt = 0, granted = false, where = '';
navigator.permissions?.query({ name: 'geolocation' }).then((p) => { const set = () => { granted = p.state === 'granted'; if (granted) blocked = false; gpsSync(where); }; p.onchange = set; set(); }, () => {});

/** Turns GPS on for a run that's going, and off when it's paused or over. Before a run, warms it up if it's already allowed. */
export function gpsSync(route) {
  where = route;
  const a = state.active, want = can && !blocked && outdoors(a) && (a ? !a.pausedAt : route === 'run' && granted);
  if (!want && watch !== null) { navigator.geolocation.clearWatch(watch); watch = null; good = 0; if (a?.track) lift(a.track); }
  if (want && watch === null) watch = navigator.geolocation.watchPosition(onFix, (e) => { if (e.code === 1) { blocked = true; gpsSync(where); } paintRun(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
}
function onFix({ coords: c }) {
  const a = state.active, now = Date.now();
  if (!a) { if (c.accuracy <= 25) good = now; return paintRun(); }
  if (!outdoors(a) || a.pausedAt) return;
  const t = a.track ??= newTrack();
  if (addFix(t, { lat: c.latitude, lon: c.longitude, acc: c.accuracy, t: now }, C.elapsed(a, now))) good = now;
  if (a.goal && !a.hit && t.m >= a.goal) { a.hit = true; commit(); savedAt = now; hooks.reached(a.goal); }
  else if (now - savedAt > 15000) { savedAt = now; commit(); } // so closing the app by accident loses very little
  paintRun();
}
document.addEventListener('visibilitychange', () => {
  const a = state.active, on = outdoors(a) && a?.track && !a.pausedAt && watch !== null;
  if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); if (on) commit(); }
  else if (on && Date.now() - hiddenAt > 15000) toast('GPS stops while the app is closed. The gap gets joined with a straight line.');
});

const far = (a) => a.track?.m || 0;
const shown = (m) => C.toDist(m, du()).toFixed(2);
const avg = (a) => (far(a) >= 50 ? C.clock(Math.round(C.pace(far(a), C.elapsed(a, Date.now()), du())) * 1000) : '–');
function signal(a) {
  if (!can) return 'This browser can’t use GPS. You’ll enter the distance when you finish.';
  if (blocked) return 'Location is off for this app, so you’ll enter the distance when you finish. To use GPS, allow location in your browser’s site settings.';
  if (a?.pausedAt) return 'Paused. Distance isn’t counting.';
  if (!a) return !granted ? 'GPS measures your distance and pace. Your phone will ask to use your location.' : good ? 'GPS is ready.' : 'Finding GPS. It’s quickest outdoors.';
  if (!good) return 'Finding GPS. Your distance starts once it’s found.';
  return Date.now() - good > 12000 ? 'The GPS signal is weak. Distance catches up when it’s back.' : 'GPS is on. Keep the app open: tap the padlock and it can go in your pocket.';
}
/** For the lock screen. */
export const runFace = (a) => (outdoors(a) && a.track ? `${shown(far(a))}${a.goal && !a.hit ? ` of ${km(a.goal)}` : ` ${du()}`}${far(a) >= 50 ? `, ${avg(a)} /${du()}` : ''}` : '');
export function paintRun() {
  const a = state.active, put = (k, v) => { const e = $(`[data-run=${k}]`); if (e && e.textContent !== v) e.textContent = v; };
  put('signal', signal(a));
  if (!a || !outdoors(a)) return;
  put('dist', shown(far(a))); put('pace', avg(a));
  if (a.goal) { put('left', far(a) >= a.goal ? 'Goal reached' : `${shown(a.goal - far(a))} ${du()} to go`); const b = $('[data-run=bar]'); if (b) b.style.width = `${Math.min(100, (100 * far(a)) / a.goal)}%`; }
}
/** Distance and pace, for the big card on the run screen. */
export const runNumbers = () => (can ? `<div class="runnow"><div><b data-run="dist"></b><span>${du()}</span></div><div><b data-run="pace"></b><span>/${du()} average</span></div></div>` : '');
/** The goal and the GPS signal, for under it. */
export function runNotes(a) {
  const goal = a ? a.goal : state.prefs.goal;
  return `${can ? `<section class="panel stack"><div class="row ends"><div><h2>Distance goal</h2><p class="soft small">${a && goal ? '<span data-run="left"></span>' : goal ? `Buzzes when you reach ${km(goal).replace(' ', '\u00a0')}` : 'Buzzes when you get there'}</p></div><button class="link" id="goal" data-act="goal">${icon(goal ? 'edit' : 'plus')}${goal ? km(goal) : 'Set'}</button></div>${a && goal ? '<div class="goalbar"><i data-run="bar"></i></div>' : ''}</section>` : ''}<p class="soft" data-run="signal"></p>`;
}

const near = (v, u) => v.toFixed(3) === u.toFixed(3);
export const gpsActs = {
  goal() {
    const a = outdoors(state.active) ? state.active : null, now = (a ? a.goal : state.prefs.goal) || 0, half = du() === 'mi' ? 13.1 : 21.1;
    open(`<form class="stack"><h2>Distance goal</h2><p>Your phone buzzes and beeps when you’ve run this far.</p><div class="grid3 breaks">${[0, 1, 3, 5, 10, half].map((n) => `<button type="button" class="btn alt" data-act="goalPick" data-n="${n}">${n ? `${n} ${du()}` : 'No goal'}</button>`).join('')}</div>
      <label>Or type a distance (${du()})<input name="far" inputmode="decimal" autocomplete="off" value="${now ? C.fmtDist(now, du()) : ''}"></label>${buttons('Save goal')}</form>`, (f) => {
      const n = f.far.trim() ? C.parseNum(f.far) : 0, m = n === null ? -1 : C.fromDist(n, du());
      if (m && (m < 100 || m > 1e6)) return toast(`Enter a distance in ${du() === 'mi' ? 'miles' : 'km'}, like 5.`);
      const keep = now && f.far === C.fmtDist(now, du()) ? now : m, set = (o) => { if (keep) o.goal = keep; else delete o.goal; };
      set(state.prefs);
      if (a && state.active === a) { set(a); delete a.hit; if (keep && far(a) >= keep) a.hit = true; }
      commit(); close(); hooks.render(); toast(keep ? `Goal set: ${km(keep)}` : 'No distance goal');
    });
    const form = $('form', dlg);
    form.oninput = () => { const v = C.parseNum(form.far.value) || 0; for (const b of form.querySelectorAll('[data-n]')) b.setAttribute('aria-pressed', near(+b.dataset.n, v)); };
    form.oninput();
  },
  goalPick({ n }) { const f = $('form', dlg); f.far.value = +n ? n : ''; f.oninput(); },
};

/** A saved run's route, drawn as a line, and its time for each km or mile. */
export function runExtras(r) {
  const s = r.splits?.[du()] || [], best = Math.min(...s);
  return `${r.route ? routePic(readRoute(r.route)) : ''}${s.length ? `<div><h3>Time for each ${du() === 'mi' ? 'mile' : 'km'}</h3><ol class="splits">${s.map((x, i) => `<li ${x === best && s.length > 1 ? 'class="top"' : ''}><span>${i + 1}</span><b>${C.clock(x * 1000)}</b></li>`).join('')}</ol></div>` : ''}`;
}
function routePic(l) {
  if (l.length < 2) return '';
  const W = 320, H = 190, P = 14, k = Math.cos((l[0][0] * Math.PI) / 180), xs = l.map((p) => p[1] * k), ys = l.map((p) => -p[0]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  const z = Math.min((W - 2 * P) / (w || 1e-9), (H - 2 * P) / (h || 1e-9)), at = (i) => [(W - w * z) / 2 + (xs[i] - x0) * z, (H - h * z) / 2 + (ys[i] - y0) * z].map((n) => n.toFixed(1)), [a, b] = [at(0), at(l.length - 1)];
  return `<svg class="route" viewBox="0 0 ${W} ${H}" role="img" aria-label="The shape of your route, with north at the top"><polyline points="${l.map((_, i) => at(i).join()).join(' ')}"/><circle cx="${b[0]}" cy="${b[1]}" r="6"/><circle class="from" cx="${a[0]}" cy="${a[1]}" r="6"/></svg><p class="routekey small soft"><span><i class="from"></i>Start</span><span><i></i>Finish</span></p>`;
}

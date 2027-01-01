// Live distance, pace and hills for outdoor runs, from the phone's GPS. Nothing leaves the phone.
// In a browser the page does the measuring, so it has to stay open. The iPhone app does it for the page, so it carries on
// with the phone locked or another app open, and the page catches up afterwards (see ask and take).
import * as C from './calc.js';
import { $, buttons, close, commit, dlg, du, hooks, icon, km, open, paceText, state, toast } from './core.js';
import { paceChart, reading, rises, routeByPace, slopeText, tall } from './pace.js';
import { addFix, climbs, lift, newTrack, paceNow, profile, readRoute, slope } from './track.js';

const phone = window.gymPhone?.canTrack ? window.gymPhone : null, can = !!phone || 'geolocation' in navigator;
/** A run that GPS can measure: outdoors, or about to be. */
export const outdoors = (a) => (a ? a.type === 'run' && a.place !== 'treadmill' : state.prefs.place !== 'treadmill');
let watch = null, blocked = false, good = 0, savedAt = 0, hiddenAt = 0, granted = phone?.place === 'granted', where = '', vague = phone?.place === 'vague', asked = '';
if (phone) addEventListener('gymphone', ({ detail: d }) => {
  if (d.place) { granted = d.place === 'granted'; blocked = d.place === 'denied'; vague = d.place === 'vague'; asked = ''; gpsSync(where); paintRun(); }
  if (d.moved) ask();
  if (d.fixes) { for (const [t, lat, lon, acc, alt, altAcc] of d.fixes) take({ t, lat, lon, acc, alt, altAcc }); if (d.fixes.length) saveSoon(); if (d.more) ask(); paintRun(); }
});
else navigator.permissions?.query({ name: 'geolocation' }).then((p) => { const set = () => { granted = p.state === 'granted'; if (granted) blocked = false; gpsSync(where); }; p.onchange = set; set(); }, () => {});

/** Turns GPS on for a run that's going, and off when it's paused or over. Before a run, warms it up if it's already allowed. */
export function gpsSync(route) {
  where = route;
  const a = state.active, want = can && !blocked && outdoors(a) && (a ? !a.pausedAt : route === 'run' && granted);
  if (phone) return follow(want ? (a ? 'run' : 'ready') : 'off', a);
  if (!want && watch !== null) { navigator.geolocation.clearWatch(watch); watch = null; good = 0; if (a?.track) lift(a.track); }
  if (want && watch === null) watch = navigator.geolocation.watchPosition(onFix, (e) => { if (e.code === 1) { blocked = true; gpsSync(where); } paintRun(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
}
/** Asks the iPhone app to measure, get ready or stop, once each time that changes. */
function follow(mode, a) {
  const job = JSON.stringify([mode, a?.startedAt, a?.goal, a?.hit]);
  if (job === asked) return;
  asked = job;
  if (mode === 'off') { good = 0; if (a?.track) { lift(a.track); a.track.seen = Date.now(); } }
  phone.track(mode === 'run' ? { mode, run: a.startedAt, goal: a.goal && !a.hit ? { left: a.goal - far(a), title: `${km(a.goal)} done`, text: 'Keep going, or finish your run.' } : null } : { mode, ...(a && { run: a.startedAt }) }); // told which run is only paused, or the phone forgets it
  if (mode === 'run') ask();
}
/** Gets the readings it has taken since the last one used here. */
const ask = () => { const a = state.active; phone.ask(a && outdoors(a) ? a.track?.seen ?? a.startedAt : Date.now() - 5000); };
const onFix = ({ coords: c }) => { take({ t: Date.now(), lat: c.latitude, lon: c.longitude, acc: c.accuracy, alt: c.altitude, altAcc: c.altitudeAccuracy }); if (state.active) saveSoon(); paintRun(); };
function take(f) {
  const a = state.active;
  if (!a) { if (f.acc <= 25) good = f.t; return; }
  if (!outdoors(a) || a.pausedAt) return;
  const t = a.track ??= newTrack();
  if (phone) { if (f.t <= (t.seen ?? a.startedAt)) return; t.seen = f.t; }
  if (addFix(t, f, C.elapsed(a, f.t))) good = f.t;
  if (a.goal && !a.hit && t.m >= a.goal) { a.hit = true; commit(); savedAt = Date.now(); if (Date.now() - f.t < 30000) hooks.reached(a.goal); } // the iPhone app has already said so if it was a while ago
}
/** Saved every so often, so closing the app by accident loses very little. */
function saveSoon() { if (Date.now() - savedAt > 15000) { savedAt = Date.now(); commit(); } }
document.addEventListener('visibilitychange', () => {
  if (phone) { if (document.visibilityState === 'visible' && state.active) ask(); return; }
  const a = state.active, on = outdoors(a) && a?.track && !a.pausedAt && watch !== null;
  if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); if (on) commit(); }
  else if (on && Date.now() - hiddenAt > 15000) toast('GPS stops while the app is closed. The gap gets joined with a straight line.');
});

const far = (a) => a.track?.m || 0;
const shown = (m) => C.toDist(m, du()).toFixed(2);
/** Pace right now and the hill you're on. Only worked out again once there's something new. */
let live = {};
function nowOf(a) {
  const pts = a.track?.pts || [], secs = Math.floor(C.elapsed(a, Date.now()) / 1000);
  if (live.pts !== pts || live.n !== pts.length) live = { pts, n: pts.length, hill: slope(pts), climbed: pts.length ? climbs(a.track) : null };
  const p = paceNow(pts, secs);
  return { ...live, pace: p ? C.clock(Math.round(C.pace(1, p * 1000, du())) * 1000) : '–' };
}
const avg = (a) => (far(a) >= 50 ? C.clock(Math.round(C.pace(far(a), C.elapsed(a, Date.now()), du())) * 1000) : '–');
function signal(a) {
  if (!can) return 'This browser can’t use GPS. You’ll enter the distance when you finish.';
  if (phone && vague) return 'Precise Location is off, so distance can’t be measured. Turn it on in Settings, Gym log, Location.';
  if (phone && blocked) return 'Location is off for Gym log, so you’ll enter the distance when you finish. To use GPS, allow it in Settings, Gym log, Location.';
  if (blocked) return 'Location is off for this app, so you’ll enter the distance when you finish. To use GPS, allow location in your browser’s site settings.';
  if (a?.pausedAt) return 'Paused. Distance isn’t counting.';
  if (!a) return !granted ? 'GPS measures your distance, pace and hills. Your phone will ask to use your location.' : good ? 'GPS is ready.' : 'Finding GPS. It’s quickest outdoors.';
  if (!good) return 'Finding GPS. Your distance starts once it’s found.';
  return Date.now() - good > 12000 ? 'The GPS signal is weak. Distance catches up when it’s back.' : phone ? 'GPS is on. You can lock your phone or use other apps, and it keeps measuring.' : 'GPS is on. Keep the app open: tap the padlock and it can go in your pocket.';
}
let drawn = 0, drawnAt = 0;
/** For the lock screen. */
export const runFace = (a) => (outdoors(a) && a.track ? `${shown(far(a))}${a.goal && !a.hit ? ` of ${km(a.goal)}` : ` ${du()}`}${far(a) >= 50 ? ((n) => `, ${n.pace === '–' ? `${avg(a)} /${du()} average` : `${n.pace} /${du()} now`}`)(nowOf(a)) : ''}` : '');
export function paintRun() {
  const a = state.active, put = (k, v) => { const e = $(`[data-run=${k}]`); if (e && e.textContent !== v) e.textContent = v; };
  put('signal', signal(a));
  if (!a || !outdoors(a)) return;
  put('dist', shown(far(a))); put('pace', avg(a));
  const n = nowOf(a), box = $('[data-run=story]'), prof = box && !reading() && (Date.now() - drawn > 5000 || n.n - drawnAt > 15) && profile(a.track?.pts || []);
  put('now', n.pace); put('hill', n.climbed ? slopeText(n.hill) : ''); put('climbed', n.climbed ? `climbed ${tall(n.climbed.up)}` : '');
  if (prof) { drawn = Date.now(); drawnAt = n.n; box.innerHTML = paceChart(prof, n.climbed, 'Pace so far'); }
  if (a.goal) { put('left', far(a) >= a.goal ? 'Goal reached' : `${shown(a.goal - far(a))} ${du()} to go`); const b = $('[data-run=bar]'); if (b) b.style.width = `${Math.min(100, (100 * far(a)) / a.goal)}%`; }
}
/** Distance, pace and hill, for the big card on the run screen. */
export function runNumbers() { drawn = drawnAt = 0; return can ? `<div class="runnow"><div><b data-run="dist"></b><span>${du()}</span></div><div><b data-run="now"></b><span>/${du()} now</span></div><div><b data-run="pace"></b><span>/${du()} average</span></div><div class="hillnow"><b data-run="hill"></b><span data-run="climbed"></span></div></div>` : ''; }
/** Filled in once you've gone far enough to compare one part with another. */
export const runStory = () => (can ? '<div data-run="story"></div>' : '');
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
  const s = r.splits?.[du()] || [], best = Math.min(...s), rise = rises(r.prof, s.length), hills = 'up' in r ? { up: r.up, down: r.down } : null;
  return `${r.prof ? paceChart(r.prof, hills) : hills ? `<p>Climbed ${tall(hills.up)}, came down ${tall(hills.down)}.</p>` : ''}${r.route ? routePic(readRoute(r.route), r) : ''}${s.length ? `<div><h3>Time for each ${du() === 'mi' ? 'mile' : 'km'}</h3><ol class="splits">${s.map((x, i) => `<li ${x === best && s.length > 1 ? 'class="top"' : ''}><span>${i + 1}</span><b>${C.clock(x * 1000)}</b>${Math.abs(rise[i]) >= 5 ? `<small>${rise[i] > 0 ? 'up' : 'down'} ${tall(Math.abs(rise[i]))}</small>` : ''}</li>`).join('')}</ol></div>` : ''}`;
}
function routePic(l, r) {
  if (l.length < 2) return '';
  const W = 320, H = 190, P = 14, k = Math.cos((l[0][0] * Math.PI) / 180), xs = l.map((p) => p[1] * k), ys = l.map((p) => -p[0]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  const z = Math.min((W - 2 * P) / (w || 1e-9), (H - 2 * P) / (h || 1e-9)), at = ([lat, lon]) => [(W - w * z) / 2 + (lon * k - x0) * z, (H - h * z) / 2 + (-lat - y0) * z].map((n) => n.toFixed(1)), a = at(l[0]), b = at(l.at(-1));
  return `<svg class="route" viewBox="0 0 ${W} ${H}" role="img" aria-label="The shape of your route, with north at the top">${routeByPace(l, r.prof, r.m).map((p) => `<polyline class="${p.kind}" points="${p.line.map((q) => at(q).join()).join(' ')}"/>`).join('')}<circle cx="${b[0]}" cy="${b[1]}" r="6"/><circle class="from" cx="${a[0]}" cy="${a[1]}" r="6"/></svg><p class="routekey small soft"><span><i class="from"></i>Start</span><span><i></i>Finish</span>${r.prof ? '<span><i class="quick"></i>Quicker</span><span><i class="slow"></i>Slower</span>' : ''}</p>`;
}

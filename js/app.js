import * as C from './calc.js';
import { EXERCISES, MODES } from './data.js';
import { ANIMS, ANIM_NAMES, figure } from './figures.js';
import * as S from './store.js';
import { codeFrom, decodeWorkout, encodeWorkout } from './share.js';
import { bindCharts, lineChart, resetCharts } from './charts.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const app = $('#app'), dock = $('#dock'), dlg = $('#dlg');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const fig = (a) => figure(a, { still: calm.matches });
const PLATES = ['--red', '--blue', '--yellow', '--green', '--ink'];
const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l5 5L19 7"/></svg>';

let { state, damaged } = S.load(localStorage);
let draft = null, lastLift = null, lastSummary = null;
const findEx = (id) => EXERCISES.find((e) => e.id === id) || state.exercises.find((e) => e.id === id);
const allEx = () => [...state.exercises, ...EXERCISES];
const body = () => ({ ...state.profile, kg: S.latestKg(state) });
const wu = () => state.units.weight, du = () => state.units.dist;
const kg = (n) => `${C.fmtWeight(n, wu())} ${wu()}`;
const km = (m) => `${C.fmtDist(m, du())} ${du()}`;
const paceText = (s) => `${C.clock(Math.round(s) * 1000)} /${du()}`;
const dateText = (t) => new Date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const dateMs = (v) => (!v || v === today() ? Date.now() : new Date(v + 'T12:00').getTime());

function commit() {
  if (!S.save(localStorage, state)) toast('Not saved: this browser’s storage is full or blocked.');
}
let toastT;
function toast(msg) { $('#toast').textContent = msg; clearTimeout(toastT); toastT = setTimeout(() => { $('#toast').textContent = ''; }, 4000); }
const go = (h) => { if (location.hash === h) render(); else location.hash = h; };

// ---------- Dialogs ----------
let onForm = null;
function open(html, submit) { onForm = submit; dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); }
const close = () => { dlg.close(); dlg.innerHTML = ''; onForm = null; };
const buttons = (ok, cls = '') => `<div class="row" style="justify-content:flex-end"><button type="button" class="btn alt" data-act="close">Cancel</button><button class="btn ${cls}">${ok}</button></div>`;
const confirmBox = (title, text, ok, fn, cls = 'danger') => open(`<form class="stack"><h2>${esc(title)}</h2><p>${esc(text)}</p>${buttons(ok, cls)}</form>`, () => { close(); fn(); });

// ---------- Shared pieces ----------
const barbell = (items, mini) => `<div class="bar ${mini ? 'mini' : ''}" aria-hidden="true">${items.map((i, n) => {
  const sets = Array.isArray(i.sets) ? i.sets.length : i.sets;
  const fill = Array.isArray(i.sets) ? (100 * i.sets.filter((s) => s.done).length) / sets : 100;
  return `<span class="plate-side" style="--c:var(${PLATES[n % 5]});--fill:${fill}%;height:${Math.min(100, 38 + sets * 12)}%"></span>`;
}).join('')}</div>`;
const amount = (e, i) => `${i.sets} × ${e.mode === 'time' ? C.clock(i.reps * 1000) : i.reps}`;
const video = (url, text = 'Watch video') => (S.safeUrl(url) ? `<a class="link" href="${esc(S.safeUrl(url))}" target="_blank" rel="noopener noreferrer">${text}</a>` : '');
/** Rough length: 4 seconds a rep plus breaks. */
const guessMs = (w) => w.items.reduce((t, i) => t + i.sets * ((findEx(i.exId).mode === 'time' ? i.reps : i.reps * 4) + i.rest), 0) * 1000;
function about(w) {
  const ms = guessMs(w), k = C.calories(body(), C.EFFORT[w.effort].met, ms);
  return `About ${Math.max(1, Math.round(ms / 60000))} min${k ? `, ${Math.round(k)} kcal` : ''}. ${C.EFFORT[w.effort].label} effort.`;
}
const exRows = (w, find = findEx) => w.items.map((i) => { const e = find(i.exId); return `<li class="ex">${fig(e.anim)}<div class="grow"><h3>${esc(e.name)}</h3><p>${amount(e, i)}</p><p class="soft small">${i.rest ? C.clock(i.rest * 1000) + ' break' : 'No break'}</p>${video(i.video)}</div></li>`; }).join('');
const needStats = () => (C.restingPerDay(body()) ? '' : '<p class="note">Add your height and weight to see calorie estimates. <a href="#/you">Add them</a></p>');

// ---------- Views ----------
const views = {
  workouts: () => `<div class="head"><h1>Workouts</h1><button class="btn" data-act="new">New workout</button></div>
    <div class="stack">${needStats()}
    ${draft ? `<p class="note">You have unsaved changes to “${esc(draft.name || 'New workout')}”. <a href="#/edit/${draft.id}">Keep editing</a></p>` : ''}
    ${state.workouts.length ? `<ul class="list">${state.workouts.map((w) => `<li class="workout"><a href="#/workout/${w.id}"><h2>${esc(w.name)}</h2>${barbell(w.items, 1)}<p class="soft small">${w.items.length} exercise${w.items.length === 1 ? '' : 's'}. ${about(w)}</p></a><button class="btn" data-act="start" data-id="${w.id}" aria-label="Start ${esc(w.name)}">Start</button></li>`).join('')}</ul>` : '<p class="sheet">No workouts yet. Make a new one, or add one from a link.</p>'}
    <div><button class="link" data-act="paste">Add a workout from a link</button></div></div>`,

  workout(id) {
    const w = state.workouts.find((x) => x.id === id);
    if (!w) return gone('That workout isn’t here any more.');
    return `<a class="link" href="#/workouts">All workouts</a><h1>${esc(w.name)}</h1>${barbell(w.items)}
      <p class="soft">${about(w)}</p>${video(w.video, 'Watch workout video')}
      <div class="stack" style="margin-top:14px"><button class="btn big wide" data-act="start" data-id="${w.id}">Start workout</button>
      <div class="grid3"><button class="btn alt" data-act="share" data-id="${w.id}">Share</button><a class="btn alt" href="#/edit/${w.id}">Edit</a><button class="btn alt" data-act="copy" data-id="${w.id}">Copy</button></div>
      <ul class="list sheet">${exRows(w)}</ul><div><button class="link danger" data-act="delWorkout" data-id="${w.id}">Delete workout</button></div></div>`;
  },

  edit(id) {
    if (draft?.id !== id) {
      const w = state.workouts.find((x) => x.id === id);
      if (!w) return gone('That workout isn’t here any more.');
      draft = structuredClone(w);
    }
    const f = (i, k, label, v) => `<label>${label}<input id="d${i}${k}" data-item="${i}" data-k="${k}" inputmode="numeric" value="${esc(v)}"></label>`;
    return `<div class="head"><h1>${draft.isNew ? 'New workout' : 'Edit workout'}</h1></div><div class="stack">
      <label>Name<input data-draft="name" maxlength="60" value="${esc(draft.name)}" placeholder="Leg day"></label>
      <label>Effort, used for the calorie estimate<select data-draft="effort">${Object.entries(C.EFFORT).map(([k, e]) => `<option value="${k}" ${draft.effort === k ? 'selected' : ''}>${e.label}</option>`).join('')}</select></label>
      <label>Workout video link (optional)<input data-draft="video" inputmode="url" value="${esc(draft.video)}" placeholder="https://youtu.be/…"></label>
      ${draft.items.map((i, n) => { const e = findEx(i.exId); return `<section class="sheet stack"><div class="row">${fig(e.anim)}<h2 class="grow">${esc(e.name)}</h2></div>
        <div class="grid3">${f(n, 'sets', 'Sets', i.sets)}${f(n, 'reps', e.mode === 'time' ? 'Seconds' : 'Reps', i.reps)}${f(n, 'rest', 'Break (sec)', i.rest)}</div>
        <label>Video link (optional)<input data-item="${n}" data-k="video" inputmode="url" value="${esc(i.video)}" placeholder="https://youtu.be/…"></label>
        <div class="row" style="justify-content:space-between"><span><button id="up${n}" class="link" data-act="move" data-n="${n}" data-by="-1" ${n ? '' : 'disabled'}>Move up</button> <button id="dn${n}" class="link" data-act="move" data-n="${n}" data-by="1" ${n < draft.items.length - 1 ? '' : 'disabled'}>Move down</button></span><button class="link danger" data-act="dropItem" data-n="${n}">Remove</button></div></section>`; }).join('')}
      <button class="btn alt wide" data-act="pick">Add exercise</button>
      <div class="grid2"><button class="btn alt" data-act="cancelEdit">Discard changes</button><button class="btn" data-act="saveEdit">Save workout</button></div></div>`;
  },

  active() {
    const a = state.active;
    if (!a || a.type !== 'workout') return gone('No workout running.');
    return `<div class="clockhead ${a.pausedAt ? 'paused' : ''}"><div class="clocks"><div><p class="soft small">Total time</p><div class="total" data-total></div></div><div class="kcal" data-kcal></div></div>
      ${barbell(a.items)}<div class="row" style="justify-content:space-between"><button id="pause" class="link" data-act="pause">${a.pausedAt ? 'Resume' : 'Pause'}</button><button class="link" data-act="finish">Finish workout</button></div></div>
      <div class="stack"><h1>${esc(a.name)}</h1>${a.items.map((i, n) => exercise(i, n)).join('')}
      <button class="btn big wide" data-act="finish">Finish workout</button><div><button class="link danger" data-act="abandon">Discard this workout</button></div></div>`;
  },

  done() {
    const s = lastSummary;
    if (!s) return views.workouts();
    const sets = s.items.reduce((n, i) => n + i.sets.length, 0), vol = s.items.flatMap((i) => i.sets).reduce((n, x) => n + (x.w || 0) * (x.r || 0), 0);
    return `<h1>${esc(s.name)} saved</h1><div class="stack" style="margin-top:16px"><div class="sheet big3"><div><b>${C.clock(s.ms)}</b>total time</div>${s.kcal ? `<div><b>${Math.round(s.kcal)}</b>kcal, estimated</div>` : ''}<div><b>${sets}</b>sets</div>${vol ? `<div><b>${Math.round(C.toWeight(vol, wu())).toLocaleString()}</b>${wu()} lifted in total</div>` : ''}</div>
      ${needStats()}<div class="grid2"><a class="btn alt" href="#/progress/lifts">See progress</a><a class="btn" href="#/workouts">Done</a></div></div>`;
  },

  run() {
    const a = state.active;
    if (a?.type === 'run') return `<h1>Run</h1><div class="sheet stack ${a.pausedAt ? 'paused' : ''}" style="margin-top:16px"><div><p class="soft small">Total time</p><div class="total" data-total></div></div><div class="grid2"><button id="pause" class="btn alt" data-act="pause">${a.pausedAt ? 'Resume' : 'Pause'}</button><button class="btn" data-act="finishRun">Finish run</button></div><p class="soft small">You’ll enter the distance when you finish. Calories are worked out from your pace.</p></div><button class="link danger" data-act="abandon">Discard this run</button>`;
    return `<h1>Run</h1><div class="stack" style="margin-top:16px">${needStats()}<button class="btn big wide" data-act="startRun">Start run timer</button><button class="btn alt wide" data-act="addRun">Type in a past run</button>
      ${state.runs.length ? `<h2>Recent runs</h2>${runList(5)}<a class="link" href="#/progress/runs">See run progress</a>` : '<p class="soft">Your runs will be listed here with distance and pace.</p>'}</div>`;
  },

  progress(tab = 'weight') {
    const tabs = { weight: 'Weight', lifts: 'Lifts', runs: 'Runs', history: 'History' };
    if (!tabs[tab]) tab = 'weight';
    return `<h1>Progress</h1><div class="seg" style="margin:14px 0">${Object.entries(tabs).map(([k, v]) => `<a href="#/progress/${k}" ${k === tab ? 'aria-current="page"' : ''}>${v}</a>`).join('')}</div><div class="stack">${progress[tab]()}</div>`;
  },

  you() {
    const p = state.profile, lb = wu() === 'lb', w = S.latestKg(state), inches = p.heightCm ? Math.round(p.heightCm / 2.54) : null;
    const sel = (v, x, t) => `<option value="${x}" ${v === x ? 'selected' : ''}>${t}</option>`;
    const unit = (k, v, t) => `<button id="u${v}" data-act="unit" data-k="${k}" data-v="${v}" aria-pressed="${state.units[k] === v}">${t}</button>`;
    const k = C.calories(body(), 5, 2700000);
    return `<h1>You</h1><div class="stack" style="margin-top:16px">
      <div class="grid2"><div class="field">Weight and height<div class="seg">${unit('weight', 'kg', 'kg, cm')}${unit('weight', 'lb', 'lb, ft')}</div></div><div class="field">Distance<div class="seg">${unit('dist', 'km', 'km')}${unit('dist', 'mi', 'miles')}</div></div></div>
      <form class="stack sheet" data-form="profile">
      ${lb ? `<div class="grid2"><label>Height, feet<input name="ft" inputmode="numeric" value="${inches ? Math.floor(inches / 12) : ''}"></label><label>inches<input name="in" inputmode="numeric" value="${inches ? inches % 12 : ''}"></label></div>` : `<label>Height (cm)<input name="cm" inputmode="decimal" value="${p.heightCm ? Math.round(p.heightCm * 10) / 10 : ''}"></label>`}
      <label>Weight (${wu()})<input name="kg" inputmode="decimal" value="${w ? C.fmtWeight(w, wu()) : ''}"></label>
      <div class="grid2"><label>Age (optional)<input name="age" inputmode="numeric" value="${p.age ?? ''}"></label><label>Sex (optional)<select name="sex">${sel(p.sex, '', 'Not set')}${sel(p.sex, 'female', 'Female')}${sel(p.sex, 'male', 'Male')}</select></label></div>
      <button class="btn">Save</button>
      <p class="soft small">${k ? `45 minutes at moderate effort is about ${Math.round(k)} kcal for you. ` : ''}Calories are estimates from your height, weight, age, sex and effort, and can easily be 20% out. Age and sex make them closer.</p></form>
      ${state.exercises.length ? `<section class="sheet"><h2>Your exercises</h2><ul class="list log">${state.exercises.map((e) => `<li><span class="grow">${esc(e.name)}</span><button class="link" data-act="editEx" data-id="${e.id}">Edit</button><button class="link danger" data-act="delEx" data-id="${e.id}">Delete</button></li>`).join('')}</ul></section>` : ''}
      <section class="sheet stack"><h2>Backup</h2><p>Everything is stored only on this device. Clearing your browser data deletes it, so save a backup now and then.</p><div class="grid2"><button class="btn alt" data-act="export">Save backup</button><button class="btn alt" data-act="import">Restore backup</button></div></section></div>`;
  },

  shared(code) {
    const d = decodeWorkout(code);
    if (!d) return gone('This workout link is incomplete or damaged. Ask for it to be sent again.');
    shared = d;
    return `<p class="soft">Someone shared a workout with you</p><h1>${esc(d.workout.name)}</h1>${barbell(d.workout.items)}<p class="soft">${d.workout.items.length} exercises. ${C.EFFORT[d.workout.effort].label} effort.</p>${video(d.workout.video, 'Watch workout video')}
      <div class="stack" style="margin-top:14px"><button class="btn big wide" data-act="saveShared">Save to my workouts</button><a class="btn alt wide" href="#/workouts">Not now</a><ul class="list sheet">${exRows(d.workout, (id) => d.exercises.find((e) => e.id === id) || findEx(id))}</ul></div>`;
  },
};
let shared = null;
const gone = (t) => `<div class="stack"><h1>Nothing to show</h1><p>${t}</p><a class="btn" href="#/workouts">Go to workouts</a></div>`;

function lastSets(exId) {
  return state.sessions.filter((s) => s.items.some((i) => i.exId === exId)).sort((a, b) => b.t - a.t)[0]?.items.find((i) => i.exId === exId).sets || [];
}
const hint = (i, k) => { const last = lastSets(i.exId), p = last[Math.min(k, last.length - 1)]; const now = i.sets.slice(0, k).findLast((s) => s.done && s.w !== null); return { w: now?.w ?? p?.w ?? null, r: p?.r ?? i.target }; };
function exercise(i, n) {
  const last = lastSets(i.exId), wt = i.mode === 'weight', time = i.mode === 'time';
  return `<section class="sheet"><div class="row">${fig(i.anim)}<div class="grow"><h2>${esc(i.name)}</h2><p>Aim for ${time ? C.clock(i.target * 1000) : i.target + ' reps'}</p>
    ${last.length ? `<p class="soft small">Last time: ${last.map((s) => setText(s, i.mode)).join(', ')}</p>` : ''}${video(i.video)}</div></div>
    <div class="set cols ${wt ? '' : time ? 'solo' : 'nowt'}"><span></span>${wt ? `<span>${wu()}</span><span>reps</span>` : time ? '<span>seconds</span><span></span>' : '<span>reps</span>'}<span>done</span></div>
    ${i.sets.map((s, k) => { const h = hint(i, k), name = `${esc(i.name)} set ${k + 1}`; return `<div class="set ${s.done ? 'done' : ''} ${wt ? '' : time ? 'solo' : 'nowt'}"><b>${k + 1}</b>
      ${wt ? `<input id="w${n}-${k}" data-set="${n},${k}" data-k="w" inputmode="decimal" aria-label="${name}, weight in ${wu()}" value="${s.w === null ? '' : C.fmtWeight(s.w, wu())}" placeholder="${h.w === null ? '' : C.fmtWeight(h.w, wu())}">` : ''}
      <input id="r${n}-${k}" data-set="${n},${k}" data-k="r" inputmode="numeric" aria-label="${name}, ${time ? 'seconds' : 'reps'}" value="${s.r ?? ''}" placeholder="${h.r}">
      ${time ? `<button id="g${n}-${k}" class="tick go" data-act="work" data-n="${n}" data-s="${k}" aria-label="Time ${name}">Time</button>` : ''}
      <button id="t${n}-${k}" class="tick" data-act="tick" data-n="${n}" data-s="${k}" aria-pressed="${s.done}" aria-label="${name} done">${TICK}</button></div>`; }).join('')}
    <div class="row"><button class="link" id="add${n}" data-act="addSet" data-n="${n}">Add set</button>${i.sets.length > 1 && !i.sets.at(-1).done ? `<button class="link" data-act="cutSet" data-n="${n}">Remove last set</button>` : ''}</div></section>`;
}
const setText = (s, mode) => (mode === 'time' ? `${s.r ?? 0} s` : s.w ? `${C.fmtWeight(s.w, wu())} × ${s.r ?? 0}` : `${s.r ?? 0} reps`);

const byDate = (l) => [...l].sort((a, b) => b.t - a.t);
const logList = (l, text, act, n = 1000) => `<ul class="list log sheet">${byDate(l).slice(0, n).map((x) => `<li><span class="grow">${text(x)}<br><span class="soft small">${dateText(x.t)}</span></span><button class="link danger" data-act="${act}" data-id="${x.id}" aria-label="Delete entry from ${dateText(x.t)}">Delete</button></li>`).join('')}</ul>`;
const runList = (n) => logList(state.runs, (r) => `<b>${km(r.m)}</b> in ${C.clock(r.ms)}, ${paceText(C.pace(r.m, r.ms, du()))}${r.kcal ? `, ${Math.round(r.kcal)} kcal` : ''}`, 'delRun', n);

const progress = {
  weight() {
    const l = [...state.weights].sort((a, b) => a.t - b.t);
    return `<form class="grid2" data-form="weigh"><label>Weight (${wu()})<input name="kg" inputmode="decimal" required></label><label>Date<input name="date" type="date" max="${today()}" value="${today()}"></label><button class="btn" style="grid-column:1/-1">Add weight</button></form>
      ${l.length ? lineChart({ title: 'Body weight', fmt: (v) => `${Number(v.toFixed(1))} ${wu()}`, axis: String, series: scaled([{ name: 'Weight', cls: 's1', points: l.map((w) => ({ t: w.t, v: w.kg })) }]) }) + logList(l, (w) => `<b>${kg(w.kg)}</b>`, 'delWeight') : '<p class="soft">Add your weight to start the chart.</p>'}`;
  },
  lifts() {
    const seen = new Map();
    for (const s of byDate(state.sessions)) for (const i of s.items) if (!seen.has(i.exId)) seen.set(i.exId, i);
    if (!seen.size) return '<p class="sheet">Finish a workout and each exercise you logged will get a chart here.</p>';
    if (!seen.has(lastLift)) lastLift = seen.keys().next().value;
    const ex = seen.get(lastLift), all = C.liftSeries(state.sessions, lastLift), lifted = ex.mode === 'weight' ? all.filter((p) => p.weight > 0) : [];
    const pts = (l, k) => l.map((p) => ({ t: p.t, v: p[k] }));
    const chart = lifted.length ? lineChart({ title: esc(ex.name), fmt: (v) => `${Number(v.toFixed(1))} ${wu()}`, axis: String, series: scaled([{ name: 'Heaviest set', cls: 's1', points: pts(lifted, 'weight') }, { name: 'Estimated one-rep max', cls: 's2', points: pts(lifted, 'e1rm') }]) })
      : lineChart({ title: esc(ex.name), fmt: (v) => (ex.mode === 'time' ? `${v} s` : `${v} reps`), axis: String, series: [{ name: 'Best set', cls: 's1', points: pts(all, 'reps') }] });
    const rows = byDate(state.sessions).filter((s) => s.items.some((i) => i.exId === lastLift));
    return `<label>Exercise<select data-lift>${[...seen].map(([id, i]) => `<option value="${id}" ${id === lastLift ? 'selected' : ''}>${esc(i.name)}</option>`).join('')}</select></label>${chart}
      <ul class="list log sheet">${rows.map((s) => `<li><span class="grow">${s.items.filter((i) => i.exId === lastLift).flatMap((i) => i.sets).map((x) => setText(x, ex.mode)).join(', ')}<br><span class="soft small">${dateText(s.t)}</span></span></li>`).join('')}</ul>`;
  },
  runs() {
    const l = [...state.runs].sort((a, b) => a.t - b.t);
    if (!l.length) return '<p class="sheet">No runs yet. <a href="#/run">Time one or type one in</a></p>';
    return lineChart({ title: `Distance (${du()})`, fmt: (v) => `${C.parseNum(v.toFixed(2))} ${du()}`, axis: String, series: [{ name: 'Distance', cls: 's1', points: l.map((r) => ({ t: r.t, v: C.toDist(r.m, du()) })) }] })
      + lineChart({ title: `Pace (min per ${du()}, lower is faster)`, fmt: paceText, axis: (v) => C.clock(v * 1000), series: [{ name: 'Pace', cls: 's1', points: l.map((r) => ({ t: r.t, v: C.pace(r.m, r.ms, du()) })) }] }) + runList();
  },
  history: () => (state.sessions.length ? `<ul class="list log sheet">${byDate(state.sessions).map((s) => `<li><details class="grow"><summary><b>${esc(s.name)}</b><br><span class="soft small">${dateText(s.t)}, ${C.clock(s.ms)}${s.kcal ? `, ${Math.round(s.kcal)} kcal` : ''}</span></summary>${s.items.map((i) => `<p><b>${esc(i.name)}</b>: ${i.sets.map((x) => setText(x, i.mode)).join(', ')}</p>`).join('') || '<p>No sets logged.</p>'}<button class="link danger" data-act="delSession" data-id="${s.id}">Delete from history</button></details></li>`).join('')}</ul>` : '<p class="sheet">Finished workouts are listed here.</p>'),
};
/** Chart in the chosen unit so the axis lands on round numbers. */
function scaled(series) { return series.map((s) => ({ ...s, points: s.points.map((p) => ({ t: p.t, v: C.toWeight(p.v, wu()) })) })); }

// ---------- Dock: navigation, or the break timer during a workout ----------
const NAV = [['workouts', 'Workouts', 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12'], ['run', 'Run', 'M13 4.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0M6 11l4-3 4 1 2 3 3 1M13 9l-3 5 4 2v5M10 14l-2 3H4'], ['progress', 'Progress', 'M4 4v16h16M8 15l4-5 3 3 5-7'], ['you', 'You', 'M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21c0-9 16-9 16 0']];
function renderDock(route) {
  const a = state.active;
  if (route === 'active' && a?.type === 'workout') {
    if (a.cd) dock.innerHTML = `<div class="break" role="group" aria-label="${a.cd.kind === 'work' ? 'Set timer' : 'Break timer'}"><div class="disc ${a.cd.kind}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="rim" cx="50" cy="50" r="49"/><circle class="track" cx="50" cy="50" r="41"/><circle class="left" cx="50" cy="50" r="41" pathLength="100" stroke-dasharray="100 100" data-ring/></svg><p><b data-cd></b>${a.cd.kind === 'work' ? 'go' : 'break'}</p></div><span class="grow"></span><button class="btn alt" id="less" data-act="cd" data-by="-15" aria-label="15 seconds less">−15</button><button class="btn alt" id="more" data-act="cd" data-by="15" aria-label="15 seconds more">+15</button><button class="btn" data-act="skip">${a.cd.kind === 'work' ? 'Stop' : 'Skip'}</button></div>`;
    else {
      const next = a.items.find((i) => i.sets.some((s) => !s.done)), rest = next?.rest || 90;
      dock.innerHTML = `<div class="break"><div class="grow"><b>Break timer</b><br><span class="soft small">${next ? `Next: ${esc(next.name)}` : 'All sets done'}</span></div><button class="btn alt" data-act="break" data-sec="${rest}">Start ${C.clock(rest * 1000)}</button></div>`;
    }
    return;
  }
  const here = { workout: 'workouts', edit: 'workouts', done: 'workouts' }[route] || route;
  dock.innerHTML = (a && !(a.type === 'run' && route === 'run') ? `<a class="resume" href="${a.type === 'run' ? '#/run' : '#/active'}"><span>Back to ${a.type === 'run' ? 'your run' : esc(a.name)}</span><b data-total></b></a>` : '')
    + `<nav aria-label="Main">${NAV.map(([k, t, d]) => `<a href="#/${k}" ${k === here ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${t}</a>`).join('')}</nav>`;
}

// ---------- Render and clock ----------
let route = '', prevHash = null;
function render() {
  const focus = document.activeElement?.id, hash = location.hash;
  const code = codeFrom(hash), [, r, arg] = hash.split('/');
  route = code || hash.startsWith('#w=') ? 'shared' : Object.hasOwn(views, r || '') && r !== 'shared' ? r : 'workouts';
  resetCharts();
  app.innerHTML = views[route](route === 'shared' ? code : arg);
  renderDock(route);
  bindCharts(app);
  if (hash !== prevHash) { scrollTo(0, 0); prevHash = hash; } else if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
  paint();
  wake();
}
function paint() {
  const a = state.active;
  if (!a) return;
  const now = Date.now(), ms = C.elapsed(a, now);
  for (const el of document.querySelectorAll('[data-total]')) el.textContent = C.clock(ms);
  const k = $('[data-kcal]');
  if (k) {
    const c = C.calories(body(), C.EFFORT[a.effort].met, ms);
    k.innerHTML = c === null ? '<a class="small" href="#/you">Add height and weight<br>for calories</a>' : `<b>${Math.round(c)}</b><span class="soft small">kcal, estimated</span>`;
  }
  const cd = $('[data-cd]');
  if (cd && a.cd) {
    const left = C.remaining(a, now);
    cd.textContent = C.clock(left, true);
    $('[data-ring]').setAttribute('stroke-dasharray', `${Math.max(0, Math.min(100, (100 * left) / a.cd.total))} 100`);
  }
}
function tickClock() {
  const a = state.active;
  if (a?.cd && !a.pausedAt && C.remaining(a, Date.now()) <= 0) {
    const { kind, ei, si, endsAt, total } = a.cd;
    a.cd = null;
    if (kind === 'work') { const s = a.items[ei].sets[si]; s.r = Math.round(total / 1000); s.done = true; startBreak(a.items[ei].rest, endsAt); }
    else toast('Break over. Next set.');
    beep(); commit(); render();
  } else paint();
}
setInterval(tickClock, 250);

const allDone = (a) => a.items.every((i) => i.sets.every((s) => s.done));
function startBreak(sec, from = Date.now()) {
  const a = state.active;
  a.cd = sec && !allDone(a) ? { kind: 'break', endsAt: (a.pausedAt ?? from) + sec * 1000, total: sec * 1000, ei: 0, si: 0 } : null;
}

// Sound has to be unlocked by a tap, so any tap does it.
let audio;
addEventListener('pointerdown', () => { try { audio ??= new AudioContext(); if (audio.state !== 'running') audio.resume(); } catch { /* no sound */ } });
function beep() {
  navigator.vibrate?.([200, 100, 200]);
  if (!audio) return;
  for (const d of [0, 0.25, 0.5]) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d;
    o.frequency.value = d === 0.5 ? 1175 : 880;
    g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.22);
  }
}
let lock = null;
async function wake() {
  const want = state.active && !state.active.pausedAt && document.visibilityState === 'visible';
  try {
    if (want && (!lock || lock.released)) lock = await navigator.wakeLock?.request('screen');
    else if (!want && lock) { await lock.release(); lock = null; }
  } catch { /* not available: the timers still keep time */ }
}
document.addEventListener('visibilitychange', () => { tickClock(); wake(); });

// ---------- Actions ----------
function begin(next, hash) {
  const start = () => { state.active = { startedAt: Date.now(), pausedAt: null, pausedMs: 0, cd: null, ...next }; commit(); go(hash); };
  if (state.active) confirmBox('Something is already running', `Starting this discards “${state.active.name}”.`, 'Discard and start', start);
  else start();
}
const remove = (key, id, title, text) => confirmBox(title, text, 'Delete', () => { state[key] = state[key].filter((x) => x.id !== id); commit(); if (key === 'workouts') { if (draft?.id === id) draft = null; go('#/workouts'); } else render(); });

const act = {
  close,
  new() { if (!draft?.isNew) draft = { id: S.newId(), isNew: true, name: '', effort: 'moderate', video: '', items: [] }; go('#/edit/' + draft.id); },
  start({ id }) {
    const w = state.workouts.find((x) => x.id === id);
    if (!w.items.length) return toast('Add an exercise to this workout first.');
    begin({ type: 'workout', name: w.name, effort: w.effort, items: w.items.map((i) => { const e = findEx(i.exId); return { ...e, exId: e.id, rest: i.rest, target: i.reps, video: i.video, sets: Array.from({ length: i.sets }, () => ({ w: null, r: null, done: false })) }; }) }, '#/active');
  },
  startRun() { begin({ type: 'run', name: 'Run', effort: 'moderate', items: [] }, '#/run'); },
  copy({ id }) { const w = structuredClone(state.workouts.find((x) => x.id === id)); w.id = S.newId(); w.name = (w.name.slice(0, 55) + ' copy'); state.workouts.unshift(w); commit(); go('#/workout/' + w.id); toast('Copied. This is the copy.'); },
  delWorkout({ id }) { remove('workouts', id, 'Delete this workout?', 'Your history for it is kept.'); },
  delWeight({ id }) { remove('weights', id, 'Delete this entry?', 'This can’t be undone.'); },
  delRun({ id }) { remove('runs', id, 'Delete this run?', 'This can’t be undone.'); },
  delSession({ id }) { remove('sessions', id, 'Delete this workout from your history?', 'Its lifts will disappear from your charts. This can’t be undone.'); },

  // Editor
  pick() { picker(); },
  choose({ id }) { const e = findEx(id); draft.items.push({ exId: id, sets: 3, reps: e.mode === 'time' ? 30 : 10, rest: 90, video: '' }); close(); render(); toast(`${e.name} added`); },
  newEx() { exForm(); }, editEx({ id }) { exForm(findEx(id)); },
  delEx({ id }) {
    const used = [...state.workouts, ...(draft ? [draft] : [])].filter((w) => w.items.some((i) => i.exId === id));
    if (used.length) return toast(`Remove it from “${used[0].name || 'New workout'}” first.`);
    remove('exercises', id, 'Delete this exercise?', 'Past workouts that used it are kept.');
  },
  move({ n, by }) { const i = +n, [x] = draft.items.splice(i, 1); draft.items.splice(i + +by, 0, x); render(); },
  dropItem({ n }) { draft.items.splice(+n, 1); render(); },
  cancelEdit() { const id = draft.isNew ? null : draft.id; draft = null; go(id ? '#/workout/' + id : '#/workouts'); },
  saveEdit() {
    if (!draft.name.trim()) { toast('Give the workout a name.'); return $('[data-draft=name]').focus(); }
    if (!draft.items.length) return toast('Add at least one exercise.');
    for (const x of [draft, ...draft.items]) if (x.video.trim() && !S.safeUrl(x.video)) return toast(`“${x.video.slice(0, 40)}” isn’t a web link.`);
    for (const i of draft.items) for (const [k, t, lo, hi] of [['sets', 'Sets', 1, 20], ['reps', findEx(i.exId).mode === 'time' ? 'Seconds' : 'Reps', 1, 3600], ['rest', 'Break', 0, 900]]) {
      const v = C.parseNum(i[k]);
      if (v === null || v < lo || v > hi) return toast(`${findEx(i.exId).name}: ${t} must be from ${lo} to ${hi}.`);
      i[k] = Math.round(v);
    }
    const w = S.cleanWorkout(draft), at = state.workouts.findIndex((x) => x.id === w.id);
    if (at < 0) state.workouts.unshift(w); else state.workouts[at] = w;
    draft = null; commit(); go('#/workout/' + w.id); toast('Workout saved');
  },

  // Active workout
  pause() { const a = state.active; a.pausedAt ? C.resume(a, Date.now()) : C.pause(a, Date.now()); commit(); render(); },
  tick({ n, s }) {
    const a = state.active, i = a.items[n], x = i.sets[s];
    x.done = !x.done;
    if (x.done) {
      const h = hint(i, +s); // empty boxes take last time's numbers, as shown in grey
      if (i.mode === 'weight') x.w ??= h.w;
      x.r ??= h.r;
      startBreak(i.rest);
      if (allDone(a)) toast('All sets done. Finish when you’re ready.');
    }
    commit(); render();
  },
  work({ n, s }) { const a = state.active, i = a.items[n], sec = i.sets[s].r || hint(i, +s).r, now = a.pausedAt ?? Date.now(); i.sets[s].done = false; a.cd = { kind: 'work', endsAt: now + sec * 1000, total: sec * 1000, ei: +n, si: +s }; commit(); render(); },
  addSet({ n }) { const i = state.active.items[n]; if (i.sets.length < 20) i.sets.push({ w: null, r: null, done: false }); commit(); render(); },
  cutSet({ n }) { const a = state.active; a.items[n].sets.pop(); if (a.cd?.kind === 'work') a.cd = null; commit(); render(); },
  break({ sec }) { const a = state.active, now = a.pausedAt ?? Date.now(); a.cd = { kind: 'break', endsAt: now + sec * 1000, total: sec * 1000, ei: 0, si: 0 }; commit(); render(); },
  cd({ by }) { const a = state.active, c = a.cd, now = a.pausedAt ?? Date.now(); c.endsAt = Math.max(now + 1000, c.endsAt + by * 1000); c.total = c.kind === 'work' ? Math.max(1000, c.total + by * 1000) : Math.max(c.total, c.endsAt - now); commit(); paint(); },
  skip() { state.active.cd = null; commit(); render(); },
  abandon() { confirmBox('Discard it?', 'The time and anything you logged will be lost.', 'Discard', () => { state.active = null; commit(); go(route === 'run' ? '#/run' : '#/workouts'); }); },
  finish() {
    const a = state.active, sets = a.items.flatMap((i) => i.sets), done = sets.filter((s) => s.done).length, typed = sets.filter((s) => !s.done && (s.w !== null || s.r !== null)).length;
    open(`<form class="stack"><h2>Finish workout</h2><p>${done} of ${sets.length} sets ticked. Only ticked sets are saved.</p>${typed ? `<p class="note">You filled in ${typed} set${typed === 1 ? '' : 's'} without ticking ${typed === 1 ? 'it' : 'them'}.</p>` : ''}<label>Total time<input name="time" value="${C.clock(C.elapsed(a, Date.now()))}"></label><p class="soft small">Change this if you forgot to stop the timer.</p>${buttons('Save workout')}</form>`, (f) => {
      const ms = C.parseDuration(f.time);
      if (!ms || ms > 8.64e7) return toast('Enter the time like 45:00.');
      lastSummary = { id: S.newId(), t: a.startedAt, name: a.name, ms, kcal: C.calories(body(), C.EFFORT[a.effort].met, ms), items: a.items.map((i) => ({ exId: i.exId, name: i.name, mode: i.mode, sets: i.sets.filter((s) => s.done).map(({ w, r }) => ({ w, r })) })).filter((i) => i.sets.length) };
      state.sessions.push(lastSummary); state.active = null; commit(); close(); go('#/done');
    });
  },
  finishRun() { runForm(C.clock(C.elapsed(state.active, Date.now()))); }, addRun() { runForm(); },

  // Sharing and backup
  async share({ id }) {
    const w = state.workouts.find((x) => x.id === id), url = location.href.split('#')[0] + '#w=' + encodeWorkout(w, findEx);
    const local = /^(localhost|127\.|\[::1)/.test(location.hostname);
    if (navigator.share && !local) { try { return await navigator.share({ title: w.name, text: `Workout: ${w.name}`, url }); } catch (e) { if (e.name === 'AbortError') return; } }
    open(`<form class="stack"><h2>Share ${esc(w.name)}</h2>${local ? '<p class="note">The app is running only on this computer, so this link won’t open for other people until it’s put online.</p>' : '<p>Anyone with this link can see the workout and save a copy. Your history isn’t included.</p>'}<label>Link<input id="shareUrl" readonly value="${esc(url)}"></label>${buttons('Copy link')}</form>`, async () => {
      try { await navigator.clipboard.writeText(url); close(); toast('Link copied'); } catch { $('#shareUrl').select(); toast('Press and hold the link to copy it.'); }
    });
  },
  paste() {
    open(`<form class="stack"><h2>Add from a link</h2><label>Workout link<input name="link" placeholder="Paste it here" autocomplete="off"></label>${buttons('Open')}</form>`, (f) => {
      const code = codeFrom(f.link);
      if (!code || !decodeWorkout(code)) return toast('That isn’t a complete workout link.');
      close(); go('#w=' + code);
    });
  },
  saveShared() {
    const { workout, exercises } = shared, map = {};
    for (const e of exercises) {
      const same = state.exercises.find((x) => x.name === e.name && x.anim === e.anim && x.mode === e.mode);
      if (!same) state.exercises.push(e);
      map[e.id] = (same || e).id;
    }
    state.workouts.unshift({ ...workout, items: workout.items.map((i) => ({ ...i, exId: map[i.exId] || i.exId })) });
    commit(); location.replace('#/workout/' + workout.id); toast('Saved to your workouts');
  },
  async export() {
    const file = new File([JSON.stringify({ ...state, active: null })], `gym-log-${today()}.json`, { type: 'application/json' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; } }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  },
  import() {
    open(`<form class="stack"><h2>Restore backup</h2><p>This replaces everything in the app with what’s in the file.</p><label>Backup file<input type="file" name="file" accept=".json,application/json" required></label>${buttons('Replace my data', 'danger')}</form>`, async (f) => {
      let d;
      try { d = JSON.parse(await f.file.text()); } catch { /* handled below */ }
      if (!d || !Array.isArray(d.workouts) || !Array.isArray(d.sessions)) return toast('That isn’t a gym log backup.');
      state = S.sanitizeState(d); draft = null; commit(); close(); go('#/workouts'); toast('Backup restored');
    });
  },
  unit({ k, v }) { state.units[k] = v; commit(); render(); },
};

function picker() {
  const rows = (q) => allEx().filter((e) => e.name.toLowerCase().includes(q.toLowerCase())).map((e) => `<button type="button" class="pick" data-act="choose" data-id="${e.id}">${figure(e.anim, { still: true })}${esc(e.name)}</button>`).join('') || '<p class="soft">No match. Make it a new exercise instead.</p>';
  open(`<form class="stack"><div class="head" style="margin:0"><h2>Add exercise</h2><button type="button" class="link" data-act="close">Cancel</button></div><button type="button" class="btn alt" data-act="newEx">Make a new exercise</button><label>Search<input id="q" autocomplete="off"></label><div id="picks">${rows('')}</div></form>`, () => {});
  $('#q').oninput = (e) => { $('#picks').innerHTML = rows(e.target.value); };
}
function exForm(e) {
  open(`<form class="stack"><h2>${e ? 'Edit exercise' : 'New exercise'}</h2><label>Name<input name="name" maxlength="60" required value="${esc(e?.name)}"></label>
    <label>What you log<select name="mode">${Object.entries(MODES).map(([k, t]) => `<option value="${k}" ${e?.mode === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <div class="field">Animation<div class="anims">${ANIMS.map((a) => `<label><input type="radio" name="anim" value="${a}" ${(e?.anim || 'squat') === a ? 'checked' : ''}>${fig(a)}${ANIM_NAMES[a]}</label>`).join('')}</div></div>${buttons(e ? 'Save exercise' : 'Add exercise')}</form>`, (f) => {
    if (!f.name.trim()) return toast('Give the exercise a name.');
    const x = S.cleanExercise({ ...f, id: e?.id || S.newId() });
    if (e) { state.exercises[state.exercises.findIndex((y) => y.id === e.id)] = x; commit(); close(); render(); } else { state.exercises.unshift(x); commit(); act.choose({ id: x.id }); }
  });
}
function runForm(time) {
  open(`<form class="stack"><h2>${time ? 'Finish run' : 'Add a run'}</h2><label>Distance (${du()})<input name="dist" inputmode="decimal" autocomplete="off"></label><label>Time<input name="time" value="${time || ''}" placeholder="25:30"></label>${time ? '' : `<label>Date<input name="date" type="date" max="${today()}" value="${today()}"></label>`}${buttons('Save run')}</form>`, (f) => {
    const d = C.parseNum(f.dist), ms = C.parseDuration(f.time);
    if (!d || d > 1000) return toast(`Enter the distance in ${du() === 'mi' ? 'miles' : 'km'}.`);
    if (!ms || ms > 8.64e7) return toast('Enter the time like 25:30.');
    const m = C.fromDist(d, du());
    state.runs.push({ id: S.newId(), t: time ? state.active.startedAt : dateMs(f.date), ms, m, kcal: C.calories(body(), C.runMet(m, ms), ms) });
    if (time) state.active = null;
    commit(); close(); render(); toast('Run saved');
  });
}

const forms = {
  profile(f) {
    const cm = 'cm' in f ? C.parseNum(f.cm) : (C.parseNum(f.ft) || 0) * 30.48 + (C.parseNum(f.in) || 0) * 2.54 || null, w = C.parseNum(f.kg), age = C.parseNum(f.age);
    const k = w === null ? null : C.fromWeight(w, wu());
    if (cm !== null && (cm < 50 || cm > 280)) return toast('Check your height.');
    if (k !== null && (k < 20 || k > 500)) return toast('Check your weight.');
    if (age !== null && (age < 5 || age > 120)) return toast('Check your age.');
    state.profile = { heightCm: cm, age, sex: f.sex };
    const old = S.latestKg(state);
    if (k !== null && (old === null || C.fmtWeight(old, wu()) !== C.fmtWeight(k, wu()))) state.weights.push({ id: S.newId(), t: Date.now(), kg: k });
    commit(); render(); toast('Saved');
  },
  weigh(f) {
    const w = C.parseNum(f.kg), k = w === null ? 0 : C.fromWeight(w, wu());
    if (k < 20 || k > 500) return toast('Check the weight.');
    state.weights.push({ id: S.newId(), t: dateMs(f.date), kg: k }); commit(); render(); toast('Weight added');
  },
};

// ---------- Events ----------
document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) act[b.dataset.act](b.dataset); });
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  if (e.target.dataset.form) forms[e.target.dataset.form](f); else onForm?.(f);
});
document.addEventListener('input', (e) => {
  const { draft: dk, item, k, set } = e.target.dataset, v = e.target.value;
  if (dk) draft[dk] = v;
  else if (item !== undefined) draft.items[item][k] = v;
  else if (set && state.active) {
    const [n, s] = set.split(','), num = C.parseNum(v);
    state.active.items[n].sets[s][k] = num === null ? null : k === 'w' ? C.fromWeight(num, wu()) : Math.round(num);
    commit();
  } else if ('lift' in e.target.dataset) { lastLift = v; render(); }
});
addEventListener('hashchange', () => { if (dlg.open) close(); render(); });
addEventListener('storage', (e) => { if (e.key === S.KEY) { state = S.load(localStorage).state; if (!dlg.open) render(); } });
calm.addEventListener('change', render);

render();
if (damaged) toast('Your saved data couldn’t be read, so the app started fresh. The old data was kept aside.');
navigator.storage?.persist?.();
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && (!isLocal || new URLSearchParams(location.search).has('sw'))) navigator.serviceWorker.register('sw.js');

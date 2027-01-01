// What you've done: the Progress screen, and the runs, workouts and weigh-ins you can open and change.
import * as C from './calc.js';
import { bodyMap } from './bodymap.js';
import { bodyView } from './measure.js';
import { monthLink } from './summary.js';
import { lineChart } from './charts.js';
import { EXERCISES } from './data.js';
import * as M from './muscles.js';
import { fixes, unsavedFixes } from './fix.js';
import { keyOf } from './schedule.js';
import { newId } from './store.js';
import { runExtras } from './gps.js';
import { climbText } from './pace.js';
import { climbs, packRoute, profile, splits } from './track.js';
import { cardioTrend, endurance, strength } from './trends.js';
import { $, bests, bestText, body, buttons, calm, close, commit, confirmBox, dateMs, dateText, dlg, du, esc, findEx, go, hooks, icon, isTimed, kg, km, newBests, noteBox, open, paceText, recordText, said, setText, state, still, toast, today, wonLine, wu } from './core.js';

const byDate = (l) => [...l].sort((a, b) => b.t - a.t);
export const shortDate = (t) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
/** Long lists start short, so years of history still open quickly. */
let shown = 50;
/** Entries newest first under month headings. row(x) gives { title, sub, note }. */
export function logList(list, act, row, n = shown) {
  let month = '';
  return byDate(list).slice(0, n).map((x) => {
    const d = new Date(x.t), m = d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }), r = row(x), head = m === month ? '' : `${month ? '</ul>' : ''}<h3 class="month-name">${m}</h3><ul class="list">`;
    month = m;
    return `${head}<li><button class="entry" data-act="${act}" data-id="${x.id}"><span class="day"><b>${d.getDate()}</b>${d.toLocaleDateString(undefined, { weekday: 'short' })}</span><span class="grow"><b>${r.title}</b><span class="soft small">${r.sub}</span>${r.note ? `<span class="small quote">${esc(r.note)}</span>` : ''}</span>${icon('next')}</button></li>`;
  }).join('') + (month ? '</ul>' : '') + (n === shown && list.length > n ? '<button class="btn alt wide older" id="older" data-act="older">Show older</button>' : '');
}
export const placeText = (r) => (r.place ? `Treadmill${r.incline ? `, ${r.incline}% incline` : ''}` : '');
export const runList = (n, list = state.runs) => logList(list, 'openRun', (r) => ({ title: km(r.m), sub: [C.clock(r.ms), paceText(C.pace(r.m, r.ms, du())), placeText(r), climbText(r)].filter(Boolean).join(', '), note: r.note }), n);
/** Big numbers with a caption: [[value, unit, caption], …] */
export const facts = (l) => `<div class="facts n${l.length}">${l.map(([v, unit, label]) => `<div><b>${v}${unit ? `<small> ${unit}</small>` : ''}</b>${label}</div>`).join('')}</div>`;
export const signed = (n, text) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${text}`;
/** Chart in the chosen unit so the axis lands on round numbers. */
const scaled = (series) => series.map((s) => ({ ...s, points: s.points.map((p) => ({ t: p.t, v: C.toWeight(p.v, wu()) })) }));
const weightNum = (v) => C.fmtWeight(Math.abs(v), wu());

// Muscles
const list = (names) => names.join(', ').replace(/, ([^,]*)$/, ' and $1');
const named = (ids) => { const s = list(ids.map((m) => M.MUSCLES[m].name.toLowerCase())); return s[0].toUpperCase() + s.slice(1); };
const count = (n) => String(Number(n.toFixed(n < 20 ? 1 : 0))), setsText = (n) => `${count(n)} set${n === 1 ? '' : 's'}`;
/** Which muscles some exercises work: a small map and the names. t comes from muscles.js. */
export function worksCard(title, t) {
  const heat = M.setHeat(t), of = (test) => M.coldest(t).reverse().filter((m) => test(heat[m])), main = of((h) => h > 2), helps = of((h) => h === 1 || h === 2);
  return main.length ? `<section class="heat small"><h2>${title}</h2>${bodyMap(heat)}<p>${named(main)}</p>${helps.length ? `<p class="soft small">Also ${named(helps).toLowerCase()}</p>` : ''}</section>` : '';
}
const DAY = 86400000;
function muscleView() {
  const week = span === 'week', now = Date.now(), recent = M.tally(state, findEx, now - 7 * DAY), all = M.tally(state, findEx), t = week ? recent : all;
  const heat = week ? M.weekHeat(t) : M.setHeat(t), score = week ? M.weekScore(t) : M.balance(t), order = M.coldest(t), cold = order.filter((m) => !heat[m]), top = Math.max(...M.IDS.map((m) => all[m].sets)) || 1;
  const hit = M.IDS.filter((m) => recent[m].sets >= M.MUSCLES[m].target).length;
  const line = !score ? (week ? 'Nothing logged in the last 7 days. Muscles warm up here as you train.' : 'Muscles warm up here as you train.')
    : week ? `${hit ? `${hit} of ${M.IDS.length} muscles reached a full week.` : 'No muscle has reached a full week yet.'} ${cold.length ? `${cold.length > 4 ? `${cold.length} are` : `${named(cold)} ${cold.length > 1 || /s$/.test(named(cold)) ? 'are' : 'is'}`} still cold.` : 'None are cold.'}`
      : `Most worked: ${named([order.at(-1)]).toLowerCase()}. Least: ${named([order[0]]).toLowerCase()}.`;
  return `<div class="pills two" role="group" aria-label="Period">${[['week', 'Last 7 days'], ['all', 'All time']].map(([k, v]) => `<button id="span-${k}" data-act="span" data-id="${k}" aria-pressed="${k === span}">${v}</button>`).join('')}</div>
    <section class="heat"><div class="score"><b>${score}<small>/100</small></b><div><h2>${week ? M.weekWord(score) : M.evenWord(score)}</h2><p class="soft small">${week ? 'Weekly score' : 'Balance'}</p></div></div>
      <div class="temp" aria-hidden="true"><i style="clip-path:inset(0 ${100 - score}% 0 0 round 7px)"></i></div><p>${line}</p>
      ${bodyMap(heat, { picked: muscle, pick: true })}
      <div class="scale" aria-hidden="true">${[0, 1, 2, 3, 4].map((n) => `<i class="h${n}"></i>`).join('')}<span>${week ? 'Cold' : 'Least worked'}</span><span>${week ? 'Full week' : 'Most worked'}</span></div>
      ${muscle ? muscleCard(recent[muscle], all[muscle]) : '<p class="soft small" id="muscle">Tap a muscle to see what worked it.</p>'}
      <div class="muscles">${M.IDS.map((m) => { const { name, target } = M.MUSCLES[m], n = t[m].sets; return `<button id="m-${m}" data-act="muscle" data-id="${m}" aria-pressed="${m === muscle}"><span><b>${name}</b><span class="soft small">${week ? `${count(n)}<span class="sr"> of </span><span aria-hidden="true">/</span>${target}` : setsText(n)}</span></span><span class="meter" aria-hidden="true"><i class="h${heat[m]}" style="width:${Math.min(100, (100 * n) / (week ? target : top))}%"></i></span></button>`; }).join('')}</div></section>
    <details class="more"><summary>${icon('note')}How this is worked out</summary><div class="stack"><p>A set counts fully for the muscle doing the work, and half for muscles that help. Ten minutes of running or walking counts as one set.</p><p>A full week is 10 sets for big muscles and 4 to 8 for small ones. The weekly score is how close you are to that everywhere. Balance is how evenly your training is spread.</p><p>Your own exercises count by the figure you gave them. It’s a guide from what you log, not a measurement.</p></div></details>`;
}
function muscleCard(recent, all) {
  const { name, target } = M.MUSCLES[muscle], by = Object.entries((span === 'week' ? recent : all).by).sort((a, b) => b[1] - a[1]).slice(0, 5), ago = all.last === null ? null : Math.round((dateMs(keyOf(new Date())) - all.last) / DAY);
  const main = (ex) => M.worksOf(ex)[muscle] === 1, tryThese = EXERCISES.filter((e) => main(e) && !by.some(([n]) => n === e.name)).slice(0, 3).map((e) => e.name.toLowerCase()), mine = state.workouts.filter((w) => w.items.some((i) => main(findEx(i.exId))));
  return `<div class="picked-muscle" id="muscle"><h2>${name}</h2>${facts([[count(recent.sets), `/ ${target}`, 'sets in 7 days'], [count(all.sets), '', 'sets all time'], [ago === null ? 'Never' : ago < 1 ? 'Today' : `${ago}`, ago >= 1 ? (ago === 1 ? 'day' : 'days') : '', ago >= 1 ? 'since last worked' : 'last worked']])}
    ${by.length ? `<ul class="plain">${by.map(([n, k]) => `<li><span>${esc(n)}</span><b>${setsText(k)}</b></li>`).join('')}</ul>` : ''}
    ${recent.sets < target ? `<p class="soft small">${tryThese.length ? `To work it more: ${list(tryThese).replace(/ and ([^,]*)$/, ' or $1')}.` : ''}${mine.length ? ` In your workouts: ${mine.slice(0, 3).map((w) => `<a href="#/workout/${w.id}">${esc(w.name)}</a>`).join(', ')}.` : ''}</p>` : ''}</div>`;
}

/** "Personal best: 62.5 kg × 8 on 28 Dec" */
function bestLine({ exId, mode }) {
  const b = bests().best.get(`${exId}:${mode}`);
  return b ? wonLine(`Best yet: ${bestText(b, mode)}, ${shortDate(mode === 'cardio' ? (b.d ? b.dt : b.rt) : b.w ? b.wt : b.rt)}`) : '';
}
/** "+21%" */
const moved = (v) => `${signed(Math.round(v), String(Math.abs(Math.round(v))))}%`;
function overall() {
  const run = cardioTrend(state, (id) => findEx(id)?.anim), kilos = [...state.weights].sort((a, b) => a.t - b.t);
  const all = [
    { name: 'Strength', cls: 's2', points: strength(state.sessions), need: 'Strength: lift with weights on two different days.' },
    { name: 'Endurance', cls: 's1', points: endurance(state.sessions), need: 'Endurance: do something counted in reps or seconds, like push-ups or a plank, on two different days.' },
    { name: 'Cardio', cls: 's3', points: run.points, need: 'Cardio: log a run of 1 km or more on two different days.' },
  ];
  const ready = all.filter((x) => x.points.length > 1), missing = all.filter((x) => x.points.length < 2);
  return `${monthLink()}${ready.length ? facts(ready.map((x) => [moved(x.points.at(-1).v), '', x.name.toLowerCase()])) : ''}${ready.length ? '<p class="soft small">Since you started. Touch a graph to read each day.</p>' : ''}
    ${ready.map((x) => lineChart({ title: x.name, fmt: moved, axis: moved, series: [{ name: x.name, cls: x.cls, points: x.points }] }) + (x.name === 'Cardio' && run.five ? `<p>Your best recent run works out at about <b>${C.clock(run.five)}</b> for 5 km.</p>` : '')).join('')}
    ${missing.length ? `<div class="note stack"><p>${ready.length ? 'More graphs appear as you log:' : 'Your graphs start here once you’ve logged:'}</p><ul class="plain">${missing.map((x) => `<li>${x.need}</li>`).join('')}</ul></div>` : ''}
    ${kilos.length > 1 ? weightChart(kilos) : ''}<div><a class="link" href="#/progress/weight">${icon('plus')}Log your weight or measurements</a></div>
    <details class="more"><summary>${icon('note')}How this is worked out</summary><div class="stack"><p>Strength is the most you could lift once, estimated from your sets and averaged over all your lifts.</p><p>Endurance is how long your muscles keep going: your most reps and longest holds in exercises without weights.</p><p>Cardio is how fast you’d cover 5 km, worked out from your runs, so going further or faster both count. Treadmill incline counts too.</p><p>Each one uses your best from the last four weeks, so an easy day doesn’t pull it down. They’re estimates, and best for seeing which way you’re heading.</p></div></details>`;
}
const weightChart = (l) => lineChart({ title: 'Body weight', fmt: (v) => `${Number(v.toFixed(1))} ${wu()}`, axis: String, series: scaled([{ name: 'Weight', cls: 's4', points: l.map((w) => ({ t: w.t, v: w.kg })) }]) });
let lastTab = '', lift = null, place = 'all', span = 'week', muscle = '';
const tabs = { overall: 'Overall', muscles: 'Muscles', weight: 'Body', lifts: 'Lifts', runs: 'Runs', history: 'History' };
const views = {
  overall, muscles: muscleView,
  weight: () => bodyView(() => {
    const l = [...state.weights].sort((a, b) => a.t - b.t), a = l[0], z = l.at(-1);
    return `<form class="addrow" data-form="weigh"><label>Weight (${wu()})<input name="kg" inputmode="decimal" autocomplete="off" required></label><label>Date<input name="date" type="date" max="${today()}" value="${today()}"></label><button class="btn">Add</button></form>
      ${!l.length ? '<p class="panel">Add your weight to start the chart.</p>' : `${facts([[C.fmtWeight(z.kg, wu()), wu(), 'latest'], ...(l.length > 1 ? [[signed(z.kg - a.kg, weightNum(z.kg - a.kg)), wu(), `since ${shortDate(a.t)}`]] : [])])}
      ${weightChart(l)}<div>${logList(l, 'openWeight', (w) => ({ title: kg(w.kg), sub: '' }))}</div>`}`;
  }),
  lifts() {
    const seen = new Map();
    for (const s of byDate(state.sessions)) for (const i of s.items) if (!seen.has(i.exId)) seen.set(i.exId, i);
    if (!seen.size) return '<p class="panel">Finish a workout and each exercise you logged will get a chart here.</p>';
    if (!seen.has(lift)) lift = seen.keys().next().value;
    const ex = seen.get(lift), all = C.liftSeries(state.sessions.map((s) => ({ ...s, items: s.items.filter((i) => isTimed(i.mode) === isTimed(ex.mode)) })), lift), cardio = ex.mode === 'cardio', far = all.filter((p) => p.dist > 0), heavy = ex.mode === 'weight' ? all.filter((p) => p.weight > 0) : [];
    const pts = (l, k) => l.map((p) => ({ t: p.t, v: p[k] })), chart = (o) => lineChart({ title: esc(ex.name), axis: String, ...o });
    const delta = (l, k, text) => (l.length > 1 ? [[signed(l.at(-1)[k] - l[0][k], text(Math.abs(l.at(-1)[k] - l[0][k]))), '', `since ${shortDate(l[0].t)}`]] : []);
    let top, picture;
    if (heavy.length) {
      top = [[C.fmtWeight(heavy.at(-1).weight, wu()), wu(), 'heaviest set'], ...delta(heavy, 'weight', (v) => `${weightNum(v)}<small> ${wu()}</small>`), [C.fmtWeight(heavy.at(-1).e1rm, wu()), wu(), 'one-rep max, estimated']];
      picture = chart({ fmt: (v) => `${Number(v.toFixed(1))} ${wu()}`, series: scaled([{ name: 'Heaviest set', cls: 's1', points: pts(heavy, 'weight') }, { name: 'Estimated one-rep max', cls: 's2', points: pts(heavy, 'e1rm') }]) });
    } else if (cardio && far.length) {
      top = [[C.fmtDist(far.at(-1).dist, du()), du(), 'last time'], ...delta(far, 'dist', (v) => `${C.fmtDist(v, du())}<small> ${du()}</small>`), [C.clock(all.at(-1).time * 1000), '', 'time']];
      picture = chart({ fmt: (v) => `${C.parseNum(v.toFixed(2))} ${du()}`, series: [{ name: 'Distance', cls: 's1', points: far.map((p) => ({ t: p.t, v: C.toDist(p.dist, du()) })) }] });
    } else {
      const k = cardio ? 'time' : 'reps', unit = cardio ? 'min' : ex.mode === 'time' ? 'sec' : 'reps', div = cardio ? 60 : 1, show = (v) => String(Number((v / div).toFixed(1)));
      top = [[show(all.at(-1)[k]), unit, cardio ? 'last time' : 'best set'], ...delta(all, k, (v) => `${show(v)}<small> ${unit}</small>`)];
      picture = chart({ fmt: (v) => `${v} ${unit}`, series: [{ name: 'Best set', cls: 's1', points: all.map((p) => ({ t: p.t, v: Number(show(p[k])) })) }] });
    }
    return `<div class="pills" role="group" aria-label="Exercise">${[...seen].map(([id, i]) => `<button id="lift-${id}" data-act="lift" data-id="${id}" aria-pressed="${id === lift}">${esc(i.name)}</button>`).join('')}</div>${facts(top)}${bestLine(ex)}${picture}
      <div>${logList(state.sessions.filter((s) => s.items.some((i) => i.exId === lift)), 'openSession', (s) => ({ title: s.items.filter((i) => i.exId === lift).flatMap((i) => i.sets.map((x) => setText(x, i.mode))).join(', '), sub: `${esc(s.name)}${bests().won.get(s.id)?.some((r) => r.exId === lift) ? '. New best' : ''}` }))}</div>`;
  },
  runs() {
    if (!state.runs.length) return '<p class="panel">No runs yet. <a href="#/run">Time one or type one in</a></p>';
    const both = state.runs.some((r) => r.place) && state.runs.some((r) => !r.place);
    if (!both) place = 'all';
    const l = state.runs.filter((r) => place === 'all' || (place === 'treadmill') === !!r.place).sort((a, b) => a.t - b.t), pace = (r) => C.pace(r.m, r.ms, du()), sum = l.reduce((n, r) => n + r.m, 0);
    return `${both ? `<div class="pills" role="group" aria-label="Where">${[['all', 'All runs'], ['outside', 'Outside'], ['treadmill', 'Treadmill']].map(([k, t]) => `<button id="place-${k}" data-act="runPlace" data-id="${k}" aria-pressed="${k === place}">${t}</button>`).join('')}</div>` : ''}
      ${facts([[String(Number(C.toDist(sum, du()).toFixed(1))), du(), 'in total'], [C.fmtDist(Math.max(...l.map((r) => r.m)), du()), du(), 'longest'], [C.clock(Math.round(Math.min(...l.map(pace))) * 1000), `/${du()}`, 'best pace']])}
      ${lineChart({ title: 'Distance', fmt: (v) => `${C.parseNum(v.toFixed(2))} ${du()}`, axis: String, series: [{ name: 'Distance', cls: 's1', points: l.map((r) => ({ t: r.t, v: C.toDist(r.m, du()) })) }] })}
      ${lineChart({ title: 'Pace, lower is faster', fmt: paceText, axis: (v) => C.clock(v * 1000), series: [{ name: 'Pace', cls: 's1', points: l.map((r) => ({ t: r.t, v: pace(r) })) }] })}<div>${runList(undefined, l)}</div>`;
  },
  history: () => (state.sessions.length ? `${unsavedFixes()}<div>${logList(state.sessions, 'openSession', (s) => { const n = s.items.reduce((k, i) => k + i.sets.length, 0), won = bests().won.get(s.id); return { title: esc(s.name), sub: `${C.clock(s.ms)}, ${n} set${n === 1 ? '' : 's'}${s.kcal ? `, ${Math.round(s.kcal)} kcal` : ''}${won ? `. ${newBests(won.length)}` : ''}`, note: s.note }; })}</div>` : '<p class="panel">Finished workouts are listed here.</p>'),
};
export function progressView(tab) {
  if (!Object.hasOwn(tabs, tab ?? '')) tab = 'overall';
  if (tab !== lastTab) { lastTab = tab; shown = 50; }
  return `<h1>Progress</h1><div class="seg six" style="margin:14px 0">${Object.entries(tabs).map(([k, v]) => `<a href="#/progress/${k}" ${k === tab ? 'aria-current="page"' : ''}>${v}</a>`).join('')}</div><div class="stack">${views[tab]()}</div>`;
}

export const remove = (key, id, title, text) => confirmBox(title, text, 'Delete', () => { state[key] = state[key].filter((x) => x.id !== id); if (key === 'sessions') fixes.drop(id); commit(); hooks.render(); toast('Deleted'); });
export const bin = (act, id) => `<button type="button" class="link danger" data-act="${act}" data-id="${id}">${icon('trash')}Delete</button>`;

/** Finish a timed run (pass its time), change a saved one (pass the run), or add one by hand. */
export function runForm({ time, run } = {}) {
  const at = run ? run.place : time ? state.active.place : state.prefs.place, track = time && !at && state.active.track?.m >= 10 ? { m: state.active.track.m, sure: state.active.track.sure, pts: [...state.active.track.pts] } : null, was = run?.m ?? track?.m;
  open(`<form class="stack"><h2>${time ? 'Finish run' : run ? 'Edit run' : 'Add a run'}</h2>${run ? runExtras(run) : ''}
    <label>Where<select name="place"><option value="">Outside</option><option value="treadmill" ${at ? 'selected' : ''}>Treadmill</option></select></label>
    <div class="grid2"><label>Distance (${du()})<input name="dist" inputmode="decimal" autocomplete="off" value="${was ? C.fmtDist(was, du()) : ''}"></label><label>Time<input name="time" autocomplete="off" value="${time || (run ? C.clock(run.ms) : '')}" placeholder="25:30"></label></div>${track ? '<p class="soft small">Measured by GPS. Change it if it looks wrong.</p>' : ''}
    <label data-incline ${at ? '' : 'hidden'}>Incline, % (optional)<input name="incline" inputmode="decimal" autocomplete="off" value="${run?.incline ?? ''}"></label>
    ${time ? '' : `<label>Date<input name="date" type="date" max="${today()}" value="${run ? keyOf(new Date(run.t)) : today()}"></label>`}
    <label>Notes (optional)<textarea name="note" rows="2" maxlength="1000" placeholder="How did it feel?">${esc(run?.note)}</textarea></label>${run ? `<div>${bin('delRun', run.id)}</div>` : ''}${buttons('Save run')}</form>`, (f) => {
    const d = C.parseNum(f.dist), ms = C.parseDuration(f.time), up = f.place && f.incline.trim() ? C.parseNum(f.incline) : 0;
    if (!d || d > 1000) return toast(`Enter the distance in ${du() === 'mi' ? 'miles' : 'km'}.`);
    if (!ms || ms > 8.64e7) return toast('Enter the time like 25:30.');
    if (up === null || up > 40) return toast('Enter the incline as a percentage, from 0 to 40.');
    const same = was && f.dist === C.fmtDist(was, du()), m = same ? was : C.fromDist(d, du());
    const t = time ? state.active.startedAt : run && (!f.date || f.date === keyOf(new Date(run.t))) ? run.t : dateMs(f.date);
    const kept = same && f.time === (time || (run && C.clock(run.ms))); // times for each km only fit the run they were measured on
    const route = f.place ? '' : track ? packRoute(track.pts) : run?.route, each = f.place || !kept ? null : track ? splits(track.pts) : run?.splits;
    const prof = f.place || !kept ? null : track ? profile(track.pts) : run?.prof, hills = f.place ? null : track ? climbs(track) : run && 'up' in run ? { up: run.up, down: run.down } : null, steep = f.place ? up : hills ? (100 * hills.up) / m : 0;
    const r = { id: run?.id || newId(), t, ms: run && f.time === C.clock(run.ms) ? run.ms : ms, m, kcal: C.calories(body(), C.runMet(m, ms, steep), ms), ...(f.place && { place: f.place, ...(up && { incline: up }) }), ...(route && { route }), ...(each?.km.length && { splits: each }), ...(prof && { prof }), ...hills, ...(f.note.trim() && { note: f.note.trim() }) };
    state.runs = [...state.runs.filter((x) => x.id !== r.id), r];
    if (time) state.active = null;
    commit(); close(); hooks.render(); toast('Run saved');
  });
  $('[name=place]', dlg).onchange = (e) => { $('[data-incline]', dlg).hidden = !e.target.value; };
}

export const logActs = {
  older() { shown += 100; hooks.render(); },
  lift({ id }) { lift = id; shown = 50; hooks.render(); document.getElementById('lift-' + id)?.scrollIntoView({ inline: 'center', block: 'nearest' }); },
  span({ id }) { span = id; hooks.render(); },
  muscle({ id }) { muscle = muscle === id ? '' : id; hooks.render(); if (muscle) $('#muscle').scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); },
  runPlace({ id }) { place = id; hooks.render(); },
  addRun() { runForm(); },
  openRun({ id }) { runForm({ run: state.runs.find((r) => r.id === id) }); },
  openWeight({ id }) {
    const w = state.weights.find((x) => x.id === id), was = C.fmtWeight(w.kg, wu()), day = keyOf(new Date(w.t));
    open(`<form class="stack"><h2>Edit weight</h2><div class="grid2"><label>Weight (${wu()})<input name="kg" inputmode="decimal" autocomplete="off" value="${was}"></label><label>Date<input name="date" type="date" max="${today()}" value="${day}"></label></div><div>${bin('delWeight', id)}</div>${buttons('Save')}</form>`, (f) => {
      const k = readWeight(f.kg);
      if (!k) return;
      if (f.kg !== was) w.kg = k;
      if (f.date && f.date !== day) w.t = dateMs(f.date);
      commit(); close(); hooks.render(); toast('Saved');
    });
  },
  openSession({ id }) {
    const s = state.sessions.find((x) => x.id === id), has = state.workouts.some((w) => w.id === s.wid), won = bests().won.get(id) || [], sets = s.items.reduce((n, i) => n + i.sets.length, 0);
    open(`<form class="stack"><div><h2>${esc(s.name)}</h2><p class="soft">${dateText(s.t)}</p></div>${facts([[C.clock(s.ms), '', 'total time'], [sets, '', sets === 1 ? 'set' : 'sets'], ...(s.kcal ? [[Math.round(s.kcal), '', 'kcal, estimated']] : [])])}
      <ul class="list">${s.items.map((i) => `<li class="ex">${still(findEx(i.exId)?.anim || 'squat')}<div class="grow"><b>${esc(i.name)}</b><p class="soft">${i.sets.map((x) => setText(x, i.mode)).join(', ')}</p>${won.filter((r) => r.exId === i.exId).map((r) => wonLine(recordText(r))).join('')}</div></li>`).join('') || '<li>No sets logged.</li>'}</ul>
      ${noteBox('session:' + id, 'Notes', s.note, 'How did it go?')}<div class="row ends">${bin('delSession', id)}${has ? `<a class="link" href="#/workout/${s.wid}">Open workout</a>` : ''}</div><div class="grid2"><button type="button" class="btn alt" data-act="fixSession" data-id="${id}">${icon('edit')}Fix</button><button type="button" class="btn" data-act="close">Done</button></div></form>`);
    dlg.addEventListener('close', () => hooks.render(), { once: true }); // the list shows the note
  },
  delWeight({ id }) { remove('weights', id, 'Delete this weight?', 'This can’t be undone.'); },
  delRun({ id }) { remove('runs', id, 'Delete this run?', 'This can’t be undone.'); },
  delSession({ id }) { remove('sessions', id, 'Delete this workout from your history?', 'Its lifts will disappear from your charts. This can’t be undone.'); },
};
function readWeight(v) {
  const w = C.parseNum(v), k = w === null ? 0 : C.fromWeight(w, wu());
  if (k >= 20 && k <= 500) return k;
  toast('Check the weight.'); return 0;
}
export function weigh(f) {
  const k = readWeight(f.kg);
  if (k) { state.weights.push({ id: newId(), t: dateMs(f.date), kg: k }); commit(); hooks.render(); toast('Weight added'); }
}
/** The latest thing you wrote after doing this workout. */
export const lastNote = (wid) => { const s = byDate(state.sessions).find((x) => x.wid === wid && x.note); return s ? said(s.note, `After your workout on ${shortDate(s.t)}`) : ''; };

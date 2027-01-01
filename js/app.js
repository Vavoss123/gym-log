import { barActs, platesBtn, platesText, warmCard } from './bar.js';
import { advise, keyFor, record } from './bests.js';
import * as C from './calc.js';
import { fromCode } from './code.js';
import { COLORS, demo, EXERCISES, FLAT, LIB, MODES, othersFor, PLANS } from './data.js';
import { ANIMS, ANIM_NAMES, muscles } from './figures.js';
import * as S from './store.js';
import { keyOf, nextUp } from './schedule.js';
import { codeFrom, decodePlan, decodeWorkout, encodeWorkout, planFrom } from './share.js';
import { bindCharts, resetCharts } from './charts.js';
import { LEON_WEEKS } from './leon.js';
import { draftBox } from './drafts.js';
import { fixActs, fixes, fixInput, fixViews } from './fix.js';
import { $, about, arrived, bests, bestText, body, buttons, calm, clipOf, close, codeActs, commit, confirmBox, current, damaged, didSet, dlg, changeText, dropDown, du, esc, faceOf, fig, findEx, go, goal, gone, guessKcal, hooks, icon, inRound, isTimed, keepData, keptText, keyText, kg, km, mergeExercises, minutes, moving, musicFor, needStats, newBests, noteBox, open, playBtn, poster, recordText, said, saveFile, sendCode, setState, setText, slotName, state, still, store, submitDialog, sync, thisWeek, tight, toast, today, train, weekFor, what, whenText, wonLine, wu } from './core.js';
import { gpsActs, gpsSync, outdoors, paintRun, runNotes, runNumbers, runStory } from './gps.js';
import { lockActs, lockBtn, paintLock } from './lock.js';
import { facts, lastNote, logActs, progressView, runForm, runList, weigh, worksCard } from './log.js';
import { measure, measureActs } from './measure.js';
import { planned, tally, worksOf } from './muscles.js';
import { playerActs, videoLink } from './player.js';
import { monthView, paintMonth, summaryActs } from './summary.js';
import { planDoses, remindDoses, suppActs, suppViews } from './supps.js';
import { groups, joinItems, lastOf, left as unfinished, midRound, moveItem, paired, removeItem, split, tidy } from './superset.js';
import { watchUpdates } from './update.js';
import { forgetWorkout, inPlans, mirror, notify, planActs, planDrafting, planInput, planViews, remind, reminderSettings, resetPlanDraft } from './planner.js';

const app = $('#app'), dock = $('#dock');
const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l5 5L19 7"/></svg>';
let draft = null, lastId = '', just = '';
/** The workout you've just finished, if it's still in your history. */
const lastDone = () => state.sessions.find((s) => s.id === lastId);
const edits = draftBox(store, 'workouts', (id) => state.workouts.find((w) => w.id === id), (d) => { d.items = tidy(d.items.filter((i) => findEx(i.exId))); });
/** Exercises opened or closed by hand during a workout. The one you're on is open by itself. */
const opened = new Map(), noting = new Set();
const allEx = () => [...state.exercises, ...EXERCISES];
/** The break an exercise starts with when you add it. */
const usualRest = (mode) => (mode === 'cardio' ? 0 : state.prefs.rest ?? 90);

// ---------- Shared pieces ----------
/** Progress through a workout as a loaded bar: one plate per exercise, filling as sets are ticked. */
const barbell = (items) => `<div class="bar" aria-hidden="true">${items.filter((i) => !i.skip || i.sets.some((s) => s.done)).map((i) => `<span class="plate-side" style="--fill:${i.skip ? 100 : (100 * i.sets.filter((s) => s.done).length) / i.sets.length}%;height:${Math.min(100, 38 + i.sets.length * 12)}%"></span>`).join('')}</div>`;
const video = (url, text, more) => (S.safeUrl(url) ? videoLink(S.safeUrl(url), text, more) : '');
const clip = (i, name, at) => { const c = clipOf(i); return c ? video(c.url, c.text, { name, ex: i.exId, at }) : ''; };
/** What a video belongs to: w:workout:n for a saved workout, d:n in the editor, a:n in the workout you're doing. Without n it's the whole workout's. */
function withVideo(at, ex) {
  const [kind, a, b] = at.split(':'), list = (w, n) => (n === undefined ? w : w?.items[n]?.exId === ex ? w.items[n] : w?.items.find((i) => i.exId === ex));
  return kind === 'd' ? list(draft, a) : kind === 'a' ? list(state.active, a) : list(state.workouts.find((w) => w.id === a), b);
}
const partBtn = (at, ex = '', name = '') => `<div><button type="button" class="link" data-act="clipPart" data-at="${at}" data-ex="${esc(ex)}" data-name="${esc(name)}">${icon('clock')}Choose the part that plays</button></div>`;
/** Which week of its plan a workout is in, when that changes what you do. */
const weekNote = (wid) => { const p = weekFor(wid); return p ? `<p class="note"><b>Week ${p.week} of ${LEON_WEEKS}. ${p.focus}.</b> ${p.how}</p>` : ''; };
const breakWords = (sec) => (sec ? `${C.clock(sec * 1000)} break` : 'no break');
/** Draws exercises in order, with each superset in a group of its own. */
const grouped = (items, row, wrap) => groups(items).map(([a, b]) => { const html = items.slice(a, b).map((i, k) => row(i, a + k, b - a > 1)).join(''); return b - a > 1 ? wrap(html, a, b) : html; }).join('');
const exRows = (w, find = findEx, saved = false) => grouped(w.items, (i, n, pair) => { const e = find(i.exId); return `<li class="ex">${fig(e.anim)}<div class="grow"><h3>${esc(e.name)}</h3><p>${goal(e, i)}${pair ? '' : `, ${breakWords(i.rest)}`}</p>${said(i.note)}${clip(i, e.name, saved ? `w:${w.id}:${n}` : '')}</div></li>`; }, (html, a, b) => `<li class="super"><p><b>Superset</b> <span class="soft small">One after the other, then ${w.items[b - 1].rest ? `a ${breakWords(w.items[b - 1].rest)}` : 'straight round again'}</span></p><ul class="list">${html}</ul></li>`);

// ---------- Views ----------
const views = {
  ...planViews, ...fixViews, ...suppViews,
  workouts: () => `<div class="head"><h1>Workouts</h1><button class="btn" data-act="new" aria-label="New workout">${icon('plus')}New</button></div>${train('workouts')}
    <div class="stack">${planDrafting() ? `<p class="note">You’re partway through a plan. <a href="#/editplan/${planDrafting().id}">Back to your plan</a></p>` : ''}
    ${edits.unsaved().map((d) => `<p class="note">You have unsaved changes to “${esc(d.name || 'New workout')}”. <a href="#/edit/${esc(d.id)}">Keep editing</a></p>`).join('')}${needStats()}</div>
    ${state.workouts.length ? `<div class="posters">${state.workouts.map((w) => poster({ ...what(w.id), href: `#/workout/${w.id}`, more: playBtn(w.id, w.name) })).join('')}</div>` : '<p class="panel">No workouts yet. Make a new one, or add one from a link.</p>'}
    <button class="link" data-act="paste">Add with a code</button>`,

  workout(id) {
    const w = state.workouts.find((x) => x.id === id);
    if (!w) return gone('That workout isn’t here any more.');
    const items = thisWeek(id, w.items), now = { ...w, items }, k = guessKcal(now);
    return `<div class="bleed">${poster({ ...what(id), says: `${about(now)}${k ? ` and ${Math.round(k)} kcal` : ''}. ${C.EFFORT[w.effort].label} effort.`, tag: 'h1', cls: 'hero', moves: true, top: '<a class="back" href="#/workouts">All workouts</a>', more: `<button class="btn big" data-act="start" data-id="${w.id}">Start workout</button>` })}</div>
      <div class="stack"><div class="grid3"><a class="btn alt" href="#/edit/${w.id}">${icon('edit')}Edit</a><button class="btn alt" data-act="share" data-id="${w.id}">${icon('share')}Share</button><button class="btn alt" data-act="copy" data-id="${w.id}">${icon('copy')}Copy</button></div>${weekNote(id)}${musicFor(id) ? `<div>${musicFor(id)}</div>` : ''}
      <section class="panel stack">${noteBox('workout:' + id, 'Notes', w.note, 'Anything to remember for this workout')}${lastNote(id)}</section>
      ${w.video ? `<div>${video(w.video, 'Watch workout video', { name: w.name, at: `w:${w.id}` })}</div>` : ''}${w.items.length ? `<div class="head tight"><h2>Exercises</h2><button class="link" id="wbreaks" data-act="workoutBreaks" data-id="${w.id}">${icon('clock')}Change breaks</button></div>` : ''}<ul class="list">${exRows(now, findEx, true)}</ul>${worksCard('What it works', planned(items, findEx))}<div><button class="link danger" data-act="delWorkout" data-id="${w.id}">${icon('trash')}Delete workout</button></div></div>`;
  },

  edit(id) {
    draft = edits.open(id);
    if (!draft) return gone('That workout isn’t here any more.');
    edits.keep();
    const f = (i, k, label, v) => `<label>${label}<input id="d${i}${k}" data-item="${i}" data-k="${k}" inputmode="${k === 'wt' ? 'decimal' : 'numeric'}" value="${esc(v)}"></label>`;
    const more = (open, text, html) => `<details class="more" ${open ? 'open' : ''}><summary>${icon('note')}${text}</summary><div class="stack">${html}</div></details>`;
    const mover = (n, by, name, off) => `<button id="${name}${n}" class="round" data-act="move" data-n="${n}" data-by="${by}" aria-label="Move ${name}" ${off ? 'disabled' : ''}>${icon(name)}</button>`;
    return `<div class="head"><h1>${draft.isNew ? 'New workout' : 'Edit workout'}</h1></div><div class="stack">
      <label>Name<input data-draft="name" maxlength="60" value="${esc(draft.name)}" placeholder="Leg day"></label>
      <div class="split"><fieldset><legend>Colour</legend><div class="swatches">${COLORS.map((c, n) => `<label class="c${n}"><input type="radio" name="color" data-draft="color" value="${n}" ${draft.color === n ? 'checked' : ''} aria-label="${c}"></label>`).join('')}</div></fieldset>
      <label>Effort, for calories<select data-draft="effort">${Object.entries(C.EFFORT).map(([k, e]) => `<option value="${k}" ${draft.effort === k ? 'selected' : ''}>${e.label}</option>`).join('')}</select></label></div>
      ${more(draft.note || draft.video, 'Notes and video', `<label>Notes<textarea data-draft="note" rows="2" maxlength="1000" placeholder="Anything to remember for this workout">${esc(draft.note)}</textarea></label><label>Video link<input data-draft="video" inputmode="url" value="${esc(draft.video)}" placeholder="https://youtu.be/…"></label>${partBtn('d', '', draft.name)}`)}
      <div class="head tight"><h2>Exercises</h2>${draft.items.length > 1 ? `<button class="link" id="allBreaks" data-act="allBreaks">${icon('clock')}Change breaks</button>` : ''}</div>
      ${grouped(draft.items, (i, n) => { const e = findEx(i.exId), c = e.mode === 'cardio', rests = lastOf(draft.items, n) === n; return `<section class="panel stack"><div class="row">${still(e.anim)}<h3 class="grow">${esc(e.name)}</h3><button class="round danger" data-act="dropItem" data-n="${n}" aria-label="Remove ${esc(e.name)}">${icon('trash')}</button></div>
        <div class="${e.mode === 'weight' && rests ? 'grid4' : 'grid3'}">${f(n, 'sets', 'Sets', i.sets)}${c ? f(n, 'mins', 'Minutes', i.mins ?? minutes(i.reps)) : f(n, 'reps', e.mode === 'time' ? 'Seconds' : 'Reps', i.low && typeof i.reps === 'number' ? `${i.low}-${i.reps}` : i.reps)}${e.mode === 'weight' ? f(n, 'wt', `Weight, ${wu()}`, i.wt ?? (i.weight ? C.fmtWeight(i.weight, wu()) : '')) : ''}${rests ? f(n, 'rest', 'Break, sec', i.rest) : ''}</div>
        <div class="row ends">${more(i.note || i.video, 'Note and video', `<label>Note<textarea data-item="${n}" data-k="note" rows="2" maxlength="1000" placeholder="${c ? 'Speed, incline settings…' : 'Seat height, grip, cues…'}">${esc(i.note)}</textarea></label><label>Video link<input data-item="${n}" data-k="video" inputmode="url" value="${esc(i.video)}" placeholder="https://youtu.be/…"></label>${demo(i.exId) ? `<p class="soft small">Leave it empty to use the one by ${esc(demo(i.exId).by)}.</p>` : ''}${partBtn(`d:${n}`, i.exId, e.name)}`)}<div class="tools">${mover(n, -1, 'up', !n)}${mover(n, 1, 'down', n === draft.items.length - 1)}</div></div></section>`; }, (html, a) => superset(html, 'splitEdit', a))}
      ${draft.items.length > 1 ? `<div><button class="link" id="joinEdit" data-act="joinEdit">${icon('link')}Make a superset</button></div>` : ''}<button class="btn alt wide" data-act="pick">${icon('plus')}Add exercise</button>
      <div class="grid2"><button class="btn alt" data-act="cancelEdit">Discard changes</button><button class="btn" data-act="saveEdit">Save workout</button></div></div>`;
  },

  active() {
    const a = state.active;
    if (!a || a.type !== 'workout') return gone('No workout running.');
    const cur = current(a), w = state.workouts.find((x) => x.id === a.wid);
    return `<div class="live c${a.color}"><div class="clockhead ${a.pausedAt ? 'paused' : ''}"><div class="clocks"><div class="grow"><div class="total" data-total></div><p class="soft small">${a.pausedAt ? 'Paused' : 'Total time'}<span data-kcal></span></p></div><button id="pause" class="round big" data-act="pause" aria-label="${a.pausedAt ? 'Resume' : 'Pause'}">${icon(a.pausedAt ? 'play' : 'pause')}</button><button class="btn" data-act="finish">Finish</button></div><div class="barrow">${barbell(a.items)}${lockBtn()}</div></div>
      <div class="stack"><h1>${esc(a.name)}</h1><div class="row"><button class="link" id="changeLive" data-act="changeLive">${icon('swap')}Change this session</button>${musicFor(a.wid) || ''}</div>${weekNote(a.wid)}${said(w?.note)}${lastNote(a.wid)}${needStats()}<div class="boxes">${grouped(a.items, (i, n) => exercise(i, n, cur), (html, from) => superset(html, 'splitLive', from))}</div>
      <button class="btn alt wide" id="addLive" data-act="addLive">${icon('plus')}Add exercise</button><button class="btn big wide" data-act="finish">Finish workout</button><div><button class="link danger" data-act="abandon">${icon('trash')}Discard this workout</button></div></div></div>`;
  },

  done() {
    const s = lastDone();
    if (!s) return views.today();
    const won = bests().won.get(s.id) || [], sets = s.items.reduce((n, i) => n + i.sets.length, 0), vol = s.items.flatMap((i) => i.sets).reduce((n, x) => n + (x.w || 0) * (x.r || 0), 0), next = nextUp(state, today(), true);
    const w = s.wid && (s.wid in LIB || state.workouts.some((x) => x.id === s.wid)) ? what(s.wid) : { color: 4, anim: 'jacks' };
    return `<div class="bleed">${poster({ ...w, name: 'Workout done', says: won.length ? `${s.name}. ${newBests(won.length)}.` : s.name, tag: 'h1', cls: 'hero short', moves: true })}</div><div class="stack">${facts([[C.clock(s.ms), '', 'total time'], [sets, '', sets === 1 ? 'set' : 'sets'], ...(s.kcal ? [[Math.round(s.kcal), '', 'kcal, estimated']] : []), ...(vol ? [[Math.round(C.toWeight(vol, wu())).toLocaleString(), wu(), 'lifted in total']] : [])])}
      <section class="panel">${noteBox('session:' + s.id, 'How did it go?', s.note, 'Write a note. You’ll see it next time.')}</section>
      ${s.items.length ? `<ul class="list">${s.items.map((i) => { const e = findEx(i.exId), b = C.bestSet(i.sets), prev = before(s, i.exId), top = won.find((r) => r.exId === i.exId); return `<li class="ex">${still(e?.anim || 'squat')}<div class="grow"><h3>${esc(i.name)}</h3><p>${i.mode === 'cardio' ? i.sets.map((x) => setText(x, i.mode)).join('. ') : `Best set ${setText(b, i.mode)}`}</p><p class="soft small">${prev ? changeText(i.sets, prev, i.mode) : 'First time logged'}</p>${top ? wonLine(recordText(top)) : ''}</div></li>`; }).join('')}</ul>` : ''}
      <div><button class="link" data-act="fixSession" data-id="${s.id}">${icon('edit')}Fix a mistake</button></div>
      ${worksCard('What you worked', tally({ sessions: [s] }, findEx))}
      ${newWeights(s).length ? `<div class="note stack"><p>You lifted different weights from the ones in this workout. Use these next time?</p><ul class="plain">${newWeights(s).map((n) => `<li>${esc(n.name)}: <b>${kg(n.kg)}</b>${n.was ? `, was ${kg(n.was)}` : ''}</li>`).join('')}</ul><button class="btn" data-act="keepWeights">Update my workout</button></div>` : ''}
      ${next ? `<p>Next up: <b>${esc(slotName(next))}</b>. ${whenText(next.date, next.time)}.</p>` : ''}${needStats()}<div class="grid2"><a class="btn alt" href="#/progress/muscles">See progress</a><a class="btn" href="#/today">Done</a></div></div>`;
  },

  run() {
    const a = state.active;
    const going = a?.type === 'run', mill = (going ? a.place : state.prefs.place) === 'treadmill', anim = mill ? 'treadmill' : 'run';
    if (going) return `<div class="bleed"><div class="poster hero c4 ${a.pausedAt ? 'paused' : ''}">${fig(anim)}<div class="words"><p>${a.pausedAt ? 'Paused' : mill ? 'Treadmill run' : 'Run'}</p><div class="total" role="timer" data-total></div>${mill ? '' : runNumbers()}</div><div class="row more"><button id="pause" class="btn big alt" data-act="pause">${a.pausedAt ? 'Resume' : 'Pause'}</button><button class="btn big" data-act="finishRun">Finish</button>${lockBtn('btn big alt only')}</div></div></div><div class="stack">${musicFor('run') ? `<div>${musicFor('run')}</div>` : ''}${mill ? '<p class="soft">You’ll enter the distance and incline from the treadmill when you finish. Calories are worked out from your pace.</p>' : runStory() + runNotes(a)}<div><button class="link danger" data-act="abandon">${icon('trash')}Discard this run</button></div></div>`;
    const spot = (v, text) => `<button id="at${v}" data-act="place" data-v="${v}" aria-pressed="${(v === 'treadmill') === mill}">${text}</button>`;
    return `<div class="head"><h1>Runs</h1><button class="btn alt" data-act="addRun">${icon('plus')}Past run</button></div>${train('run')}<div class="bleed">${poster({ color: 4, anim, name: mill ? 'Treadmill' : 'Run', says: mill ? 'Time it here, then add the distance and incline.' : 'Distance and pace as you go.', cls: 'hero short', moves: true, more: `<div class="pills" role="group" aria-label="Where">${spot('outside', 'Outside')}${spot('treadmill', 'Treadmill')}</div><button class="btn big" data-act="startRun">Start run</button>` })}</div><div class="stack">${mill ? '' : runNotes(null)}${needStats()}
      ${state.runs.length ? `<div class="head tight"><h2>Recent runs</h2><a class="link" href="#/progress/runs">See progress</a></div><div>${runList(5)}</div>` : '<p class="soft">Your runs will be listed here with distance and pace.</p>'}</div>`;
  },

  progress: progressView, month: monthView,

  you() {
    const p = state.profile, lb = wu() === 'lb', w = S.latestKg(state), inches = p.heightCm ? Math.round(p.heightCm / 2.54) : null;
    const sel = (v, x, t) => `<option value="${x}" ${v === x ? 'selected' : ''}>${t}</option>`;
    const unit = (k, v, t) => `<button id="u${v}" data-act="unit" data-k="${k}" data-v="${v}" aria-pressed="${state.units[k] === v}">${t}</button>`;
    const k = C.calories(body(), 5, 2700000);
    return `<h1>You</h1><div class="stack" style="margin-top:16px">
      <div class="grid2"><div class="field">Weight and height<div class="seg">${unit('weight', 'kg', 'kg, cm')}${unit('weight', 'lb', 'lb, ft')}</div></div><div class="field">Distance<div class="seg">${unit('dist', 'km', 'km')}${unit('dist', 'mi', 'miles')}</div></div></div>
      <section class="panel row ends"><div><h2>Usual break</h2><p class="soft small">${usualRest() ? `${C.clock(usualRest() * 1000)} between sets` : 'No break between sets'}</p></div><button class="link" id="usual" data-act="usualBreak">${icon('clock')}Change</button></section>
      <section class="panel row ends"><div><h2>Supplements</h2><p class="soft small">${state.supps.length ? `${state.supps.length} added` : 'Reminders, and a list to tick off'}</p></div><a class="link" href="#/supplements">${state.supps.length ? 'Open' : `${icon('plus')}Add`}</a></section>
      <form class="panel stack" data-form="profile">
      ${lb ? `<div class="grid2"><label>Height, feet<input name="ft" inputmode="numeric" value="${inches ? Math.floor(inches / 12) : ''}"></label><label>inches<input name="in" inputmode="numeric" value="${inches ? inches % 12 : ''}"></label></div>` : `<label>Height (cm)<input name="cm" inputmode="decimal" value="${p.heightCm ? Math.round(p.heightCm * 10) / 10 : ''}"></label>`}
      <label>Weight (${wu()})<input name="kg" inputmode="decimal" value="${w ? C.fmtWeight(w, wu()) : ''}"></label>
      <div class="grid2"><label>Age (optional)<input name="age" inputmode="numeric" value="${p.age ?? ''}"></label><label>Sex (optional)<select name="sex">${sel(p.sex, '', 'Not set')}${sel(p.sex, 'female', 'Female')}${sel(p.sex, 'male', 'Male')}</select></label></div>
      <button class="btn">Save</button>
      <p class="soft small">${k ? `45 minutes at moderate effort is about ${Math.round(k)} kcal for you. ` : ''}Calories are estimates from your height, weight, age, sex and effort, and can easily be 20% out. Age and sex make them closer.</p></form>
      ${reminderSettings()}
      ${state.exercises.length ? `<section class="panel"><h2>Your exercises</h2><ul class="list log">${state.exercises.map((e) => `<li><span class="grow">${esc(e.name)}</span><span class="tools"><button class="round" data-act="editEx" data-id="${e.id}" aria-label="Edit ${esc(e.name)}">${icon('edit')}</button><button class="round danger" data-act="delEx" data-id="${e.id}" aria-label="Delete ${esc(e.name)}">${icon('trash')}</button></span></li>`).join('')}</ul></section>` : ''}
      <section class="panel stack"><h2>Backup</h2><p>Everything is stored only on this device. Clearing your browser data deletes it, so save a backup now and then.</p><p class="soft small" id="kept">${keptText()}</p><p><b>${state.backup.at === null ? 'No backup yet' : `Last backup: ${keyText(keyOf(new Date(state.backup.at)), { day: 'numeric', month: 'long', year: 'numeric' })}`}</b></p><div class="grid2"><button class="btn alt" data-act="export">Save</button><button class="btn alt" data-act="import">Restore</button></div></section></div>`;
  },

  shared(code) {
    const d = decodeWorkout(code);
    if (!d) return gone('This workout link is incomplete or damaged. Ask for it to be sent again.');
    shared = d;
    const anim = faceOf(d.workout.items, (id) => d.exercises.find((e) => e.id === id) || findEx(id));
    return `<div class="bleed">${poster({ color: d.workout.color, name: d.workout.name, anim, says: `${d.workout.items.length} exercise${d.workout.items.length === 1 ? '' : 's'}. ${C.EFFORT[d.workout.effort].label} effort.`, tag: 'h1', cls: 'hero', moves: true, top: '<p class="when">Shared with you</p>', more: '<button class="btn big" data-act="saveShared">Save to my workouts</button>' })}</div>
      <div class="stack">${video(d.workout.video, 'Watch workout video', { name: d.workout.name })}<a class="btn alt wide" href="#/workouts">Not now</a><ul class="list">${exRows(d.workout, (id) => d.exercises.find((e) => e.id === id) || findEx(id))}</ul></div>`;
  },
};
let shared = null;

const before = (s, exId) => [...state.sessions].sort((a, b) => b.t - a.t).find((x) => x.id !== s.id && x.t <= s.t && x.items.some((i) => i.exId === exId))?.items.find((i) => i.exId === exId).sets;
/** Exercises whose heaviest set differs from the weight planned in the workout. */
function newWeights(s) {
  const w = state.workouts.find((x) => x.id === s.wid);
  return !w ? [] : s.items.flatMap((i) => { const at = w.items.find((x) => x.exId === i.exId), b = C.bestSet(i.sets); return at && i.mode === 'weight' && b?.w && Math.abs(b.w - (at.weight || 0)) > 0.01 ? [{ exId: i.exId, name: i.name, kg: b.w, was: at.weight }] : []; });
}
function lastSets(exId) {
  return state.sessions.filter((s) => s.items.some((i) => i.exId === exId)).sort((a, b) => b.t - a.t)[0]?.items.find((i) => i.exId === exId).sets || [];
}
const hint = (i, k) => { const last = lastSets(i.exId), p = last[Math.min(k, last.length - 1)]; const now = i.sets.slice(0, k).findLast((s) => s.done && s.w !== null); return { w: now?.w ?? i.targetW ?? p?.w ?? null, r: p?.r ?? i.low ?? i.target }; };
/** The exercise you're on: the first with a set still to do. */
/** The break after an exercise. In a superset it's the one at the end of the round. */
const restOf = (n) => state.active.items[lastOf(state.active.items, +n)].rest;
const ONLY_NOW = 'Only this session changes. Your saved workout stays the same.';
const skipText = (i) => { const did = i.sets.filter((s) => s.done).length; return did ? `${did} of ${i.sets.length} sets done, the rest skipped` : 'Skipped for this session'; };
const toCard = (n) => document.getElementById('h' + n)?.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
/** An exercise as it goes into a running workout, before its sets. */
const live = (e, o) => ({ ...e, exId: e.id, targetW: null, video: '', ...o });
/** Does the saved workout have this exercise too? If not, it was swapped in or added for today. */
const inSaved = (i) => !!state.workouts.find((w) => w.id === state.active.wid)?.items.some((x) => x.exId === i.exId);
/** The record these sets have set today, if any. */
const recordNow = (i) => { const k = keyFor(i); return record(bests().best.get(k), state.active.items.filter((x) => keyFor(x) === k).flatMap((x) => x.sets.filter((s) => s.done)), i.mode); };
/** Says so when a set has just beaten your best. `was` is today's record before it. */
function cheer(i, was) { const r = recordNow(i), text = r && recordText(r); if (text && text !== (was && recordText(was))) toast(`New best for ${i.name}. ${text}`); }
/** What to lift, going by the times you aimed for about as many reps. Gone once you've started. */
function advice(i) {
  if (i.mode !== 'weight' || i.sets.some((s) => s.done)) return '';
  const wid = state.active.wid, like = (s) => s.items.filter((x) => x.exId === i.exId && x.mode === i.mode && (x.goal ? Math.abs(x.goal - i.target) <= 2 : s.wid === wid));
  const past = state.sessions.map((s) => ({ t: s.t, sets: like(s).flatMap((x) => x.sets) })).filter((p) => p.sets.length).sort((a, b) => b.t - a.t);
  const a = advise(past, { target: i.target, sets: i.sets.length, targetW: i.targetW, anim: i.anim, unit: wu(), now: Date.now() });
  if (!a) return '';
  const w = kg(a.w), now = hint(i, 0).w, n = state.active.items.indexOf(i);
  const text = { up: () => `You got every rep at ${kg(a.from)}. Try ${w} today.`, stay: () => `Stay at ${w} until every set reaches ${i.target} reps.`, sets: () => `Do ${Math.min(i.sets.length, 3)} full sets at ${w}, then go up.`, stuck: () => `That’s ${a.tries} tries at ${kg(a.from)}. Drop to ${w} and build back up.`, back: () => `It’s been ${a.weeks} weeks. Ease back in at ${w}.` }[a.kind]();
  return `<div class="tip"><p>${tight(text)}</p>${now === null || Math.abs(now - a.w) > 0.01 ? `<button class="link" id="use${n}" data-act="useWeight" data-n="${n}" data-w="${a.w}">Use ${w}</button>` : ''}</div>`;
}
/** What's on the bar for the next set of an exercise, in kg. */
const nextWeight = (i) => { const k = Math.max(0, i.sets.findIndex((s) => !s.done)); return i.sets[k].w ?? hint(i, k).w; };
/** A superset's exercises, held together. */
const superset = (html, act, n) => `<section class="super" aria-label="Superset"><div class="row ends"><p><b>Superset</b> <span class="soft small">One after the other, then your break</span></p><button class="link" id="${act}${n}" data-act="${act}" data-n="${n}">Split up</button></div>${html}</section>`;
function exercise(i, n, cur) {
  const did = i.sets.filter((s) => s.done).length, all = did === i.sets.length, show = opened.get(n) ?? n === cur, name = esc(i.name), won = recordNow(i), best = bests().best.get(keyFor(i));
  const head = `<h2 class="exhead"><button id="h${n}" data-act="toggleEx" data-n="${n}" aria-expanded="${show}">${show ? fig(i.anim) : still(i.anim)}<span class="grow">${name}<span class="soft small">${goal(i, { sets: i.sets.length, reps: i.target, low: i.low, weight: i.targetW })}${won && !show ? '. New best' : ''}</span></span><span class="count">${all ? TICK : `${did}/${i.sets.length}`}</span></button></h2>`;
  if (i.skip) return `<section class="panel box skipped"><div class="row"><h2 class="exhead row grow" id="h${n}">${still(i.anim)}<span class="grow">${name}<span class="soft small">${skipText(i)}</span></span></h2><button class="link" id="sk${n}" data-act="skipEx" data-n="${n}" aria-label="Put ${name} back">Put back</button></div></section>`;
  if (!show) return `<section class="panel box ${all ? 'finished' : ''}">${head}</section>`;
  const last = lastSets(i.exId), wt = i.mode === 'weight', time = i.mode === 'time', cardio = i.mode === 'cardio', flat = cardio && FLAT.has(i.anim), next = i.sets.findIndex((s) => !s.done), kind = wt || flat ? '' : cardio ? 'run' : time ? 'solo' : 'nowt';
  const field = (k, key, label, value, hintText = '') => `<input id="${key}${n}-${k}" data-set="${n},${k}" data-k="${key}" inputmode="${key === 'r' ? 'numeric' : 'decimal'}" autocomplete="off" aria-label="${name} set ${k + 1}, ${label}" value="${value}" placeholder="${hintText}">`;
  return `<section class="panel box">${head}${last.length ? `<p class="soft small">Last time: ${last.map((s) => setText(s, i.mode)).join(', ')}${best && !won ? `<br>Best: ${bestText(best, i.mode)}` : ''}</p>` : ''}${won ? wonLine(recordText(won)) : ''}${advice(i)}${clip(i, i.name, `a:${n}`)}<div id="warm${n}">${warmCard(i, n, nextWeight(i))}</div>
    <div class="set cols ${kind}"><span></span>${wt ? `<span>${wu()}</span><span>reps</span>` : cardio ? `<span>min</span><span>${du()}</span>${flat ? '' : '<span>incline %</span>'}` : time ? '<span>seconds</span><span></span>' : '<span>reps</span>'}<span>done</span></div>
    ${i.sets.map((s, k) => { const h = hint(i, k); return `<div class="set ${s.done ? 'done' : ''} ${k === next ? 'next' : ''} ${kind}"><b>${k + 1}</b>
      ${cardio ? field(k, 'min', 'minutes', s.r === null ? '' : minutes(s.r), minutes(h.r)) + field(k, 'd', `distance in ${du()}`, s.d ? C.fmtDist(s.d, du()) : '') + (flat ? '' : field(k, 'g', 'incline in percent', s.g ?? ''))
        : `${wt ? field(k, 'w', `weight in ${wu()}`, s.w === null ? '' : C.fmtWeight(s.w, wu()), h.w === null ? '' : C.fmtWeight(h.w, wu())) : ''}${field(k, 'r', time ? 'seconds' : 'reps', s.r ?? '', h.r)}`}
      ${time ? `<button id="g${n}-${k}" class="tick go" data-act="work" data-n="${n}" data-s="${k}" aria-label="Time ${name} set ${k + 1}">${icon('play')}</button>` : ''}
      <button id="t${n}-${k}" class="tick ${just === `${n}-${k}` ? 'pop' : ''}" data-act="tick" data-n="${n}" data-s="${k}" aria-pressed="${s.done}" aria-label="${name} set ${k + 1} done">${TICK}</button></div>`; }).join('')}
    <div class="row chips">${cardio && next >= 0 ? `<button class="link" id="go${n}" data-act="work" data-n="${n}" data-s="${next}">${icon('play')}Start timer</button>` : ''}<button class="link" id="add${n}" data-act="addSet" data-n="${n}">${icon('plus')}Add set</button>${i.sets.length > 1 && !i.sets.at(-1).done ? `<button class="link" id="cut${n}" data-act="cutSet" data-n="${n}">${icon('minus')}Remove set</button>` : ''}${platesBtn(i, n, all ? null : nextWeight(i))}<button class="link" id="br${n}" data-act="breakTime" data-n="${n}">${icon('clock')}${restOf(n) ? `Break ${C.clock(restOf(n) * 1000)}` : 'No break'}</button>${all || paired(state.active.items, n) || state.active.items.filter(unfinished).length < 2 ? '' : `<button class="link" id="jn${n}" data-act="joinLive" data-n="${n}">${icon('link')}Superset</button>`}${all ? '' : `<button class="link" id="sw${n}" data-act="swapEx" data-n="${n}">${icon('swap')}Replace</button><button class="link" id="sk${n}" data-act="skipEx" data-n="${n}" aria-label="Skip ${name}">${icon('next')}Skip</button>`}${i.note || noting.has(n) || !inSaved(i) ? '' : `<button class="link" id="nt${n}" data-act="noteEx" data-n="${n}">${icon('note')}Add note</button>`}</div>
    ${i.note || noting.has(n) ? noteBox('item:' + n, 'Note, kept for next time', i.note, cardio ? 'Speed, incline settings…' : 'Seat height, grip, cues…') : ''}</section>`;
}

// ---------- Dock: navigation, or the break timer during a workout ----------
const NAV = [['today', 'Today', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'], ['workouts', 'Workouts', 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12'], ['calendar', 'Calendar', 'M4 6h16v14H4zM4 10.5h16M8 3v4M16 3v4'], ['progress', 'Progress', 'M4 4v16h16M8 15l4-5 3 3 5-7'], ['you', 'You', 'M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21c0-9 16-9 16 0']];
function renderDock(route) {
  const a = state.active;
  if (route === 'active' && a?.type === 'workout') {
    if (a.cd) {
      const work = a.cd.kind === 'work', i = a.items[a.cd.ei], step = work && i.mode === 'cardio' ? 60 : 15, by = step === 60 ? '1m' : 15;
      dock.innerHTML = `<div class="break on ${a.cd.kind}" role="group" aria-label="${work ? 'Set timer' : 'Break timer'}"><i class="drain" data-drain></i>${work ? `<div class="grow"><b class="big" data-cd></b><span class="small">${esc(i.name)}</span></div>` : `<button class="grow pickbreak" id="pickbreak" data-act="breakTime" data-n="${a.cd.ei}"><b class="big" data-cd></b><span class="small">Change break</span></button>`}<button class="btn alt" id="less" data-act="cd" data-by="-${step}" aria-label="${step} seconds less">−${by}</button><button class="btn alt" id="more" data-act="cd" data-by="${step}" aria-label="${step} seconds more">+${by}</button><button class="btn" data-act="skip">${work ? 'Stop' : 'Skip'}</button></div>`;
    } else {
      const n = current(a), next = a.items[n], rest = next && restOf(n);
      dock.innerHTML = `<div class="break">${next && inRound(a) ? `<div class="grow"><b>Now: ${esc(next.name)}</b><span class="soft small">Straight on, no break yet</span></div><button class="btn" data-act="showNext">Show</button>` : next ? `<div class="grow"><b>${rest ? `Break ${C.clock(rest * 1000)}` : 'No break'}</b><span class="soft small">Next: ${esc(next.name)}</span></div><button class="btn alt" id="change" data-act="breakTime" data-n="${n}">Change</button>${rest ? `<button class="btn" data-act="break" data-n="${n}">Start</button>` : ''}` : '<b class="grow">All sets done</b><button class="btn" data-act="finish">Finish workout</button>'}</div>`;
    }
    return;
  }
  const here = { workout: 'workouts', edit: 'workouts', plans: 'workouts', plan: 'workouts', editplan: 'workouts', run: 'workouts', shared: 'workouts', sharedplan: 'workouts', done: 'today', supplements: 'today', fix: 'progress', month: 'progress' }[route] || route;
  dock.innerHTML = (a && !(a.type === 'run' && route === 'run') ? `<a class="resume" href="${a.type === 'run' ? '#/run' : '#/active'}"><span>Back to ${a.type === 'run' ? 'your run' : esc(a.name)}</span><b data-total></b></a>` : newer && !a ? '<button class="resume" id="newer" data-act="updateApp"><span>New version ready</span><b>Update</b></button>' : '')
    + `<nav aria-label="Main">${NAV.map(([k, t, d]) => `<a href="#/${k}" ${k === here ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${t}</a>`).join('')}</nav>`;
}

// ---------- Render and clock ----------
let route = '', prevHash = null, drawnOn = '', newer = false; // newer: a later version of the app is waiting for a reload
/** What's typed into a form here but not saved, so redrawing the screen doesn't wipe it. */
const typed = () => [...app.querySelectorAll('form[data-form]:not([data-sent]) [name]')].filter((e) => (e.matches('select') ? !e.selectedOptions[0].defaultSelected : e.value !== e.defaultValue)).map((e) => [`[data-form=${e.form.dataset.form}] [name=${e.name}]`, e.value]);
function render() {
  const on = document.activeElement, focus = on?.id, caret = on?.matches?.('textarea, input:not([type])') ? [on.selectionStart, on.selectionEnd] : null, hash = location.hash;
  const sent = hash.startsWith('#w=') ? 'shared' : hash.startsWith('#p=') ? 'sharedplan' : '', [, r, arg] = hash.split('/');
  route = sent || (Object.hasOwn(views, r || '') && !/^shared/.test(r) ? r : 'today');
  if (route === 'active' && state.active?.type !== 'workout') route = 'today'; // finished already, and you came Back to it
  const keep = hash === prevHash ? typed() : [];
  drawnOn = today(); arrived(); resetCharts();
  const was = app.dataset.route;
  app.dataset.route = route;
  app.innerHTML = views[route](sent ? (sent === 'shared' ? codeFrom : planFrom)(hash) : arg);
  for (const [where, v] of keep) { const el = $(where, app); if (el) el.value = v; }
  renderDock(route);
  bindCharts(app);
  const tab = $('.six [aria-current]', app);
  if (tab) tab.parentElement.scrollLeft = tab.offsetLeft - tab.parentElement.offsetLeft - 60; // six tabs don't fit the narrowest phones
  if (hash !== prevHash && !(route === 'calendar' && was === 'calendar')) scrollTo(0, 0);
  if (hash !== prevHash) prevHash = hash; else if (focus) {
    const el = document.getElementById(focus);
    el?.focus({ preventScroll: true });
    if (el && caret) el.setSelectionRange(...caret);
  }
  just = '';
  watchFigures();
  paint();
  paintRun();
  paintMonth();
  wake();
  gpsSync(route);
}
// Figures off screen stop moving, to save battery.
const seen = new IntersectionObserver((l) => { for (const e of l) e.isIntersecting ? e.target.unpauseAnimations() : e.target.pauseAnimations(); });
function watchFigures() { seen.disconnect(); for (const f of app.querySelectorAll('.figure')) if (f.querySelector('animate')) seen.observe(f); }
hooks.render = render;
hooks.saved = () => { mirror(); planDoses(); };
hooks.pick = (o) => picker(o);
hooks.reached = (m) => { beep(); tell(`${km(m)} done`, 'Keep going, or finish your run.', 'goal', '#/run'); };
function paint() {
  const a = state.active;
  paintLock();
  if (a?.type === 'run' && route === 'run') paintRun();
  if (!a) return;
  const now = Date.now(), ms = C.elapsed(a, now);
  for (const el of document.querySelectorAll('[data-total]')) el.textContent = C.clock(ms);
  const k = $('[data-kcal]'), c = k && C.calories(body(), C.EFFORT[a.effort].met, ms);
  if (k) k.textContent = c === null ? '' : `, ${Math.round(c)} kcal`;
  const cd = $('[data-cd]');
  if (cd && a.cd) {
    const left = C.remaining(a, now);
    cd.textContent = C.clock(left, true);
    $('[data-drain]').style.width = `${Math.max(0, Math.min(100, (100 * left) / a.cd.total))}%`;
  }
}
/** Drops a message down from the top, or sends it as a phone notification if you're in another app. */
function tell(title, text, tag, to) {
  if (document.hidden) notify(title, text, tag);
  dropDown(title, text, () => { go(to); setTimeout(() => $('.set.next')?.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }), 150); });
}
/** What to do after a break: "Next: Lat pulldown, set 2 of 3". */
function upNext(a) { const i = a.items[current(a)]; return i ? `Next: ${i.name}, set ${i.sets.findIndex((s) => !s.done) + 1} of ${i.sets.length}` : 'Every set is done.'; }
function tickClock() {
  const a = state.active;
  if (a?.cd && !a.pausedAt && C.remaining(a, Date.now()) <= 0) {
    const { kind, ei, si, endsAt, total } = a.cd;
    a.cd = null;
    if (kind === 'work') { const i = a.items[ei], s = i.sets[si], was = recordNow(i); s.r = Math.round(total / 1000); s.done = true; didSet(i); settle(ei); startBreak(ei, endsAt); cheer(i, was); if (inRound(a)) tell('Time’s up', upNext(a), 'break', '#/active'); }
    else tell('Break over', upNext(a), 'break', '#/active');
    beep(); commit();
    if (route === 'active') render(); else paint();
  } else paint();
  // A new day: move Today and the calendar on, unless you're in the middle of typing.
  if (drawnOn !== today() && !dlg.open && !document.activeElement?.matches('input, textarea, select')) render();
}
setInterval(tickClock, 250);
setInterval(remind, 20000);
setInterval(() => remindDoses(tell), 20000);
setTimeout(() => remindDoses(tell), 1500);

const allDone = (a) => !a.items.some(unfinished);
/** An exercise closes itself when its last set is done. */
function settle(n) { if (!unfinished(state.active.items[n])) opened.delete(+n); }
/** Counts down the break that belongs to exercise `n`, if it has one. Partway through a superset there's none, unless you ask for it. */
function startBreak(n, from = Date.now(), asked = false) {
  const a = state.active, ms = restOf(n) * 1000;
  a.cd = ms && !allDone(a) && (asked || !midRound(a.items, +n)) ? { kind: 'break', endsAt: (a.pausedAt ?? from) + ms, total: ms, ei: lastOf(a.items, +n), si: 0 } : null;
}

// Sound has to be unlocked by a tap, so any tap does it.
let audio;
addEventListener('pointerdown', () => { try { audio ??= new AudioContext(); if (audio.state !== 'running') audio.resume(); } catch { /* no sound */ } });
function beep() {
  navigator.vibrate?.([400, 150, 400, 150, 400]);
  if (!audio) return;
  for (const d of [0, 0.25, 0.5]) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d;
    o.frequency.value = d === 0.5 ? 1175 : 880;
    g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.22);
  }
}
let lock = null, asking = false;
/** Keeps the screen on while the clock runs. One request at a time, or a forgotten one would keep it on afterwards. */
async function wake() {
  if (asking || !navigator.wakeLock) return;
  asking = true;
  const want = () => !!state.active && !state.active.pausedAt && document.visibilityState === 'visible', held = () => !!lock && !lock.released;
  try { for (let n = 0; n < 4 && want() !== held(); n++) { if (want()) lock = await navigator.wakeLock.request('screen'); else await lock.release(); } } catch { /* not allowed: the timers still keep time */ }
  asking = false;
}
/** Another window of the app may have saved something, or finished the workout that's open here. */
function catchUp() { if (sync()) { if (dlg.open) { close(); toast('Updated from your other window.'); } render(); } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') catchUp(); tickClock(); wake(); remindDoses(tell); });
addEventListener('pageshow', catchUp);

// ---------- Actions ----------
function begin(next, hash) {
  const start = () => { state.active = { startedAt: Date.now(), pausedAt: null, pausedMs: 0, cd: null, ...next }; commit(); go(hash); };
  if (state.active) confirmBox('Something is already running', `Starting this discards “${state.active.name}”.`, 'Discard and start', start);
  else start();
}
const remove = (key, id, title, text) => confirmBox(title, text, 'Delete', () => { state[key] = state[key].filter((x) => x.id !== id); if (key === 'workouts') { forgetWorkout(id); edits.drop(id); } commit(); if (key === 'workouts') go('#/workouts', true); else render(); });

const act = {
  ...planActs, ...logActs, ...fixActs, ...lockActs, ...gpsActs, ...measureActs, ...suppActs, ...summaryActs, ...barActs((n) => nextWeight(state.active.items[n])),
  ...codeActs,
  updateApp() {
    const update = () => { try { sessionStorage.setItem('updated', '1'); } catch { /* it updates without saying so */ } $('#newer b').textContent = 'Updating…'; location.reload(); };
    if (typed().length) confirmBox('Update now?', 'What you’ve typed on this screen isn’t saved yet.', 'Update', update, ''); else update();
  },
  ...playerActs({
    link: (at, ex) => withVideo(at, ex)?.video || '',
    save(at, ex, url) {
      const x = withVideo(at, ex), kept = at[0] === 'a' && state.workouts.find((w) => w.id === state.active.wid)?.items.find((i) => i.exId === ex);
      if (x) x.video = url;
      if (kept) kept.video = url;
      if (at[0] === 'd') edits.keep(); else commit();
      render();
    },
  }),
  close,
  begin({ wid }) { if (wid === 'run') act.startRun(); else act.start({ id: wid }); },
  newFromPlan() { act.leaveDraft(); act.new(); },
  new() { go('#/edit/' + (edits.started() || edits.add({ id: S.newId(), isNew: true, name: '', effort: 'moderate', color: state.workouts.length % COLORS.length, video: '', items: [] })).id); },
  start({ id }) {
    const w = state.workouts.find((x) => x.id === id);
    if (!w.items.length) return toast('Add an exercise to this workout first.');
    opened.clear(); noting.clear();
    begin({ type: 'workout', wid: w.id, color: w.color, name: w.name, effort: w.effort, items: thisWeek(w.id, w.items).map((i) => { const e = findEx(i.exId); return { ...live(e, { rest: i.rest, target: i.reps, ...(i.low && { low: i.low }), targetW: i.weight, video: i.video, ...(i.note && { note: i.note }), ...(i.join && { join: true }) }), sets: Array.from({ length: i.sets }, () => ({ w: null, r: null, done: false })) }; }) }, '#/active');
  },
  tryBuzz() { beep(); toast(navigator.vibrate ? 'Sent a buzz and a beep. Nothing? Check your phone’s vibration and volume.' : 'Sent a beep. This browser can’t make the phone buzz.'); },
  startRun() { const place = state.prefs.place; begin({ type: 'run', wid: 'run', color: 4, name: place ? 'Treadmill run' : 'Run', effort: 'moderate', items: [], ...(place ? { place } : state.prefs.goal && { goal: state.prefs.goal }) }, '#/run'); },
  place({ v }) { if (v === 'treadmill') state.prefs.place = v; else delete state.prefs.place; commit(); render(); },
  copy({ id }) { const w = structuredClone(state.workouts.find((x) => x.id === id)); w.id = S.newId(); w.name = (w.name.slice(0, 55) + ' copy'); state.workouts.unshift(w); commit(); go('#/workout/' + w.id); toast('Copied. This is the copy.'); },
  delWorkout({ id }) { const p = inPlans(id); remove('workouts', id, 'Delete this workout?', `${p.length ? `It will also come out of ${p.map((x) => `“${x.name}”`).join(' and ')}. ` : ''}Your history for it is kept.`); },

  // Editor
  pick() {
    if (draft.items.length >= 40) return toast('40 exercises is the most.');
    picker({ title: 'Add exercise', done(e) { draft.items.push({ exId: e.id, sets: e.mode === 'cardio' ? 1 : 3, reps: usual(e.mode), rest: usualRest(e.mode), video: '' }); render(); toast(`${e.name} added`); } });
  },
  choose({ id, also }) { const { done, also: l } = picked; close(); done(findEx(id), l[also]); },
  newEx() { exForm(); }, editEx({ id }) { exForm(findEx(id)); },
  delEx({ id }) {
    const used = [...state.workouts, ...edits.unsaved()].filter((w) => w.items.some((i) => i.exId === id));
    if (used.length) return toast(`Remove it from “${used[0].name || 'New workout'}” first.`);
    remove('exercises', id, 'Delete this exercise?', 'Past workouts that used it are kept.');
  },
  move({ n, by }) { moveItem(draft.items, +n, +by); render(); },
  dropItem({ n }) { removeItem(draft.items, +n); render(); },
  joinEdit() {
    pairBox(draft.items.map((i) => findEx(i.exId)), [], '', (which) => {
      for (const i of draft.items) i.rest = C.parseNum(i.rest) ?? 90; // may still be typing
      joinItems(draft.items, which); render(); toast('Superset made');
    });
  },
  splitEdit({ n }) { split(draft.items, +n); render(); },
  cancelEdit() { const { id } = draft; edits.drop(id); go(state.workouts.some((w) => w.id === id) ? '#/workout/' + id : '#/workouts', true); },
  saveEdit() {
    if (!draft.name.trim()) { toast('Give the workout a name.'); return $('[data-draft=name]').focus(); }
    if (!draft.items.length) return toast('Add at least one exercise.');
    for (const x of [draft, ...draft.items]) if (x.video.trim() && !S.safeUrl(x.video)) return toast(`“${x.video.slice(0, 40)}” isn’t a web link.`);
    for (const i of draft.items) if (i.mins !== undefined) {
      const v = C.parseNum(i.mins);
      if (!v || v > 240) return toast(`${findEx(i.exId).name}: Minutes must be from 1 to 240.`);
      i.reps = Math.max(1, Math.round(v * 60)); delete i.mins;
    }
    for (const i of draft.items) if (typeof i.reps === 'string') { // "8-12" is a range
      const m = /^\s*(\d+)\s*(?:-|–|to)\s*(\d+)\s*$/.exec(i.reps);
      if (m && +m[1] >= 1 && +m[1] < +m[2]) { i.low = +m[1]; i.reps = +m[2]; } else { delete i.low; if (m && +m[1] === +m[2]) i.reps = +m[1]; }
    }
    for (const i of draft.items) for (const [k, t, lo, hi] of [['sets', 'Sets', 1, 20], ['reps', isTimed(findEx(i.exId).mode) ? 'Seconds' : 'Reps', 1, 14400], ['rest', 'Break', 0, 900]]) {
      const v = C.parseNum(i[k]);
      if (v === null || v < lo || v > hi) return toast(`${findEx(i.exId).name}: ${t} must be from ${lo} to ${hi}.`);
      i[k] = Math.round(v);
    }
    for (const i of draft.items) if (i.wt !== undefined || i.weight > 2000) return toast(`${findEx(i.exId).name}: check the weight.`);
    const w = S.cleanWorkout(draft), at = state.workouts.findIndex((x) => x.id === w.id);
    if (at < 0) state.workouts.unshift(w); else state.workouts[at] = w;
    edits.drop(w.id); commit(); go(planDrafting() ? '#/editplan/' + planDrafting().id : '#/workout/' + w.id, true); toast(planDrafting() ? 'Workout saved. You can add it to your plan now.' : 'Workout saved');
  },

  // Active workout
  pause() { const a = state.active; a.pausedAt ? C.resume(a, Date.now()) : C.pause(a, Date.now()); commit(); render(); },
  tick({ n, s }) {
    const a = state.active, i = a.items[n], x = i.sets[s], was = recordNow(i);
    x.done = !x.done;
    if (!x.done && a.cd?.kind === 'break' && lastOf(a.items, +n) === a.cd.ei) a.cd = null; // ticked by mistake: no break either
    if (x.done) {
      const h = hint(i, +s); // empty boxes take the numbers shown in grey
      if (i.mode === 'weight') x.w ??= h.w;
      x.r ??= h.r;
      didSet(a.items[n]); startBreak(n); settle(n); just = `${n}-${s}`;
      if (allDone(a)) toast('All sets done. Finish when you’re ready.');
      cheer(i, was);
    }
    commit(); render();
    const cur = current(a);
    if (x.done && cur >= 0 && (!unfinished(i) || (cur !== +n && paired(a.items, +n)))) act.showNext();
  },
  showNext() { toCard(current(state.active)); },
  /** Just for today, like the other changes you make during a workout. */
  joinLive({ n }) {
    const { items } = state.active;
    pairBox(items.map((i) => ({ ...i, off: !unfinished(i) })), [+n], `<p>${ONLY_NOW}</p>`, (which) => {
      const a = state.active, to = joinItems(a.items, which);
      if (a.cd) a.cd.ei = a.cd.kind === 'break' ? lastOf(a.items, to[a.cd.ei]) : to[a.cd.ei];
      moveCards((k) => to[k]); commit(); render(); toast('Superset made');
    });
  },
  splitLive({ n }) { split(state.active.items, +n); commit(); render(); },
  /** Everything in this session in one list, to skip, replace or add to. */
  changeLive() {
    const a = state.active, top = dlg.open ? dlg.scrollTop : 0;
    open(`<form class="stack"><div class="head tight"><h2>Change this session</h2><button class="link">Done</button></div><p>${ONLY_NOW}</p>
      <ul class="list">${a.items.map((i, n) => { const on = unfinished(i), did = i.sets.filter((s) => s.done).length, name = esc(i.name); return `<li class="ex ${i.skip ? 'skipped' : ''}">${still(i.anim)}<div class="grow"><h3>${name}</h3><p class="soft small">${i.skip ? skipText(i) : on ? (did ? `${did} of ${i.sets.length} sets done` : `${i.sets.length} set${i.sets.length === 1 ? '' : 's'}`) : 'Done'}</p>${on || i.skip ? `<div class="row chips"><button type="button" class="link" id="lsw${n}" data-act="swapEx" data-n="${n}" data-list="1" aria-label="Replace ${name}">${icon('swap')}Replace</button><button type="button" class="link" id="lsk${n}" data-act="skipEx" data-n="${n}" data-list="1" aria-label="${i.skip ? `Put ${name} back` : `Skip ${name}`}">${i.skip ? 'Put back' : `${icon('next')}Skip`}</button></div>` : ''}</div></li>`; }).join('')}</ul>
      <button type="button" class="btn alt wide" data-act="addLive">${icon('plus')}Add exercise</button></form>`, close);
    dlg.scrollTop = top;
  },
  skipEx({ n, list }) {
    const a = state.active, i = a.items[n], off = C.skipItem(a, +n);
    if (off) opened.delete(+n); else opened.set(+n, true);
    commit(); render(); toast(off ? `${i.name} skipped for this session` : `${i.name} is back in`);
    if (list) { act.changeLive(); document.getElementById('lsk' + n).focus({ preventScroll: true }); } else if (off && current(a) >= 0) act.showNext();
  },
  swapEx({ n, list }) {
    const { items, wid } = state.active, i = items[n], did = i.sets.some((s) => s.done), not = (x) => !items.some((y) => y.exId === x.exId);
    // What the plan offers in its place, or the exercise this one took the place of.
    const also = [...thisWeek(wid, othersFor(wid, i.exId)), ...(inSaved(i) ? [] : thisWeek(wid, state.workouts.find((w) => w.id === wid)?.items || []).filter((x) => othersFor(wid, x.exId).some((o) => o.exId === i.exId)))].filter(not);
    if (did && items.length >= 40) return toast('40 exercises is the most.');
    picker({
      title: `Replace ${i.name}`, like: i, also, has: items.map((x) => x.exId),
      top: `<p>${ONLY_NOW}${did ? ' The sets you’ve done are kept.' : ''}</p>${items.length > 1 && !did ? `<button type="button" class="btn danger" data-act="takeOut" data-n="${n}">${icon('trash')}Remove it from this session</button>` : ''}`,
      done(e, x) {
        const same = e.mode === i.mode || !(isTimed(e.mode) || isTimed(i.mode)), a = state.active;
        const at = C.swapItem(a, +n, live(e, x ? { rest: x.rest, target: x.reps, ...(x.low && { low: x.low }), targetW: x.weight ?? null, video: x.video, ...(x.note && { note: x.note }) } : { rest: same ? i.rest : usualRest(e.mode), target: same ? i.target : usual(e.mode), ...(same && i.low && { low: i.low }) }), x ? (did ? undefined : x.sets) : e.mode === 'cardio' ? 1 : i.mode === 'cardio' ? 3 : undefined);
        if (at === +n) noting.delete(at); else { moveCards((k) => (k >= at ? k + 1 : k)); opened.delete(+n); opened.set(at, true); }
        commit(); render(); toast(`Replaced with ${e.name}`);
        if (list) { opened.set(at, true); render(); toCard(at); }
      },
    });
  },
  takeOut({ n }) {
    const a = state.active, before = a.items.length, { name } = a.items[n];
    C.dropItem(a, +n); close();
    if (a.items.length < before) moveCards((k) => (k === +n ? null : k > n ? k - 1 : k)); else settle(n);
    if (allDone(a)) a.cd = null;
    commit(); render(); toast(a.items.length < before ? `${name} removed from this session` : `Skipped the rest of ${name}`);
  },
  addLive() {
    const { items } = state.active;
    if (items.length >= 40) return toast('40 exercises is the most.');
    picker({ title: 'Add exercise', has: items.map((x) => x.exId), top: `<p>${ONLY_NOW}</p>`, done(e) {
      const at = C.addItem(state.active, live(e, { rest: usualRest(e.mode), target: usual(e.mode) }), e.mode === 'cardio' ? 1 : 3);
      opened.set(at, true); commit(); render(); toast(`${e.name} added`);
      toCard(at);
    } });
  },
  useWeight({ n, w }) { const i = state.active.items[n]; i.targetW = +w; for (const s of i.sets) if (!s.done) s.w = null; commit(); render(); toast(`${i.name} set to ${kg(+w)}`); },
  toggleEx({ n }) { const a = state.active; opened.set(+n, !(opened.get(+n) ?? +n === current(a))); render(); },
  noteEx({ n }) { noting.add(+n); render(); document.getElementById('note-item:' + n).focus(); },
  work({ n, s }) { const a = state.active, i = a.items[n], sec = i.sets[s].r || hint(i, +s).r || i.target, now = a.pausedAt ?? Date.now(); i.sets[s].done = false; a.cd = { kind: 'work', endsAt: now + sec * 1000, total: sec * 1000, ei: +n, si: +s }; commit(); render(); },
  keepWeights() {
    const s = lastDone(), w = state.workouts.find((x) => x.id === s?.wid);
    if (w) for (const n of newWeights(s)) for (const i of w.items) if (i.exId === n.exId) i.weight = n.kg;
    commit(); render(); toast('Updated for next time');
  },
  addSet({ n }) { const i = state.active.items[n]; if (i.sets.length < 20) i.sets.push({ w: null, r: null, done: false }); commit(); render(); },
  cutSet({ n }) { const a = state.active; a.items[n].sets.pop(); if ((a.cd?.kind === 'work' && a.cd.ei === +n && a.cd.si >= a.items[n].sets.length) || allDone(a)) a.cd = null; settle(n); commit(); render(); },
  break({ n }) { startBreak(n, undefined, true); commit(); render(); },
  breakTime({ n: on }) {
    const pair = paired(state.active.items, +on), n = lastOf(state.active.items, +on); // a superset's break belongs to its last exercise
    const { name, rest } = state.active.items[n], kept = inSaved(state.active.items[n]);
    breakBox(pair ? 'Break after each round' : 'Break after each set', rest, `<p>${pair ? 'For this superset' : esc(name)}</p>`, `${state.active.items.length > 1 ? '<label class="check"><input type="checkbox" name="all">Use for every exercise in this workout</label>' : ''}<p class="soft small">${kept ? 'This is kept for next time. ' : ''}To change one break only, use −15, +15 or Skip while it’s counting down.</p>`, (sec, f) => {
      const a = state.active, w = state.workouts.find((x) => x.id === a?.wid);
      if (!a?.items[n]) return render();
      C.setBreaks(a, f.all ? [...a.items.keys()] : [+n], sec, Date.now());
      for (const i of w?.items || []) if (f.all || i.exId === a.items[n].exId) i.rest = sec;
      commit(); render(); toast(`${sec ? `Breaks are now ${C.clock(sec * 1000)}` : 'No breaks'} for ${f.all ? 'this workout' : pair ? 'this superset' : name}`);
    });
  },
  allBreaks() { breakBox('Every break', C.parseNum(draft.items[0].rest) ?? 90, '<p>Sets the break after each set for every exercise in this workout.</p>', '', (sec) => { for (const i of draft.items) i.rest = sec; render(); }); },
  workoutBreaks({ id }) {
    const w = state.workouts.find((x) => x.id === id), put = (o) => { for (const i of o?.items || []) i.rest = rest; };
    let rest;
    breakBox('Breaks in this workout', w.items.find((i) => i.rest)?.rest ?? 0, '<p>Sets the break after each set for every exercise here. To give one exercise a different break, use Edit.</p>', '', (sec) => {
      rest = sec; put(state.workouts.find((x) => x.id === id)); put(edits.of(id)); edits.keep(); commit(); render(); toast(sec ? `Breaks are now ${C.clock(sec * 1000)}` : 'No breaks in this workout');
    });
  },
  usualBreak() {
    breakBox('Usual break', usualRest(), '<p>Exercises you add start with this break.</p>', state.workouts.length ? '<label class="check"><input type="checkbox" name="all">Use it in all my workouts too</label>' : '', (sec, f) => {
      state.prefs.rest = sec;
      if (f.all) { for (const i of [...state.workouts, ...edits.unsaved()].flatMap((w) => w.items)) if (findEx(i.exId).mode !== 'cardio') i.rest = sec; edits.keep(); }
      commit(); render(); toast(f.all ? 'Every workout updated' : 'Saved');
    });
  },
  breakPick({ sec }) { const f = $('form', dlg); f.min.value = Math.floor(sec / 60); f.sec.value = sec % 60; f.oninput(); },
  cd({ by }) { const a = state.active, c = a.cd, now = a.pausedAt ?? Date.now(); c.endsAt = Math.max(now + 1000, c.endsAt + by * 1000); c.total = c.kind === 'work' ? Math.max(1000, c.total + by * 1000) : Math.max(c.total, c.endsAt - now); commit(); paint(); },
  skip() { state.active.cd = null; commit(); render(); },
  abandon() { confirmBox('Discard it?', 'The time and anything you logged will be lost.', 'Discard', () => { state.active = null; commit(); go(route === 'run' ? '#/run' : '#/today', true); }); },
  finish() {
    const a = state.active, sets = a.items.flatMap((i) => (i.skip ? i.sets.filter((s) => s.done) : i.sets)), done = sets.filter((s) => s.done).length, typed = sets.filter((s) => !s.done && (s.w !== null || s.r !== null || s.d)).length;
    open(`<form class="stack"><h2>Finish workout</h2><p>${done} of ${sets.length} sets ticked. Only ticked sets are saved.</p>${typed ? `<p class="note">You filled in ${typed} set${typed === 1 ? '' : 's'} without ticking ${typed === 1 ? 'it' : 'them'}.</p>` : ''}<label>Total time<input name="time" value="${C.clock(C.elapsed(a, Date.now()))}"></label><p class="soft small">Change this if you forgot to stop the timer.</p>${buttons('Save workout')}</form>`, (f) => {
      const ms = C.parseDuration(f.time);
      if (!ms || ms > 8.64e7) return toast('Enter the time like 45:00.');
      const log = { id: S.newId(), t: a.startedAt, wid: a.wid, name: a.name, ms, kcal: C.calories(body(), C.EFFORT[a.effort].met, ms), items: a.items.map((i) => ({ exId: i.exId, name: i.name, mode: i.mode, goal: i.target, sets: i.sets.filter((s) => s.done).map(({ done, ...x }) => x) })).filter((i) => i.sets.length) };
      lastId = log.id; state.sessions.push(log); state.active = null; commit(); keepData(); close(); go('#/done', true);
    });
  },
  finishRun() { runForm({ time: C.clock(C.elapsed(state.active, Date.now())) }); },

  // Sharing and backup
  share({ id }) {
    const w = state.workouts.find((x) => x.id === id);
    return sendCode({ kind: 'w', title: w.name, packed: encodeWorkout(w, findEx), says: 'Your weights, notes and history aren’t in it.' });
  },
  paste() {
    open(`<form class="stack"><h2>Add with a code</h2><p>Paste the code a friend sent you. The whole message is fine, and so is a link.</p><label>Code<textarea name="code" class="code" rows="4" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea></label>${buttons('Open')}</form>`, async (f) => {
      const sent = await fromCode(f.code), code = sent ? sent.kind === 'w' && sent.packed : codeFrom(f.code), plan = sent ? sent.kind === 'p' && sent.packed : planFrom(f.code), made = /#\/plan\/(tpl-[\w-]+)/.exec(f.code)?.[1];
      const to = code && decodeWorkout(code) ? '#w=' + code : plan && decodePlan(plan) ? '#p=' + plan : PLANS.some((p) => p.id === made) ? '#/plan/' + made : '';
      if (!to) return toast(f.code.trim() ? 'That code isn’t complete. Copy all of it and try again.' : 'Paste a code first.');
      close(); go(to);
    });
  },
  saveShared() {
    const { workout, exercises } = shared, map = mergeExercises(exercises);
    state.workouts.unshift({ ...workout, items: workout.items.map((i) => ({ ...i, exId: map[i.exId] || i.exId })) });
    commit(); go('#/workout/' + workout.id, true); toast('Saved to your workouts');
  },
  async export() {
    const file = new File([JSON.stringify({ ...state, active: null })], `gym-log-${today()}.json`, { type: 'application/json' });
    const done = (text) => { state.backup = { at: Date.now(), later: null }; commit(); render(); toast(text); };
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return done('Backup saved'); } catch (e) { if (e.name === 'AbortError') return; } }
    saveFile(file); done(`Backup saved to your downloads as ${file.name}`);
  },
  import() {
    open(`<form class="stack"><h2>Restore backup</h2><p>This replaces everything in the app with what’s in the file.</p><label>Backup file<input type="file" name="file" accept=".json,application/json" required></label>${buttons('Replace my data', 'danger')}</form>`, async (f) => {
      let d;
      try { d = JSON.parse(await f.file.text()); } catch { /* handled below */ }
      if (!d || !Array.isArray(d.workouts) || !Array.isArray(d.sessions)) return toast('That isn’t a gym log backup.');
      setState(S.sanitizeState(d)); state.backup = { at: Date.now(), later: null }; edits.clear(); fixes.clear(); resetPlanDraft(); commit(); close(); go('#/today'); toast('Backup restored');
    });
  },
  unit({ k, v }) {
    const box = $('[data-form=profile]').elements, { cm, kilos } = measured(Object.fromEntries(new FormData(box.kg.form))), new_ = (...l) => l.some((n) => box[n] && box[n].value !== box[n].defaultValue);
    const tall = new_('cm', 'ft', 'in') && cm, heavy = new_('kg') && kilos;
    for (const n of ['cm', 'ft', 'in', 'kg']) if (box[n]) box[n].value = box[n].defaultValue;
    state.units[k] = v; commit(); render();
    const now = $('[data-form=profile]').elements, put = (n, x) => { if (now[n]) now[n].value = x; }, inches = Math.round(tall / 2.54);
    if (tall) { put('cm', Math.round(tall * 10) / 10); put('ft', Math.floor(inches / 12)); put('in', inches % 12); }
    if (heavy) put('kg', C.fmtWeight(heavy, wu()));
  },
};

/** Reps, or seconds, to start from. */
const usual = (mode) => ({ cardio: 600, time: 30 }[mode] ?? 10);
/** Choose a break: tap a length or type one. */
function breakBox(title, sec, top, more, done) {
  open(`<form class="stack"><h2>${title}</h2>${top}<div class="grid3 breaks">${[0, 30, 60, 90, 120, 180].map((s) => `<button type="button" class="btn alt" data-act="breakPick" data-sec="${s}">${s ? C.clock(s * 1000) : 'No break'}</button>`).join('')}</div>
    <div class="grid2"><label>Minutes<input name="min" inputmode="numeric" autocomplete="off"></label><label>Seconds<input name="sec" inputmode="numeric" autocomplete="off"></label></div>${more}${buttons('Save break')}</form>`, (f) => {
    const s = C.breakSec(f.min, f.sec);
    if (s === null) return toast('Enter a break of up to 15 minutes.');
    close(); done(s, f);
  });
  const form = $('form', dlg);
  form.oninput = () => { for (const b of form.querySelectorAll('[data-sec]')) b.setAttribute('aria-pressed', +b.dataset.sec === C.breakSec(form.min.value, form.sec.value)); };
  act.breakPick({ sec });
}
/** Choose which exercises go in a superset. `off` ones can't. done([numbers]) */
function pairBox(list, on, top, done) {
  open(`<form class="stack"><h2>Make a superset</h2><p>Do a set of each, one after the other, then take one break.</p>${top}<div>${list.map((e, n) => `<label class="check pair"><input type="checkbox" value="${n}" ${on.includes(n) ? 'checked' : ''} ${e.off ? 'disabled' : ''}>${still(e.anim)}<span>${esc(e.name)}${e.off ? '<br><span class="soft small">Already done</span>' : ''}</span></label>`).join('')}</div>${buttons('Make superset')}</form>`, () => {
    const which = [...dlg.querySelectorAll('input:checked')].map((x) => +x.value);
    if (which.length < 2) return toast('Choose at least two exercises.');
    close(); done(which);
  });
}
/** Keeps cards you opened by hand with their exercise when others move. to(n) is the new number, or null if it's gone. */
function moveCards(to) {
  const o = [...opened], k = [...noting];
  opened.clear(); noting.clear();
  for (const [n, v] of o) if (to(n) !== null) opened.set(to(n), v);
  for (const n of k) if (to(n) !== null) noting.add(to(n));
}
/** How much of the same work another exercise does. 0 unless they share a main muscle. */
function alike(a, b) {
  const x = worksOf(a), y = worksOf(b), all = Object.keys({ ...x, ...y });
  return all.some((m) => x[m] === 1 && y[m] === 1) ? all.reduce((n, m) => n + Math.min(x[m] || 0, y[m] || 0), 0) / all.reduce((n, m) => n + Math.max(x[m] || 0, y[m] || 0), 0) : 0;
}
let picked = null;
/** Choose an exercise, then done(exercise). `has` are ids that are in there already. With `like`, ones that work the same muscles come first. `also` are exercises to offer first, with their own sets and reps: done(exercise, that one). */
function picker({ title, top = '', has = [], like, also = [], done }) {
  picked = { done, also };
  const row = (e) => { const no = has.includes(e.id); return `<button type="button" class="pick" data-act="choose" data-id="${e.id}" ${no ? 'disabled' : ''}>${still(e.anim)}<span>${esc(e.name)}<br><span class="soft small">${no ? 'Already in this workout' : muscles(e.anim)}</span></span></button>`; };
  const fit = (e) => alike(like, e) + (like.mode === 'cardio' && e.mode === 'cardio'), near = like ? allEx().filter((e) => e.id !== like.exId && !has.includes(e.id) && alike(like, e)).sort((a, b) => fit(b) - fit(a)) : [];
  const offer = also.map((x, n) => { const e = findEx(x.exId); return `<button type="button" class="pick" data-act="choose" data-id="${e.id}" data-also="${n}">${still(e.anim)}<span>${esc(e.name)}<br><span class="soft small">${goal(e, x)}${x.note ? `. ${esc(x.note)}` : ''}</span></span></button>`; }).join('');
  const rows = (q) => (!q.trim() && offer ? `<h3>From your plan</h3>${offer}` : '') + (!q.trim() && near.length ? `<h3>Works the same muscles</h3>${near.map(row).join('')}<h3>Everything else</h3>${allEx().filter((e) => !near.includes(e)).map(row).join('')}` : allEx().filter((e) => e.name.toLowerCase().includes(q.trim().toLowerCase())).map(row).join('')) || '<p class="soft">No match. Make it a new exercise instead.</p>';
  open(`<form class="stack"><div class="head" style="margin:0"><h2>${esc(title)}</h2><button type="button" class="link" data-act="close">Cancel</button></div>${top}<button type="button" class="btn alt" data-act="newEx">Make a new exercise</button><label>Search<input id="q" autocomplete="off"></label><div id="picks">${rows('')}</div></form>`, () => {});
  $('#q').oninput = (e) => { $('#picks').innerHTML = rows(e.target.value); };
}
function exForm(e) {
  open(`<form class="stack"><h2>${e ? 'Edit exercise' : 'New exercise'}</h2><label>Name<input name="name" maxlength="60" required value="${esc(e?.name)}"></label>
    <label>What you log<select name="mode">${Object.entries(MODES).map(([k, t]) => `<option value="${k}" ${e?.mode === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <div class="field">Animation<div class="anims">${ANIMS.map((a) => `<label><input type="radio" name="anim" value="${a}" ${(e?.anim || 'squat') === a ? 'checked' : ''}>${still(a, 0.8)}${ANIM_NAMES[a]}</label>`).join('')}</div></div>${buttons(e ? 'Save exercise' : 'Add exercise')}</form>`, (f) => {
    if (!f.name.trim()) return toast('Give the exercise a name.');
    const x = S.cleanExercise({ ...f, id: e?.id || S.newId() });
    if (e) {
      state.exercises = state.exercises.map((y) => (y.id === e.id ? x : y));
      // Seconds can't become reps, so those workouts go back to a usual amount.
      if (isTimed(e.mode) !== isTimed(x.mode)) for (const i of [...state.workouts, ...edits.unsaved()].flatMap((w) => w.items)) if (i.exId === e.id) { i.reps = usual(x.mode); delete i.mins; }
      edits.keep(); commit(); close(); render();
    } else { state.exercises.unshift(x); commit(); act.choose({ id: x.id }); }
  });
}
/** Notes save while you type. key is workout:id, session:id, or item:n for an exercise in the running workout. */
function saveNote(key, v) {
  const [kind, id] = key.split(':'), put = (o) => { if (o) { if (v.trim()) o.note = v; else delete o.note; } };
  if (kind === 'workout') { put(state.workouts.find((w) => w.id === id)); put(edits.of(id)); edits.keep(); }
  if (kind === 'session') { put(state.sessions.find((s) => s.id === id)); }
  if (kind === 'item' && state.active?.items[id]) {
    const i = state.active.items[id], items = state.workouts.find((w) => w.id === state.active.wid)?.items || [];
    put(i); put(items[id]?.exId === i.exId ? items[id] : items.find((x) => x.exId === i.exId)); noting.add(+id);
  }
  commit();
}

/** Height and weight as typed, in cm and kg. */
function measured(f) {
  const w = C.parseNum(f.kg);
  return { cm: 'cm' in f ? C.parseNum(f.cm) : (C.parseNum(f.ft) || 0) * 30.48 + (C.parseNum(f.in) || 0) * 2.54 || null, kilos: w === null ? null : C.fromWeight(w, wu()) };
}
const forms = {
  profile(f) {
    const { cm, kilos: k } = measured(f), age = C.parseNum(f.age);
    for (const [n, what] of [['cm', 'height'], ['ft', 'height'], ['in', 'height'], ['kg', 'weight'], ['age', 'age']]) if (f[n]?.trim() && C.parseNum(f[n]) === null) return toast(`Check your ${what}.`);
    if (cm !== null && (cm < 50 || cm > 280)) return toast('Check your height.');
    if (k !== null && (k < 20 || k > 500)) return toast('Check your weight.');
    if (age !== null && (age < 5 || age > 120)) return toast('Check your age.');
    state.profile = { heightCm: cm, age, sex: f.sex };
    const old = S.latestKg(state);
    if (k !== null && (old === null || C.fmtWeight(old, wu()) !== C.fmtWeight(k, wu()))) state.weights.push({ id: S.newId(), t: Date.now(), kg: k });
    commit(); render(); toast('Saved');
  },
  weigh, measure,
};

// ---------- Events ----------
/** You've left this screen, but the next one isn't drawn yet. */
const leaving = () => moving() || location.hash !== prevHash;
document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b?.dataset.act === 'watch') { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); } if (b && !leaving()) act[b.dataset.act](b.dataset, b); });
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target, f = Object.fromEntries(new FormData(form));
  if (leaving()) return;
  if (!form.dataset.form) return submitDialog(f);
  form.dataset.sent = 1; forms[form.dataset.form](f); delete form.dataset.sent;
});
document.addEventListener('input', (e) => {
  const { draft: dk, item, k, set, note } = e.target.dataset, v = e.target.value;
  if (planInput(e.target) || fixInput(e.target)) return;
  if (dk) { draft[dk] = dk === 'color' ? +v : v; edits.keep(); }
  else if (item !== undefined) {
    const i = draft.items[item], n = C.parseNum(v);
    // A weight is kept in kg straight away, so changing units can't turn it into another one. wt holds typing that isn't a number.
    if (k !== 'wt') i[k] = v; else if (v.trim() && n === null) i.wt = v; else { delete i.wt; i.weight = n === null ? null : C.fromWeight(n, wu()); }
    edits.keep();
  }
  else if (note) saveNote(note, v);
  else if (set && state.active) {
    const [n, s] = set.split(','), num = C.parseNum(v), x = state.active.items[n].sets[s];
    if (k === 'd' || k === 'g') { if (num) x[k] = k === 'd' ? Math.min(2e5, C.fromDist(num, du())) : Math.min(40, num); else delete x[k]; }
    else if (k === 'w') x.w = num === null ? null : Math.min(2000, C.fromWeight(num, wu()));
    else x.r = num === null ? null : Math.min(14400, Math.round(k === 'min' ? num * 60 : num));
    commit();
    if (k === 'w') { const i = state.active.items[n], w = nextWeight(i), p = document.getElementById('pl' + n); $('#warm' + n).innerHTML = warmCard(i, n, w); if (p && unfinished(i)) p.innerHTML = platesText(i, w); }
  }
});
addEventListener('hashchange', () => { if (dlg.open) close(); render(); });
addEventListener('storage', catchUp);
calm.addEventListener('change', render);

render();
if (store.blocked) toast('This browser is blocking storage, so nothing you log will be saved.');
try { if (sessionStorage.getItem('updated')) { sessionStorage.removeItem('updated'); toast('Updated. You’re on the newest version.'); } } catch { /* storage is blocked */ }
if (damaged) toast('Your saved data couldn’t be read, so the app started fresh. The old data was kept aside.');
keepData();
addEventListener('appinstalled', keepData);
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && (!isLocal || new URLSearchParams(location.search).has('sw'))) {
  const look = watchUpdates(navigator.serviceWorker, () => { newer = true; if (!state.active) renderDock(route); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') look(); });
  setInterval(look, 36e5); // left open all day
}
mirror();

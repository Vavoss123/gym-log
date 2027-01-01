// Today, Plans and Calendar screens, calendar export and reminders.
import { backupDue, LATER } from './backup.js';
import * as C from './calc.js';
import { LIB, PLANS } from './data.js';
import { phaseAt, phaseRows } from './leon.js';
import { cleanMusic } from './music.js';
import * as P from './schedule.js';
import { asMade, decodePlan, encodePlan, ownNotes, sameAs } from './share.js';
import { cleanWorkout, newId } from './store.js';
import { draftBox } from './drafts.js';
import { monthReady } from './summary.js';
import { videoLink } from './player.js';
import { $, about, buttons, clipOf, close, commit, confirmBox, dlg, esc, faceOf, fig, findEx, go, goal, gone, hooks, icon, keyText, km, mergeExercises, musicBtn, needStats, open, playBtn, poster, RUN, saveFile, sendCode, sendLink, slotName, state, still, store, thisWeek, timeText, toast, today, train, what, whenText } from './core.js';

/** `waiting` is a plan you left to make or change a workout for it. */
let draft = null, waiting = null, tapped = new Set();
const edits = draftBox(store, 'plans', (id) => planById(id), (d) => { d.days = d.days.filter((x) => x.wid === 'run' || state.workouts.some((w) => w.id === x.wid)); });
const template = (id) => PLANS.find((p) => p.id === id);
const planById = (id) => state.plans.find((p) => p.id === id);
const SHORT = P.DAYS.map((d) => d.slice(0, 3));
const TICK = '<svg class="tickmark" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L19 7"/></svg>';
/** Your saved copy of a ready-made plan, if you haven't changed its days. */
const copyOf = (t) => state.plans.find((p) => isCopy(p, t));
const isCopy = (p, t) => p.name === t.name && p.weeks === t.weeks && p.days.length === t.days.length && p.days.every((d, i) => d.dow === t.days[i].dow && d.wid === t.days[i].wid);
/** The ready-made plan with training notes that this one is, or came from. */
const guideOf = (p) => PLANS.find((t) => t.notes && p.weeks === t.weeks && p.days.some((d) => t.days.some((x) => x.wid === d.wid)));
const unused = () => PLANS.filter((t) => !t.linkOnly && !copyOf(t));
const perWeek = (p) => `${p.days.length} day${p.days.length === 1 ? '' : 's'} a week for ${p.weeks} week${p.weeks === 1 ? '' : 's'}`;
/** One coloured band per training day, so the shape of the week shows at a glance. */
const bands = (p, look = what) => `<div class="bands" aria-hidden="true">${p.days.map((d) => { const w = look(d.wid); return `<div class="c${w.color}"><b>${SHORT[d.dow]}</b>${still(w.anim, 0.7)}</div>`; }).join('')}</div>`;

// ---------- Today ----------
function weekStrip() {
  const t = today(), from = P.mondayOf(t);
  return `<div class="strip">${P.DAYS.map((_, i) => {
    const k = P.addDays(from, i), { items, others } = P.dayView(state, k, t), it = items[0], log = others[0], choice = it?.open && it.status !== 'missed';
    const done = items.length ? items.every((x) => x.status === 'done') : !!log;
    const color = it ? what(it.wid).color : log?.kind === 'run' ? 4 : log ? (state.workouts.find((w) => w.id === log.wid)?.color ?? 4) : null;
    return `<a href="#/calendar/${k}" ${k === t ? 'aria-current="date"' : ''} aria-label="${keyText(k)}, ${esc(dayLabel(items, others))}"><span>${SHORT[i][0]}</span><i class="${color === null ? 'rest' : `c${color}`} ${done ? 'done' : it?.status === 'missed' ? 'missed' : choice ? 'choice' : ''}" ${choice ? `style="--ring:${ring(it.options)}"` : ''}>${done ? TICK : P.fromKey(k).getDate()}</i></a>`;
  }).join('')}</div>`;
}
/** Each option's colour as an equal slice, for days that still need a choice. */
const ring = (options) => `conic-gradient(${options.map((o, n) => `var(--c${what(o.wid).color}) ${(n * 100) / options.length}% ${((n + 1) * 100) / options.length}%`).join(',')})`;
const planName = (x) => planById(x.plan)?.name ?? '';
const pageOf = (wid) => (wid === 'run' ? '#/run' : `#/workout/${wid}`);
/** Today's options as tall colour blocks, side by side. */
const chooser = (x) => `<section class="choose" aria-labelledby="chooseh"><h2 id="chooseh">Choose one for today</h2><div class="options">${x.options.map((o) => { const w = what(o.wid); return `<button class="option c${w.color}" data-act="pickDay" data-date="${o.date}" data-plan="${o.plan}">${fig(w.anim)}<b>${esc(w.name)}</b><span>${esc(planName(o))}</span><span>${timeText(o.time)}</span></button>`; }).join('')}</div></section>`;
const dayLabel = (items, others) => [...items.map((x) => `${slotName(x)} ${{ done: 'done', missed: 'missed', today: 'planned', upcoming: 'planned' }[x.status]}`), ...others.map((o) => `${o.name} done`)].join(', ') || 'nothing planned';
const moment = (d = new Date()) => `<h1>${d.toLocaleDateString(undefined, { weekday: 'long' })}</h1>`;

/** A reminder now and then to keep a copy of everything somewhere safe. */
function backupNote() {
  const d = backupDue(state, Date.now());
  return d ? `<section class="panel stack" id="backupnote"><h2>Save a backup</h2><p>${d.never ? `Your ${d.fresh} sessions are only on this device.` : `It’s been ${d.weeks} weeks since your last one, and you’ve done ${d.fresh} sessions since.`} If your phone is lost or its data is cleared, a backup file brings everything back.</p><div class="grid2"><button class="btn alt" data-act="backupLater">Not now</button><button class="btn" data-act="export">Save backup</button></div></section>` : '';
}

function todayView() {
  const t = today(), plans = P.running(state), { items } = P.dayView(state, t, t), due = items.filter((x) => x.status !== 'done'), next = P.nextUp(state, t, true);
  const from = P.mondayOf(t), days = Array.from({ length: 7 }, (_, i) => P.dayView(state, P.addDays(from, i), t));
  const planned = days.flatMap((d) => d.items), total = planned.length + days.flatMap((d) => d.others).length, logged = [...state.sessions, ...state.runs].filter((x) => { const k = P.keyOf(new Date(x.t)); return k >= from && k <= P.addDays(from, 6); });
  const sum = (f) => logged.reduce((n, x) => n + (x[f] || 0), 0);
  let hero;
  if (due.length) {
    const [x, ...more] = due, w = what(x.wid), run = x.wid === 'run', start = `<button class="btn big" id="begin" data-act="begin" data-wid="${x.wid}">Start${x.options?.length > 1 ? '' : run ? ' run' : ' workout'}</button>`;
    hero = (x.open ? chooser(x) : poster({ ...w, cls: 'hero', moves: true, href: pageOf(x.wid), top: `<p class="when">${timeText(x.time)}${plans.length > 1 && x.plan ? `, ${esc(planName(x))}` : ''}</p>`, more: x.options?.length > 1 ? `<div class="row more"><button class="btn big alt" data-act="unpickDay" data-date="${t}">Change</button>${start}</div>` : start }))
      + more.map((y) => poster({ ...what(y.wid), says: timeText(y.time), href: pageOf(y.wid), more: playBtn(y.wid, what(y.wid).name) })).join('');
  } else if (next) {
    const w = what(next.wid);
    hero = poster({ ...w, name: items.length ? 'Done for today' : 'Rest day', cls: 'hero', says: `Next up: ${slotName(next)}. ${whenText(next.date, next.time)}.`, more: '<a class="btn big" href="#/workouts">Train anyway</a>' });
  } else {
    hero = poster({ color: 0, anim: 'squat', name: plans.length ? 'Plan finished' : 'Pick a plan', cls: 'hero', moves: true, says: plans.length ? 'Choose what comes next, or run it again.' : 'Choose your days and times, and each session will be waiting here.', more: '<a class="btn big" href="#/plans">See plans</a>' });
  }
  return `<div class="head">${moment()}<p class="soft">${new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}</p></div>
    <div class="bleed">${hero}</div>${weekStrip()}
    <div class="stack">${stale()}
    <div class="facts"><div><b>${logged.length}${planned.length ? `<small>/${total}</small>` : ''}</b>sessions this week</div><div><b>${Math.round(sum('ms') / 60000)}</b>minutes</div><div><b>${Math.round(sum('kcal'))}</b>kcal, estimated</div></div>${monthReady()}${backupNote()}
    ${plans.map((r) => [r.plan, P.weekOf(r, t)]).filter(([, week]) => week).map(([p, week]) => `<a class="rowlink" href="#/plan/${p.id}"><span class="row ends"><b>${esc(p.name)}</b><span class="soft small">Week ${week} of ${p.weeks}${guideOf(p) ? `. ${phaseAt(week).focus}` : ''}</span></span><span class="meter" aria-hidden="true"><i style="width:${(100 * week) / p.weeks}%"></i></span></a>`).join('')}
    ${needStats()}<div class="grid2"><a class="btn alt" href="#/workouts">Other workout</a><button class="btn alt" data-act="begin" data-wid="run">Start a run</button></div></div>`;
}

// ---------- Plans ----------
const planCard = (p, tag = '') => `<article class="plancard"><div class="bandwrap">${bands(p)}</div><h2><a href="#/plan/${p.id}">${esc(p.name)}</a></h2><p class="soft">${tag || perWeek(p)}</p></article>`;
const progress = (r) => { const w = P.weekOf(r, today()); return w ? `Week ${w} of ${r.plan.weeks}${guideOf(r.plan) ? `. ${phaseAt(w).focus}` : ''}` : today() < P.firstDay(r) ? `Starts ${keyText(P.firstDay(r))}` : 'Finished'; };
/** The running plans laid over each other: what each training day offers. */
function layers(plans) {
  const t = today(), from = P.mondayOf(t), ahead = Array.from({ length: 7 }, (_, n) => P.optionsOn(state, P.addDays(from, n + (P.addDays(from, n) < t ? 7 : 0))));
  if (plans.length < 2 || !ahead.some((l) => l.length)) return '';
  return `<section class="panel stack"><h2>Your week</h2><p class="soft small">Where plans share a day, you choose which one to do.</p><ul class="plain layers">${ahead.map((l, n) => (l.length ? `<li><b>${SHORT[n]}</b><span>${l.map((o) => `<i class="c${what(o.wid).color}">${esc(what(o.wid).name)}</i>`).join('')}</span></li>` : '')).join('')}</ul></section>`;
}
function plansView() {
  waiting = null;
  const on = P.running(state), mine = state.plans.filter((p) => !on.some((r) => r.plan === p));
  return `<div class="head"><h1>Plans</h1><button class="btn" data-act="newPlan" aria-label="New plan">${icon('plus')}New</button></div>${train('plans')}<div class="stack">
    ${edits.unsaved().map((d) => `<p class="note">You have unsaved changes to “${esc(d.name || 'New plan')}”. <a href="#/editplan/${esc(d.id)}">Keep editing</a></p>`).join('')}
    ${layers(on)}${on.length > 1 ? '<h2 class="gap">Current plans</h2>' : ''}${on.map((r) => planCard(r.plan, `<b class="now">${on.length > 1 ? '' : 'Your current plan. '}${progress(r)}</b>`) + `<div class="grid2"><button class="btn alt" data-act="switchPlan" data-id="${r.planId}">Switch plan</button><button class="btn alt" data-act="stopPlan" data-id="${r.planId}">Stop plan</button></div>`).join('')}
    ${on.length ? `<div class="note stack"><p>${on.length > 1 ? 'Add another and its workouts become more options on the days they share.' : 'Follow another plan at the same time, and you’ll have a choice on the days they share.'}</p><button class="btn" data-act="addPlan">${icon('plus')}Add another plan</button></div>` : ''}
    ${mine.length ? `<h2 class="gap">Saved plans</h2>${mine.map((p) => planCard(p, p.at ? `Saved at week ${p.at} of ${p.weeks}` : '')).join('')}` : ''}
    ${unused().length ? `<h2 class="gap">Ready-made plans</h2><p class="soft">Use one as it is, or make it your own.</p>${unused().map((p) => planCard(p)).join('')}` : ''}
    <div class="gap"><button class="link" data-act="paste">Add with a code</button></div></div>`;
}
/** What changes through the weeks, and the plan's own training notes. */
function guideParts(p, on) {
  const now = on && P.weekOf(on, today()), para = (x) => (typeof x === 'string' ? `<p>${x}</p>` : Array.isArray(x) ? `<dl class="pairs">${x.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>` : `<div><a class="link clip" href="${x.to}" target="_blank" rel="noopener noreferrer">${x.text}</a></div>`);
  return { weeks: `<section class="stack"><h2>Week by week</h2><p class="soft">${on ? 'The app changes your sets and runs to match.' : 'Once you start, the app changes your sets and runs to match.'} Runs you’ve changed yourself stay as they are.</p><ul class="list phases">${phaseRows.map((x) => `<li ${now >= x.from && now <= x.to ? 'aria-current="true"' : ''}><b>${x.when}. ${x.focus}</b><br>${x.how}<br><span class="soft small">${x.runs}</span></li>`).join('')}</ul></section>`,
    notes: `<section class="stack"><h2>Training notes</h2><div class="notes">${p.notes.map(([title, l]) => `<details class="more"><summary>${title}</summary><div class="stack">${l.map(para).join('')}</div></details>`).join('')}</div></section>` };
}
/** One exercise in a plan's list of days. */
const planRow = (i, find = findEx) => { const e = find(i.exId), c = clipOf(i); return `<li${i.join ? ' class="tied"' : ''}>${c ? videoLink(c.url, '', { name: e.name, ex: i.exId, cls: 'watch', body: esc(e.name) + icon('video'), label: `${e.name}. ${c.text}` }) : `<span>${esc(e.name)}</span>`}<b>${goal(e, i)}</b>${i.join ? '<span class="soft also">Superset with the one above</span>' : ''}${i.note ? `<span class="soft also">${esc(i.note)}</span>` : ''}</li>`; };
let incoming = null;
/** A plan someone has sent you, before you save it. */
function sharedPlanView(code) {
  const p = incoming = decodePlan(code);
  if (!p) return gone('This plan is incomplete or damaged. Ask for it to be sent again.');
  const find = (id) => p.exercises.find((e) => e.id === id) || findEx(id), its = (wid) => p.workouts.find((w) => w.id === wid);
  const look = (wid) => { const w = its(wid); return w ? { name: w.name, color: w.color, anim: faceOf(w.items, find), says: about(w, find) } : RUN; };
  return `<div class="bleed tall">${bands(p, look)}</div><p class="back">Shared with you</p><h1>${esc(p.name)}</h1><p class="soft">${perWeek(p)}</p><div class="stack" style="margin-top:16px"><button class="btn big wide" data-act="keepPlan">Save to my plans</button><a class="btn alt wide" href="#/plans">Not now</a>
    <ul class="list">${p.days.map((d) => { const w = look(d.wid); return `<li class="dayline"><i class="c${w.color}"></i><div class="grow"><b>${P.DAYS[d.dow]}</b><br>${esc(w.name)}<br><span class="soft small">${esc(w.says)}</span>${its(d.wid) ? `<ul class="plain small">${its(d.wid).items.map((i) => planRow(i, find)).join('')}</ul>` : ''}</div><span>${timeText(d.time)}</span></li>`; }).join('')}</ul></div>`;
}
const playlist = (p) => `<section class="panel stack"><h2>Playlist</h2>${p.music ? `<div class="row">${musicBtn(p.music, 'btn')}<button class="link" id="music" data-act="music" data-id="${p.id}">Change</button></div><p class="soft small">It’s also there during your workouts.</p>` : `<p class="soft">Add a playlist from Spotify, YouTube Music or another music app. Open it from here or during a workout.</p><div><button class="link" id="music" data-act="music" data-id="${p.id}">${icon('plus')}Add a playlist</button></div>`}</section>`;
function planView(id) {
  const made = template(id), p = (made && copyOf(made)) || made || planById(id), t = p === made ? made : null, on = p && P.runOf(state, p.id), others = P.running(state).length;
  if (!p) return gone('That plan isn’t here any more.');
  const guide = guideOf(p), parts = guide && guideParts(guide, on), items = (wid) => thisWeek(wid, (state.workouts.find((x) => x.id === wid) || LIB[wid]).items);
  const share = `<button class="btn alt" data-act="sharePlan" data-id="${p.id}">${icon('share')}Share plan</button>`;
  return `<div class="bleed tall">${bands(p)}</div><a class="back" href="#/plans">All plans</a><h1>${esc(p.name)}</h1><p class="soft">${perWeek(p)}</p>${t ? `<p>${t.about}</p>` : ''}${guide && !on ? `<p><a href="#/plan/${guide.other[0]}">${guide.other[1]}</a></p>` : ''}${p.at ? `<p class="note" style="margin-top:16px">Saved at week ${p.at} of ${p.weeks}. You can carry on from there.</p>` : ''}
    <div class="stack" style="margin-top:16px">${on ? `<p class="note">${progress(on)}</p>${stale()}<button class="btn big wide" data-act="calBox">Add to my calendar</button>` : `<button class="btn big wide" data-act="startPlan" data-id="${p.id}" ${p.days.length ? '' : 'disabled'}>${others ? 'Use this plan' : p.at ? 'Carry on with this plan' : 'Start this plan'}</button>`}
    <div class="grid2"><button class="btn alt" data-act="customise" data-id="${p.id}">Customise</button>${on ? `<button class="btn alt" data-act="switchPlan" data-id="${p.id}">Switch plan</button>` : t ? share : `<button class="btn alt danger" data-act="delPlan" data-id="${p.id}">Delete</button>`}</div>
    ${!t && p.days.length ? share : ''}
    ${on ? `<div class="row tight"><button class="link" data-act="stopPlan" data-id="${p.id}">Stop plan</button>${p.days.length ? `<button class="link" data-act="startPlan" data-id="${p.id}">Start again from week 1</button>` : ''}</div>` : ''}
    ${p.days.length ? playlist(p) : ''}${parts?.weeks || ''}${parts ? `<h2>${on ? 'This week' : 'Your training week'}</h2>` : ''}
    <ul class="list">${p.days.map((d) => { const w = what(d.wid), has = d.wid === 'run' || state.workouts.some((x) => x.id === d.wid); return `<li class="dayline"><i class="c${w.color}"></i><div class="grow"><b>${P.DAYS[d.dow]}</b><br>${has ? `<a href="${d.wid === 'run' ? '#/run' : `#/workout/${d.wid}`}">${esc(w.name)}</a>` : esc(w.name)}<br><span class="soft small">${esc(w.says)}</span>${d.wid === 'run' ? '' : `<ul class="plain small">${items(d.wid).map((i) => planRow(i)).join('')}</ul>${t ? '' : `<a class="link" href="#/edit/${d.wid}">Edit sets, reps and weights</a>`}`}</div><span>${t ? '' : timeText(d.time)}</span></li>`; }).join('') || '<li>No training days yet.</li>'}</ul>${parts?.notes || ''}</div>`;
}
function editPlanView(id) {
  draft = edits.open(id);
  if (!draft) return gone('That plan isn’t here any more.');
  edits.keep(); waiting = null;
  const opts = (wid) => `<option value="">Rest day</option><option value="run" ${wid === 'run' ? 'selected' : ''}>Run</option>${state.workouts.map((w) => `<option value="${w.id}" ${w.id === wid ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}`;
  return `<h1>${draft.isNew ? 'New plan' : 'Edit plan'}</h1><div class="stack" style="margin-top:16px">
    <label>Name<input data-plan="name" maxlength="60" value="${esc(draft.name)}" placeholder="Summer strength"></label>
    <label>Length<select data-plan="weeks">${[...new Set([1, 2, 3, 4, 6, 8, 10, 12, 16, 24, 52, draft.weeks])].sort((a, b) => a - b).map((n) => `<option value="${n}" ${n === draft.weeks ? 'selected' : ''}>${n} week${n === 1 ? '' : 's'}</option>`).join('')}</select></label>
    <div class="panel">${P.DAYS.map((name, n) => { const d = draft.days.find((x) => x.dow === n), c = d ? what(d.wid).color : null; return `<div class="dayedit ${d ? `c${c}` : ''}"><i></i><b>${SHORT[n]}</b><select id="pd${n}" data-day="${n}" aria-label="${name} workout">${opts(d?.wid)}</select>${d ? `<input id="pt${n}" type="time" data-daytime="${n}" value="${d.time}" aria-label="${name} time" required>` : ''}${d && d.wid !== 'run' ? `<a class="link" data-act="leaveDraft" href="#/edit/${d.wid}">Sets, reps and weights</a>` : ''}</div>`; }).join('')}</div>
    <p class="soft small">Want something different on a day? <button class="link inline" data-act="newFromPlan">Make a new workout</button> and your plan will be waiting here.</p>
    <div class="grid2"><button class="btn alt" data-act="dropPlanDraft">Discard changes</button><button class="btn" data-act="savePlan">Save plan</button></div></div>`;
}
/** A list of every plan that isn't running, to add or to switch to. */
function choosePlan(title, text, instead = '') {
  const list = [...state.plans.filter((p) => !P.runOf(state, p.id)), ...unused()].filter((p) => p.days.length);
  open(`<form class="stack"><div class="head" style="margin:0"><h2>${title}</h2><button type="button" class="link" data-act="close">Cancel</button></div><p>${text}</p><button type="button" class="btn alt" data-act="newPlan">Make a new plan</button><div>${list.map((p) => `<button type="button" class="pick" data-act="startPlan" data-id="${p.id}" data-instead="${instead}">${still(what(p.days[0].wid).anim)}<span>${esc(p.name)}<br><span class="soft small">${p.at ? `Saved at week ${p.at} of ${p.weeks}` : perWeek(p)}</span></span></button>`).join('')}</div></form>`);
}
/** Copies a ready-made plan into yours, adding any workouts it needs. */
function adopt(t) {
  for (const d of t.days) if (d.wid !== 'run' && !state.workouts.some((w) => w.id === d.wid)) state.workouts.push(cleanWorkout(structuredClone(LIB[d.wid])));
  const p = { id: newId(), name: t.name, weeks: t.weeks, days: structuredClone(t.days) };
  state.plans.unshift(p);
  return p;
}

// ---------- Calendar ----------
function calendarView(k) {
  const t = today();
  if (!P.isKey(k)) k = t;
  const month = k.slice(0, 7), prev = P.addDays(month + '-01', -1).slice(0, 8) + '01', next = P.addDays(month + '-01', 32).slice(0, 8) + '01';
  const arrow = (to, label, d) => `<a class="arrow" href="#/calendar/${to}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></a>`;
  return `<div class="head"><h1>${P.fromKey(k).toLocaleDateString(undefined, { month: 'long' })} <span class="soft">${k.slice(0, 4)}</span></h1><div class="arrows">${arrow(prev, 'Previous month', 'M15 5l-7 7 7 7')}${arrow(next, 'Next month', 'M9 5l7 7-7 7')}</div></div>
    <div class="month">${SHORT.map((d) => `<span class="soft small" aria-hidden="true">${d}</span>`).join('')}${P.monthGrid(k).map((c) => {
      const { items, others } = P.dayView(state, c, t);
      return `<a id="d${c}" href="#/calendar/${c}" class="${c.slice(0, 7) === month ? '' : 'out'} ${c === t ? 'today' : ''}" ${c === k ? 'aria-current="date"' : ''} aria-label="${keyText(c)}, ${esc(dayLabel(items, others))}"><span>${Number(c.slice(8))}</span><span class="marks">${items.map((x) => (x.open && x.status !== 'missed' ? x.options.slice(0, 4).map((o) => `<i class="c${what(o.wid).color} dot"></i>`).join('') : `<i class="c${what(x.wid).color} ${x.status}"></i>`)).join('')}${others.map((o) => `<i class="c${o.kind === 'run' ? 4 : state.workouts.find((w) => w.id === o.wid)?.color ?? 4} done"></i>`).join('')}</span></a>`;
    }).join('')}</div>${dayPanel(k, t)}<div class="stack">${stale()}<button class="btn wide" data-act="calBox">Add to my calendar</button>
    ${state.running.length ? '' : '<p class="soft">Start a plan and its gym days fill in here. <a href="#/plans">See plans</a></p>'}</div>`;
}
function dayPanel(k, t) {
  const { items, others } = P.dayView(state, k, t), off = P.optionsOn(state, k), moved = state.extras.filter((e) => e.of === k), skipped = off.length && state.skips.includes(k) && !moved.some((e) => e.date === k), many = state.running.length > 1;
  const line = (color, title, sub, acts = '') => `<li class="dayline"><i class="c${color}"></i><div class="grow"><b>${esc(title)}</b><br><span class="soft small">${sub}</span>${acts ? `<div class="row tight">${acts}</div>` : ''}</div></li>`;
  const planned = items.map((x) => {
    const q = `data-src="${x.src}" data-id="${x.id}" data-date="${k}"`, go = (wid) => (x.status === 'today' ? `<button class="link" data-act="begin" data-wid="${wid}">Start</button>` : ''), from = (o) => (many && o.plan ? `. ${esc(planName(o))}` : '');
    const change = `<button class="link" data-act="moveDay" ${q}>Move</button><button class="link" data-act="skipDay" ${q}>${x.src === 'plan' ? 'Skip' : 'Remove'}</button>`;
    if (x.open && x.status !== 'missed') return `<li><p class="soft">Choose one:</p></li>${x.options.map((o) => line(what(o.wid).color, what(o.wid).name, timeText(o.time) + from(o), `<button class="link" data-act="pickDay" data-date="${k}" data-plan="${o.plan}">Choose</button>${go(o.wid)}`)).join('')}<li class="row tight" style="padding-top:12px">${change}</li>`;
    return line(what(x.wid).color, slotName(x), `${timeText(x.time)}. ${{ done: 'Done', missed: 'Missed', today: 'Planned for today', upcoming: 'Planned' }[x.status]}${x.open ? '' : from(x)}`, x.status === 'done' ? '' : go(x.wid) + (x.options?.length > 1 && !x.open ? `<button class="link" data-act="unpickDay" data-date="${k}">Change</button>` : '') + change);
  });
  const logged = others.map((o) => line(o.kind === 'run' ? 4 : state.workouts.find((w) => w.id === o.wid)?.color ?? 4, o.x.place ? 'Treadmill run' : o.name, `${o.kind === 'run' ? km(o.x.m) + ' in ' : ''}${C.clock(o.x.ms)}. Done${o.x.note ? `. ${esc(o.x.note)}` : ''}`));
  return `<section class="panel daypanel"><div class="head"><h2>${keyText(k)}</h2>${k >= t ? `<button class="link" data-act="addDay" data-date="${k}">Add gym time</button>` : ''}</div>
    <ul class="list">${[...planned, ...logged].join('')}${skipped ? line(what(off[0].wid).color, P.either(off.map((o) => what(o.wid).name)), moved.length ? `Moved to ${keyText(moved.at(-1).date, { weekday: 'long', day: 'numeric', month: 'short' })}` : 'Skipped', k >= t ? `<button class="link" data-act="unskip" data-date="${k}">Put it back</button>` : '') : ''}</ul>${planned.length + logged.length || skipped ? '' : `<p class="soft">${k < t ? 'Nothing logged.' : 'Nothing planned. Rest up, or add a gym time.'}</p>`}</section>`;
}
function dayForm({ title, date, time = '18:00', wid, ok }, save) {
  open(`<form class="stack"><h2>${title}</h2><label>Workout<select name="wid">${state.workouts.map((w) => `<option value="${w.id}" ${w.id === wid ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}<option value="run" ${wid === 'run' ? 'selected' : ''}>Run</option></select></label><div class="grid2"><label>Date<input type="date" name="date" min="${today()}" value="${date < today() ? today() : date}" required></label><label>Time<input type="time" name="time" value="${time}" required></label></div>${buttons(ok)}</form>`, (f) => {
    if (!P.isKey(f.date) || !P.isTime(f.time)) return toast('Choose a date and a time.');
    save(f); commit(); close(); go('#/calendar/' + f.date);
  });
}

// ---------- Adding to the phone's calendar ----------
const events = () => P.calendarEvents(state, new Date(), what);
/** Shown when planned times have changed since they were last sent to a calendar. */
function stale() {
  if (!state.calendar || state.calendar === P.scheduleSig(state)) return '';
  const { series, singles } = events();
  return series.length + singles.length ? '<p class="note">Your gym times have changed since you added them to your calendar. <button class="link inline" data-act="calBox">Update it</button></p>' : '';
}
const ua = navigator.userAgent, android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
function calBox({ said } = {}) {
  const ev = events(), p = state.running.length === 1 ? P.running(state)[0].plan : null, zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!ev.series.length && !ev.singles.length) return open('<form class="stack"><h2>No gym times yet</h2><p>Start a plan, or add a gym time to a day in Calendar. Then you can send them to your calendar app.</p><div class="row end"><button type="button" class="btn alt" data-act="close">Close</button><a class="btn" href="#/plans">See plans</a></div></form>');
  const google = [...P.googleGroups(ev.series, p?.name), ...ev.singles], LEADS = { 15: '15 minutes before', 30: '30 minutes before', 60: '1 hour before', 120: '2 hours before' };
  const label = (e) => (e.dows ? `Every ${e.dows.map((d) => (e.dows.length > 2 ? SHORT[d] : P.DAYS[d])).join(', ').replace(/, ([^,]*)$/, ' and $1')}` : keyText(e.first, { weekday: 'short', day: 'numeric', month: 'short' })) + ` at ${timeText(e.time)}`;
  const byLink = `<section class="stack"><h3>Google Calendar</h3><p class="soft small">${google.length > 1 ? 'Tap each one.' : 'Tap it.'} In Google Calendar, check the time and that it repeats weekly, then press Save. You’ll get your usual Google Calendar alert.</p>${google.map((e) => `<a class="btn alt wide ${tapped.has(label(e)) ? 'was' : ''}" data-act="sentGoogle" data-k="${esc(label(e))}" href="${esc(P.googleUrl(e, { tz: zone, android }))}" ${android ? '' : 'target="_blank" rel="noopener"'}>${tapped.has(label(e)) ? 'Opened: ' : ''}${label(e)}</a>`).join('')}${ev.series.some((e) => e.skips.length) ? '<p class="soft small">Google Calendar will still show the days you’ve skipped or moved, so delete those there.</p>' : ''}</section>`;
  const byFile = `<section class="stack"><h3>${ios ? 'Apple Calendar and others' : 'Samsung, Outlook, Apple and others'}</h3><label>Alert<select data-lead>${Object.entries(LEADS).map(([m, l]) => `<option value="${m}" ${+m === state.prefs.lead ? 'selected' : ''}>${l}</option>`).join('')}</select></label><button type="button" class="btn alt wide" data-act="ics">Get calendar file</button><p class="soft small">Open the file and choose your calendar app. Every session comes with its alert.</p></section>`;
  open(`<form class="stack"><h2>Add to your calendar</h2>${said ? `<p>${esc(said)}</p>` : ''}${state.calendar && state.calendar !== P.scheduleSig(state) ? '<p class="note">Delete the old gym events from your calendar first, or you may see both.</p>' : ''}${ios ? byFile : byLink + byFile}<p class="soft small">This sends a copy. If you change your plan later, the app will remind you to update your calendar.</p><div class="row end"><button type="button" class="btn" data-act="close">Done</button></div></form>`);
}
async function icsFile() {
  const body = P.toIcs(events(), { lead: state.prefs.lead, now: new Date(), url: location.href.split('#')[0] }), file = new File([body], 'gym-times.ics', { type: 'text/calendar' });
  if (ios && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; } } else {
    saveFile(file);
    toast('Downloaded gym-times.ics. Open it to add your gym times.');
  }
  sent();
}
const sent = () => { state.calendar = P.scheduleSig(state); commit(); };

// ---------- Notifications ----------
const canNotify = () => 'Notification' in window && 'serviceWorker' in navigator;
const allowed = () => canNotify() && state.prefs.notify && Notification.permission === 'granted';
export async function notify(title, text, tag) {
  if (!allowed()) return false;
  const o = { body: text, tag, icon: 'icons/icon-192.png', badge: 'icons/badge.png', vibrate: [200, 100, 200], renotify: true };
  const reg = await navigator.serviceWorker.getRegistration();
  try { if (reg?.active) await reg.showNotification(title, o); else new Notification(title, { body: text, tag }); return true; } catch { return false; }
}
/** The offline worker can't read saved data, so leave it a list of coming gym days. */
let mirrorT;
export function mirror() {
  clearTimeout(mirrorT);
  mirrorT = setTimeout(async () => {
    try {
      const box = await caches.open('reminders');
      if (!allowed()) return void await box.delete('days.json');
      const t = today(), list = Array.from({ length: 60 }, (_, i) => P.dayView(state, P.addDays(t, i), t).items).flat().filter((x) => x.status !== 'done').map((x) => ({ date: x.date, text: `${slotName(x)} at ${timeText(x.time)}` }));
      await box.put('days.json', new Response(JSON.stringify(list)));
    } catch { /* storage blocked: calendar alerts still work */ }
  }, 400);
}
/** While the app is open or in the background, remind at the chosen time before a session. */
let reminded = '';
export function remind() {
  if (!allowed() || state.active) return;
  const now = Date.now(), t = today();
  for (const x of P.dayView(state, t, t).items) {
    const at = P.fromKey(x.date, x.time).getTime(), id = x.date + x.time;
    if (x.status === 'today' && now < at && now >= at - state.prefs.lead * 60000 && reminded !== id && sessionStorage.reminded !== id) {
      reminded = sessionStorage.reminded = id;
      notify(`${slotName(x)} at ${timeText(x.time)}`, 'Your workout is ready when you are.', 'gym-day');
    }
  }
}
async function turnOn() {
  if (!canNotify()) return toast('This browser can’t show notifications.');
  if (await Notification.requestPermission() !== 'granted') { hooks.render(); return toast('Notifications are blocked. Allow them for this app in your browser’s site settings.'); }
  state.prefs.notify = true; commit(); hooks.render();
  try { const reg = await navigator.serviceWorker.getRegistration(); await reg?.periodicSync?.register('gym-day', { minInterval: 12 * 3600000 }); } catch { /* only for installed apps on Android */ }
  toast(await notify('Notifications are on', 'You’ll hear when a break is over and on gym days.', 'hello') ? 'Notifications are on' : 'Turned on, but the test didn’t show. Check your phone’s settings.');
}
export function reminderSettings() {
  const on = allowed(), blocked = canNotify() && Notification.permission === 'denied';
  return `<section class="panel stack"><h2>Reminders</h2>
    ${!canNotify() ? `<p>${ios ? 'On iPhone, add this app to your Home Screen first. Then you can turn on notifications here.' : 'This browser can’t show notifications.'}</p>` : blocked ? '<p class="note">Notifications are blocked for this app. Allow them in your browser’s site settings, then come back.</p>'
      : `<button class="switch" role="switch" aria-checked="${on}" id="notify" data-act="${on ? 'notifyOff' : 'notifyOn'}"><span>Notifications</span><i></i></button><p class="soft small">Tells you when a break is over while you’re in another app, and reminds you on gym days.</p>${on ? `<div><button class="link" data-act="tryNotify">${icon('clock')}Test a notification</button><p class="soft small" style="margin-top:8px">It comes 5 seconds later, so you can switch to another app first. If it stays in the tray and doesn’t drop down, open your phone’s settings, find notifications for this app or your browser, and turn on “Pop on screen”.</p></div>` : ''}`}
    <div><button class="link" data-act="tryBuzz">${icon('clock')}Test the buzz</button><p class="soft small" style="margin-top:8px">With the app open, a message drops down and your phone buzzes and beeps when a break ends or you reach your distance goal.</p></div>
    <p class="soft small">Phones can hold back reminders from web apps. For one that’s always on time, put your gym times in your calendar.</p><button class="btn alt" data-act="calBox">Add gym times to your calendar</button></section>`;
}

// ---------- Actions ----------
export const planActs = {
  tryNotify() { toast('Switch to another app now. It comes in 5 seconds.'); setTimeout(async () => { if (!await notify('Break over', 'This is a test. Next: your next set.', 'test')) toast('It didn’t show. Check your phone’s notification settings.'); }, 5000); },
  backupLater() { state.backup.later = Date.now() + LATER; commit(); hooks.render(); toast('OK, you’ll be asked again in a week.'); },
  /** Ready-made plans are in everyone's copy of the app, so a short link is enough. Ones you made or changed go into a code. */
  sharePlan({ id }) {
    const p = template(id) || planById(id), t = PLANS.find((x) => x === p || isCopy(p, x)), used = p === t ? [] : p.days.filter((d) => d.wid !== 'run').map((d) => state.workouts.find((w) => w.id === d.wid));
    const send = (notes) => {
      const short = t && (p === t || (used.every((w) => asMade(w) && !(notes && ownNotes(w))) && new Set(p.days.map((d) => d.time)).size === 1));
      if (short) return sendLink({ title: p.name, text: `Training plan: ${p.name}`, url: `${location.href.split('#')[0]}#/plan/${t.id}`, says: 'Anyone with this link can see the plan, watch its videos and start it. Your playlist and history aren’t included.' });
      return sendCode({ kind: 'p', title: p.name, packed: encodePlan(p, state.workouts, findEx, notes), says: notes ? 'Your notes are in it. Your weights, playlist and history aren’t.' : 'Your weights, notes, playlist and history aren’t in it.' });
    };
    if (!used.some(ownNotes)) return send(false);
    open(`<form class="stack"><h2>Share ${esc(p.name)}</h2><p>Some of its exercises have notes you wrote.</p><label class="check"><input type="checkbox" name="notes">Include my notes</label>${buttons('Share')}</form>`, (f) => { close(); send(!!f.notes); });
  },
  /** Saves a plan from a code. Workouts you already have are used as they are. */
  keepPlan() {
    const { name, weeks, days, workouts, exercises } = incoming, map = mergeExercises(exercises), to = { run: 'run' };
    for (const w of workouts) {
      const x = { ...w, items: w.items.map((i) => ({ ...i, exId: map[i.exId] || i.exId })) }, taken = state.workouts.find((y) => y.id === w.id), twin = [taken, ...state.workouts].find((y) => y && sameAs(y) === sameAs(x));
      if (!twin) { if (taken) x.id = newId(); state.workouts.unshift(x); }
      to[w.id] = (twin || x).id;
    }
    const mine = days.map((d) => ({ ...d, wid: to[d.wid] })), same = state.plans.find((p) => p.name === name && p.weeks === weeks && JSON.stringify(p.days.map((d) => [d.dow, d.time, d.wid])) === JSON.stringify(mine.map((d) => [d.dow, d.time, d.wid]))), p = same || { id: newId(), name, weeks, days: mine };
    if (!same) state.plans.unshift(p);
    commit(); go('#/plan/' + p.id, true); toast(same ? 'You already have this plan.' : 'Saved to your plans. Start it when you’re ready.');
  },
  music({ id }) {
    const p = planById(id) || template(id);
    open(`<form class="stack"><h2>${p.music ? 'Change playlist' : 'Add a playlist'}</h2><p>In your music app, open the playlist, tap Share and copy its link. Then paste it here.</p><label>Playlist link<input name="url" id="musicUrl" inputmode="url" autocomplete="off" autocapitalize="off" maxlength="2000" value="${esc(p.music)}" placeholder="https://open.spotify.com/playlist/…"></label>${p.music ? `<button type="button" class="btn alt danger" data-act="noMusic" data-id="${p.id}">Remove playlist</button>` : ''}${buttons('Save playlist')}</form>`, (f) => {
      const music = cleanMusic(f.url);
      if (!music) { toast('That isn’t a playlist link. It should start with https://'); return $('#musicUrl').focus(); }
      const mine = planById(id) || adopt(template(id));
      mine.music = music; commit(); close(); hooks.render(); toast(p === mine ? 'Playlist saved' : 'Playlist saved. The plan is in your saved plans now.');
    });
  },
  noMusic({ id }) { delete planById(id).music; commit(); close(); hooks.render(); toast('Playlist removed'); },
  newPlan() { go('#/editplan/' + (edits.started() || edits.add({ id: newId(), isNew: true, name: '', weeks: 8, days: [] })).id); },
  leaveDraft() { waiting = draft.id; },
  customise({ id }) {
    const t = template(id);
    if (t) { const p = adopt(t); commit(); toast('Saved to your plans. Make it yours.'); return go('#/editplan/' + p.id); }
    go('#/editplan/' + id);
  },
  savePlan() {
    if (!draft.name.trim()) { toast('Give the plan a name.'); return $('[data-plan=name]').focus(); }
    if (!draft.days.length) return toast('Choose a workout for at least one day.');
    if (!draft.days.every((d) => P.isTime(d.time))) return toast('Set a time for each training day.');
    const p = { id: draft.id, name: draft.name.trim(), weeks: +draft.weeks, ...(planById(draft.id)?.music && { music: planById(draft.id).music }), days: [...draft.days].sort((a, b) => a.dow - b.dow) };
    P.savePlan(state, p, today()); edits.drop(p.id); commit(); go('#/plan/' + p.id, true); toast('Plan saved');
  },
  dropPlanDraft() { const { id } = draft; edits.drop(id); go(planById(id) ? '#/plan/' + id : '#/plans', true); },
  delPlan({ id }) { confirmBox('Delete this plan?', `The workouts in it are kept.${PLANS.some((t) => t.linkOnly && isCopy(planById(id), t)) ? ' To get the plan back, you’ll need its link.' : ''}`, 'Delete', () => { state.plans = state.plans.filter((p) => p.id !== id); edits.drop(id); commit(); go('#/plans', true); }); },
  stopPlan({ id }) { confirmBox(`Stop “${planById(id).name}”?`, `It moves to your saved plans with your place in it, so you can carry on later. Its coming gym days leave the calendar here${state.running.length > 1 ? ', and your other plans carry on' : ''}. Your history is kept.`, 'Stop and save', () => { P.leavePlan(state, id, today()); commit(); go('#/plans'); toast(`Plan stopped and saved.${state.calendar ? ' Remember to delete its events from your phone’s calendar.' : ''}`); }); },
  /** `instead` is the running plan it was opened from, when switching. */
  startPlan({ id, instead = '' }) {
    const p = template(id) || planById(id), same = p.days.every((d) => d.time === p.days[0].time), others = P.running(state).filter((r) => r.plan !== p);
    const radio = (name, value, on, text) => `<label class="check"><input type="radio" name="${name}" value="${value}" ${on ? 'checked' : ''}><span>${text}</span></label>`;
    const saved = (r) => { const w = P.weekOf(r, today()); return `Use it instead of “${esc(r.plan.name)}”<br><span class="soft small">That one is saved${w > 1 ? ` at week ${w}` : ''}, so you can go back to it.</span>`; };
    open(`<form class="stack"><h2>Start ${esc(p.name)}</h2>${others.length ? `<fieldset><legend>Your other plan${others.length > 1 ? 's' : ''}</legend>${radio('instead', '', !instead, `Keep ${others.length > 1 ? 'them' : `“${esc(others[0].plan.name)}”`} as well<br><span class="soft small">You choose which workout to do on days they share.</span>`)}${others.map((r) => radio('instead', r.planId, instead === r.planId, saved(r))).join('')}</fieldset>` : ''}${p.at ? `<fieldset><legend>Where to start</legend>${radio('week', p.at, true, `Carry on from week ${p.at} of ${p.weeks}`)}${radio('week', 1, false, 'Start from week 1')}</fieldset>` : ''}<label>First day<input type="date" name="start" value="${today()}" required></label>${same ? `<label>Gym time<input type="time" name="time" value="${p.days[0].time}" required></label><p class="soft small">Different times on different days? Use Customise.</p>` : ''}${buttons('Start plan')}</form>`, (f) => {
      if (!P.isKey(f.start)) return toast('Choose a first day.');
      if (same && !P.isTime(f.time)) return toast('Choose a gym time.');
      const mine = template(id) ? adopt(p) : p, old = f.instead && planById(f.instead);
      if (same) for (const d of mine.days) d.time = f.time;
      P.usePlan(state, mine.id, f.start, +f.week || 1, today(), f.instead); tapped = new Set(); commit(); close();
      addEventListener('hashchange', () => calBox({ said: old ? `Switched. “${old.name}” is in your saved plans.` : state.running.length > 1 ? `Plan started. You now have ${state.running.length} plans side by side.` : 'Plan started.' }), { once: true }); // changing screen closes dialogs, so open it after
      go('#/today');
    });
  },
  switchPlan({ id }) { choosePlan('Switch plan', `“${esc(planById(id).name)}” will be saved with your place in it.`, id); },
  addPlan() { choosePlan('Add a plan', 'You’ll have it as well as what you’re following now.'); },
  pickDay({ date, plan }) { state.picks[date] = plan; commit(); hooks.render(); $('#begin')?.focus({ preventScroll: true }); if ($('.hero')) scrollTo({ top: 0 }); },
  unpickDay({ date }) { delete state.picks[date]; commit(); hooks.render(); $('.option')?.focus({ preventScroll: true }); },
  addDay({ date }) { dayForm({ title: 'Add gym time', date, ok: 'Add' }, (f) => state.extras.push({ id: newId(), date: f.date, time: f.time, wid: f.wid })); },
  moveDay({ src, id, date }) {
    const x = P.plannedOn(state, date).find((p) => p.src === src && p.id === id), was = state.extras.find((e) => e.id === id);
    dayForm({ title: 'Move session', date, time: x.time, wid: x.wid, ok: 'Move' }, (f) => {
      if (src === 'plan') state.skips.push(date); else state.extras = state.extras.filter((e) => e.id !== id);
      const from = src === 'plan' ? { plan: (x.options.find((o) => o.wid === f.wid) || x).plan, of: date } : was.plan && { plan: was.plan, of: was.of };
      state.extras.push({ id: newId(), date: f.date, time: f.time, wid: f.wid, ...from });
    });
  },
  skipDay({ src, id, date }) { if (src === 'plan') state.skips.push(date); else state.extras = state.extras.filter((e) => e.id !== id); commit(); hooks.render(); toast(src === 'plan' ? 'Skipped' : 'Removed'); },
  unskip({ date }) { P.putBack(state, date, today()); commit(); hooks.render(); },
  calBox, ics: icsFile,
  sentGoogle({ k }) { tapped.add(k); sent(); setTimeout(() => { if (dlg.open) calBox(); }, 600); },
  notifyOn: turnOn,
  notifyOff() { state.prefs.notify = false; commit(); hooks.render(); toast('Notifications are off'); },
};
/** Form fields on these screens that save as you go. Returns true when handled. */
export function planInput(el) {
  const { plan, day, daytime } = el.dataset, v = el.value;
  if (plan) draft[plan] = plan === 'weeks' ? +v : v;
  else if (day !== undefined) {
    const old = draft.days.find((d) => d.dow === +day);
    draft.days = draft.days.filter((d) => d !== old);
    if (v) draft.days.push({ dow: +day, wid: v, time: old?.time || draft.days[0]?.time || '18:00' });
    hooks.render();
  } else if (daytime !== undefined) draft.days.find((d) => d.dow === +daytime).time = v;
  else if ('lead' in el.dataset) { state.prefs.lead = +v; commit(); return true; } else return false;
  edits.keep();
  return true;
}
/** A deleted workout leaves every plan and gym day that used it. */
export function forgetWorkout(wid) {
  for (const p of state.plans) p.days = p.days.filter((d) => d.wid !== wid);
  state.extras = state.extras.filter((e) => e.wid !== wid);
}
export const inPlans = (wid) => state.plans.filter((p) => p.days.some((d) => d.wid === wid));
export const resetPlanDraft = () => edits.clear();
/** The plan to go back to after making a workout. */
export const planDrafting = () => (waiting && edits.open(waiting)) || edits.unsaved().at(-1) || null;
export const planViews = { today: todayView, plans: plansView, plan: planView, sharedplan: sharedPlanView, editplan: editPlanView, calendar: calendarView };

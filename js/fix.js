// Putting a finished workout right: its numbers, its date, what was in it. History changes only when you save.
import * as C from './calc.js';
import { FLAT } from './data.js';
import { draftBox } from './drafts.js';
import { fromKey, keyOf } from './schedule.js';
import { $, close, commit, dateText, du, esc, findEx, go, gone, hooks, icon, minutes, state, still, store, toast, today, wu } from './core.js';

const logged = (id) => state.sessions.find((s) => s.id === id);
export const fixes = draftBox(store, 'sessions', logged, () => {});
let fix = null, back = '';
const empty = (x) => (x.r ?? null) === null && (x.w ?? null) === null && !x.d && !x.g;
/** What a set's boxes hold, by kind of exercise: [key, label, text shown]. Typing that isn't a number is kept in x.bad until it's put right. */
const boxes = {
  weight: () => [['w', wu(), (x) => ((x.w ?? null) === null ? '' : C.fmtWeight(x.w, wu()))], ['r', 'reps', (x) => x.r ?? '']],
  reps: () => [['r', 'reps', (x) => x.r ?? '']],
  time: () => [['r', 'seconds', (x) => x.r ?? '']],
  cardio: () => [['min', 'min', (x) => ((x.r ?? null) === null ? '' : minutes(x.r))], ['d', du(), (x) => (x.d ? C.fmtDist(x.d, du()) : '')], ['g', 'incline %', (x) => x.g ?? '']],
};
const isFlat = (i) => i.mode === 'cardio' && FLAT.has(findEx(i.exId)?.anim), boxesFor = (i) => (isFlat(i) ? boxes.cardio().slice(0, 2) : boxes[i.mode]());
const LAYOUT = { weight: '', reps: 'nowt', time: 'nowt', cardio: 'run' };
const redraw = () => { fixes.keep(); hooks.render(); };

/** Points to fixes you started and didn't save. */
export const unsavedFixes = () => fixes.unsaved().filter((d) => logged(d.id)).map((d) => `<p class="note">You have unsaved changes to “${esc(d.name)}” from ${dateText(d.t)}. <a href="#/fix/${esc(d.id)}">Keep going</a></p>`).join('');

export const fixViews = {
  fix(id) {
    fix = logged(id) ? fixes.open(id) : null;
    if (!fix) return gone('That workout isn’t in your history any more.');
    fixes.keep();
    return `<div class="head"><h1>Fix workout</h1></div><div class="stack"><p><b>${esc(fix.name)}</b>, ${dateText(fix.t)}. Your charts and bests will update. The saved workout stays the same.</p>
      <div class="grid2"><label>Date<input type="date" id="fixdate" data-fix="top" data-k="date" max="${today()}" value="${esc(fix.date ?? keyOf(new Date(fix.t)))}"></label><label>Total time<input id="fixtime" data-fix="top" data-k="time" autocomplete="off" value="${esc(fix.time ?? C.clock(fix.ms))}" placeholder="45:00"></label></div>
      ${fix.items.map((i, n) => { const cols = boxesFor(i), name = esc(i.name), kind = isFlat(i) ? '' : LAYOUT[i.mode]; return `<section class="panel"><div class="row">${still(findEx(i.exId)?.anim || 'squat')}<h2 class="grow">${name}</h2><button class="round danger" data-act="fixDrop" data-n="${n}" aria-label="Remove ${name}">${icon('trash')}</button></div>
        <div class="set cols ${kind}"><span></span>${cols.map(([, t]) => `<span>${t}</span>`).join('')}<span class="sr">remove</span></div>
        ${i.sets.map((x, s) => `<div class="set ${kind}"><b>${s + 1}</b>${cols.map(([k, t, text]) => `<input id="fix${k}${n}-${s}" data-fix="${n},${s}" data-k="${k}" inputmode="${k === 'r' ? 'numeric' : 'decimal'}" autocomplete="off" aria-label="${name} set ${s + 1}, ${t}" value="${esc(x.bad?.[k] ?? text(x))}">`).join('')}<button id="fixcut${n}-${s}" class="tick go" data-act="fixCut" data-n="${n}" data-s="${s}" aria-label="Remove ${name} set ${s + 1}">${icon('minus')}</button></div>`).join('')}
        <div class="row chips"><button class="link" id="fixadd${n}" data-act="fixAdd" data-n="${n}">${icon('plus')}Add set</button></div></section>`; }).join('')}
      <button class="btn alt wide" data-act="fixPick">${icon('plus')}Add exercise</button>
      <div class="grid2"><button class="btn alt" data-act="fixCancel">Discard changes</button><button class="btn" data-act="fixSave">Save changes</button></div></div>`;
  },
};
/** Typing on the screen above. Returns true if it was for here. */
export function fixInput(el) {
  const { fix: at, k } = el.dataset, v = el.value;
  if (!at) return false;
  if (!fix) return true;
  if (at === 'top') {
    if (v === (k === 'date' ? keyOf(new Date(fix.t)) : C.clock(fix.ms))) delete fix[k]; else fix[k] = v;
  } else {
    const [n, s] = at.split(','), x = fix.items[n].sets[s], num = C.parseNum(v);
    if (x.bad) { delete x.bad[k]; if (!Object.keys(x.bad).length) delete x.bad; }
    if (v.trim() && num === null) (x.bad ??= {})[k] = v;
    else if (k === 'w') x.w = num === null ? null : C.fromWeight(num, wu());
    else if (k === 'r' || k === 'min') x.r = num === null ? null : Math.round(k === 'min' ? num * 60 : num);
    else if (num) x[k] = k === 'd' ? C.fromDist(num, du()) : num; else delete x[k];
  }
  fixes.keep();
  return true;
}
/** The first thing wrong with what's typed: [message, id of its box], or null. */
function wrong() {
  for (const [n, i] of fix.items.entries()) for (const [s, x] of i.sets.entries()) {
    const say = (text, k) => [`${i.name}, set ${s + 1}: ${text}`, `fix${k}${n}-${s}`], main = i.mode === 'cardio' ? 'min' : 'r', unit = boxes[i.mode]().find(([k]) => k === main)[1].replace('min', 'minutes');
    if (x.bad) { const [k, v] = Object.entries(x.bad)[0]; return say(`“${v.slice(0, 20)}” isn’t a number.`, k); }
    if (empty(x)) continue;
    if ((x.r ?? null) === null) return say(`add the ${unit}.`, main);
    if (x.r > 14400) return say(`check the ${unit}.`, main);
    if (x.w > 2000) return say('check the weight.', 'w');
    if (x.d > 2e5) return say('check the distance.', 'd');
    if (x.g > 40) return say('incline goes up to 40%.', 'g');
  }
  const ms = fix.time === undefined ? fix.ms : C.parseDuration(fix.time);
  if (fix.time !== undefined && (!ms || ms > 8.64e7)) return ['Enter the time like 45:00.', 'fixtime'];
  if (fix.date === '') return ['Enter the date.', 'fixdate'];
  return fix.date > today() ? ['That date hasn’t happened yet.', 'fixdate'] : null;
}
const leave = () => { const to = back || '#/progress/history'; back = ''; go(to, true); };

export const fixActs = {
  fixSession({ id }) { back = location.hash; close(); go('#/fix/' + id); },
  fixAdd({ n }) { const { sets } = fix.items[n]; if (sets.length >= 20) return toast('20 sets is the most.'); sets.push({ w: null, r: null }); redraw(); document.getElementById(`fix${boxes[fix.items[n].mode]()[0][0]}${n}-${sets.length - 1}`).focus(); },
  fixCut({ n, s }) { fix.items[n].sets.splice(+s, 1); if (!fix.items[n].sets.length) fix.items.splice(+n, 1); redraw(); },
  fixDrop({ n }) { fix.items.splice(+n, 1); redraw(); },
  fixPick() {
    if (fix.items.length >= 40) return toast('40 exercises is the most.');
    hooks.pick({ title: 'Add exercise', has: fix.items.map((i) => i.exId), done(e) { fix.items.push({ exId: e.id, name: e.name, mode: e.mode, sets: [{ w: null, r: null }] }); redraw(); toast(`${e.name} added`); } });
  },
  fixCancel() { fixes.drop(fix.id); leave(); },
  fixSave() {
    const at = state.sessions.findIndex((s) => s.id === fix.id), s = state.sessions[at], bad = wrong();
    if (!s) { fixes.drop(fix.id); return hooks.render(); }
    if (bad) { toast(bad[0]); return $('#' + bad[1])?.focus(); }
    const ms = fix.time === undefined ? s.ms : C.parseDuration(fix.time), was = new Date(s.t), day = new Date(s.t);
    if (fix.date) { const d = fromKey(fix.date, '12:00'); day.setFullYear(d.getFullYear(), d.getMonth(), d.getDate()); }
    const items = fix.items.map((i) => ({ ...i, sets: i.sets.filter((x) => !empty(x)) })).filter((i) => i.sets.length);
    state.sessions[at] = { ...s, t: +day === +was ? s.t : Math.min(Date.now(), +day), ms, kcal: s.kcal && s.ms ? (s.kcal * ms) / s.ms : s.kcal, items };
    fixes.drop(s.id); commit(); leave(); toast('Workout fixed');
  },
};

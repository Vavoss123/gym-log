// Body measurements: waist, arms and so on, each with its own graph. Kept in cm.
import * as C from './calc.js';
import { lineChart } from './charts.js';
import { bin, facts, logList, remove, shortDate, signed } from './log.js';
import { keyOf } from './schedule.js';
import { newId } from './store.js';
import { $, buttons, close, commit, dateMs, hooks, icon, open, state, toast, today, wu } from './core.js';

/** What the Body tab is showing: 'weight' or one of the parts. */
let part = 'weight';
const unit = () => (wu() === 'lb' ? 'in' : 'cm'), toSize = (cm) => (wu() === 'lb' ? cm / 2.54 : cm), show = (cm) => String(Number(toSize(cm).toFixed(1)));
const of = (p) => state.measures.filter((m) => m.part === p).sort((a, b) => a.t - b.t);
/** What was typed, in cm. Undefined, with a message, if it can't be right. */
function read(v, name) {
  const n = C.parseNum(v), cm = n === null ? 0 : wu() === 'lb' ? n * 2.54 : n;
  if (cm >= 10 && cm <= 300) return cm;
  toast(`Check the ${name} size. It should be in ${wu() === 'lb' ? 'inches' : 'cm'}.`);
}

/** The Body tab. weight() draws the part about weight. */
export function bodyView(weight) {
  const pills = `<div class="pills" role="group" aria-label="What to show">${Object.entries({ weight: 'Weight', ...C.PARTS }).map(([k, v]) => `<button id="part-${k}" data-act="bodyPart" data-id="${k}" aria-pressed="${k === part}">${v}</button>`).join('')}</div>`;
  const several = `<div><button class="link" id="several" data-act="measureAll">${icon('plus')}Add all your measurements</button></div>`;
  if (part === 'weight') return pills + weight();
  const l = of(part), name = C.PARTS[part], a = l[0], z = l.at(-1), u = unit();
  return `${pills}<form class="addrow" data-form="measure"><label>${name} (${u})<input name="size" inputmode="decimal" autocomplete="off" required></label><label>Date<input name="date" type="date" max="${today()}" value="${today()}"></label><button class="btn">Add</button></form>${several}
    ${!l.length ? `<p class="panel">Add your ${name.toLowerCase()} size to start the graph. Measure the same spot each time, relaxed, so you can compare.</p>` : `${facts([[show(z.cm), u, 'latest'], ...(l.length > 1 ? [[signed(Math.round((toSize(z.cm) - toSize(a.cm)) * 10), String(Number(Math.abs(toSize(z.cm) - toSize(a.cm)).toFixed(1)))), u, `since ${shortDate(a.t)}`]] : [])])}
    ${lineChart({ title: name, fmt: (v) => `${Number(v.toFixed(1))} ${u}`, axis: String, series: [{ name, cls: 's4', points: l.map((m) => ({ t: m.t, v: toSize(m.cm) })) }] })}<div>${logList(l, 'openMeasure', (m) => ({ title: `${show(m.cm)} ${u}`, sub: '' }))}</div>`}`;
}
export function measure(f) {
  const cm = read(f.size, C.PARTS[part].toLowerCase());
  if (!cm) return;
  state.measures.push({ id: newId(), t: dateMs(f.date), part, cm }); commit(); hooks.render(); toast(`${C.PARTS[part]} added`);
}
export const measureActs = {
  bodyPart({ id }) { for (const form of document.querySelectorAll('.addrow')) form.reset(); part = id; hooks.render(); document.getElementById('part-' + id)?.scrollIntoView({ inline: 'center', block: 'nearest' }); },
  measureAll() {
    const box = ([k, name]) => { const last = of(k).at(-1); return `<label>${name}<input name="${k}" inputmode="decimal" autocomplete="off" placeholder="${last ? show(last.cm) : ''}"></label>`; };
    open(`<form class="stack"><h2>Your measurements</h2><p>In ${wu() === 'lb' ? 'inches' : 'cm'}. Fill in the ones you want. Your last sizes are in grey.</p><div class="grid2">${Object.entries(C.PARTS).map(box).join('')}</div><label>Date<input name="date" type="date" max="${today()}" value="${today()}"></label>${buttons('Save')}</form>`, (f) => {
      const filled = Object.keys(C.PARTS).filter((k) => f[k].trim()), t = dateMs(f.date), add = [];
      if (!filled.length) return toast('Fill in at least one.');
      for (const k of filled) { const cm = read(f[k], C.PARTS[k].toLowerCase()); if (!cm) return $(`#dlg [name=${k}]`).focus(); add.push({ id: newId(), t, part: k, cm }); }
      state.measures.push(...add); if (part === 'weight' || !filled.includes(part)) part = filled[0];
      commit(); close(); hooks.render(); toast(add.length === 1 ? 'Measurement added' : `${add.length} measurements added`);
    });
  },
  openMeasure({ id }) {
    const m = state.measures.find((x) => x.id === id), was = show(m.cm), day = keyOf(new Date(m.t)), name = C.PARTS[m.part];
    open(`<form class="stack"><h2>Edit ${name.toLowerCase()}</h2><div class="grid2"><label>${name} (${unit()})<input name="size" inputmode="decimal" autocomplete="off" value="${was}"></label><label>Date<input name="date" type="date" max="${today()}" value="${day}"></label></div><div>${bin('delMeasure', id)}</div>${buttons('Save')}</form>`, (f) => {
      const cm = read(f.size, name.toLowerCase());
      if (!cm) return;
      if (f.size !== was) m.cm = cm;
      if (f.date && f.date !== day) m.t = dateMs(f.date);
      commit(); close(); hooks.render(); toast('Saved');
    });
  },
  delMeasure({ id }) { remove('measures', id, 'Delete this measurement?', 'This can’t be undone.'); },
};

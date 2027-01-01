// Warm-up sets, and which plates go on the bar, for the exercises in a running workout.
import * as C from './calc.js';
import { cleanKit, KIT, kitFor, load, onBar, warms, warmUps } from './plates.js';
import { $, close, commit, dlg, esc, hooks, icon, open, state, toast, wu } from './core.js';

const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l5 5L19 7"/></svg>';
/** Exercises whose warm-up is open. */
const warming = new WeakSet();
/** A weight as the number on screen, so the plates add up to what you see. */
const seen = (w) => C.parseNum(C.fmtWeight(w, wu()));
const num = (n) => String(Number(n.toFixed(2)));
const kitOf = (anim) => kitFor(state.prefs.kit, wu(), anim);
/** "2 × 25 + 10" */
const sum = (side) => [...new Set(side)].map((p) => { const n = side.filter((x) => x === p).length; return n > 1 ? `${n} × ${num(p)}` : num(p); }).join(' + ');
const sideText = (l) => (l.side.length ? `${sum(l.side)} each side` : 'Just the bar');

/** Lighter sets to do before the first one. `w` is the weight in kg you're about to lift, if it's known. */
export function warmCard(i, n, w) {
  if (!warms(i.anim) || i.mode !== 'weight' || !w || i.sets.some((s) => s.done)) return '';
  const sets = warmUps(seen(w), wu(), onBar(i.anim) ? kitOf(i.anim) : null);
  if (!sets.length) return '';
  if (!warming.has(i)) return `<button class="link" id="wu${n}" data-act="warm" data-n="${n}" aria-expanded="false">${icon('flame')}Warm up first</button>`;
  return `<section class="warm" aria-label="Warm-up"><div class="row ends"><h3>Warm-up</h3><button class="link" id="wu${n}" data-act="warm" data-n="${n}" aria-expanded="true">Hide</button></div>
    <ul class="plain">${sets.map((s, k) => `<li><button id="wt${n}-${k}" data-act="warmTick" data-n="${n}" data-k="${k}" aria-pressed="${!!i.warm?.[k]}"><span class="grow"><b>${num(s.w)} ${wu()} × ${s.r}</b>${s.load ? `<span class="soft small">${sideText(s.load)}</span>` : ''}</span><span class="tick">${TICK}</span></button></li>`).join('')}</ul><p class="soft small">Rest a minute or so between them. They aren’t counted in your log.</p></section>`;
}
/** The button that says what to load, and opens the picture. */
export const platesText = (i, w) => { const l = w && load(seen(w), kitOf(i.anim)); return `${icon('plate')}${l?.exact ? (l.side.length ? `${sum(l.side)} a side` : 'Just the bar') : 'Plates'}`; };
export const platesBtn = (i, n, w) => (i.mode === 'weight' && onBar(i.anim) ? `<button class="link" id="pl${n}" data-act="plates" data-n="${n}" aria-label="Plates for ${esc(i.name)}">${platesText(i, w)}</button>` : '');

// Side-on, like the end of a loaded bar. Tall ones are heavy; the colours are the ones used on competition plates.
const TALL = [108, 102, 88, 74, 60, 48, 38], WIDE = [25, 23, 21, 19, 17, 15, 14];
function picture(side) {
  const sizes = KIT[wu()].plates, end = 58 + side.reduce((n, p) => n + WIDE[sizes.indexOf(p)] + 2, 12) + 26, w = Math.max(230, end + 8);
  let x = 70;
  return `<svg class="loaded" viewBox="0 0 ${w} 120" role="img" aria-label="${side.length ? `On each side, from the inside out: ${side.map(num).join(', ')}` : 'An empty bar'}"><rect class="steel" y="56" width="62" height="8"/><rect class="steel" x="58" y="53" width="${end - 58}" height="14" rx="2"/><rect class="steel" x="58" y="44" width="9" height="32" rx="2"/>${side.map((p) => {
    const k = sizes.indexOf(p), at = x, t = `<g class="${k < 4 ? `c${k}` : 'light'}"><rect x="${at}" y="${60 - TALL[k] / 2}" width="${WIDE[k]}" height="${TALL[k]}" rx="4"/><text transform="translate(${at + WIDE[k] / 2} 60) rotate(-90)" text-anchor="middle" dominant-baseline="central">${num(p)}</text></g>`;
    x += WIDE[k] + 2;
    return t;
  }).join('')}</svg>`;
}
function answer(total, kit) {
  if (total === null || total <= 0) return '<p class="soft">Type a weight to see the plates.</p>';
  if (total > 1000) return '<p class="soft">That’s more than a bar can hold.</p>';
  const l = load(total, kit), u = wu();
  if (!l) return `<p>That’s less than the bar, which is ${num(kit.bar)} ${u}. Use a lighter bar or dumbbells.</p>`;
  return `${l.exact ? '' : `<p class="note">These plates can’t make ${num(total)} ${u}. The closest is <b>${num(l.total)} ${u}</b>.</p>`}${picture(l.side)}<p>${l.side.length ? `<b>${sum(l.side)}</b> on each side, biggest first.` : '<b>Just the bar.</b>'}</p>`;
}
/** The plates for any weight, with your own bar and plates. */
function plateBox(i, w) {
  const u = wu(), all = KIT[u];
  let kit = kitOf(i.anim);
  open(`<form class="stack"><div class="head" style="margin:0"><h2>Load the bar</h2><button type="button" class="link" data-act="close">Done</button></div><label>Total weight with the bar, ${u}<input id="ptotal" inputmode="decimal" autocomplete="off" value="${w ? C.fmtWeight(w, u) : ''}"></label><div class="stack" id="plates" aria-live="polite"></div>
    <label>${i.anim === 'trapbar' ? 'Trap bar' : 'Bar'}<select id="pbar">${all.bars.map((b) => `<option value="${b}" ${b === kit.bar ? 'selected' : ''}>${b} ${u}</option>`).join('')}</select></label>
    <fieldset><legend>Plates at your gym, ${u}</legend><div class="sizes">${all.plates.map((p) => `<label><input type="checkbox" name="size" value="${p}" ${kit.plates.includes(p) ? 'checked' : ''}><span>${p}</span></label>`).join('')}</div></fieldset></form>`, () => close());
  const show = () => { $('#plates').innerHTML = answer(C.parseNum($('#ptotal').value), kit); };
  const keep = (more) => { const kits = { ...state.prefs.kit, [u]: { ...state.prefs.kit?.[u], ...more } }; state.prefs.kit = cleanKit(kits); commit(); kit = kitOf(i.anim); show(); };
  $('#ptotal').oninput = show;
  $('#pbar').onchange = (e) => keep({ [kit.name]: +e.target.value });
  for (const box of dlg.querySelectorAll('[name=size]')) box.onchange = () => {
    const on = [...dlg.querySelectorAll('[name=size]:checked')].map((x) => +x.value);
    if (!on.length) { box.checked = true; return toast('Keep at least one size.'); }
    keep({ plates: on });
  };
  dlg.addEventListener('close', () => hooks.render(), { once: true }); // the cards use the new plates
  show();
}

/** `next(n)` is the weight in kg for the next set of exercise n. */
export const barActs = (next) => ({
  warm({ n }) { const i = state.active.items[n]; if (warming.has(i)) warming.delete(i); else warming.add(i); hooks.render(); },
  warmTick({ n, k }) { const i = state.active.items[n]; i.warm = Array.from({ length: Math.max(i.warm?.length || 0, +k + 1) }, (_, j) => (j === +k ? !i.warm?.[j] : !!i.warm?.[j])); commit(); hooks.render(); },
  plates({ n }) { plateBox(state.active.items[n], next(n)); },
});

// The lock: a black screen over a workout or run that ignores every tap until you slide the padlock across.
import * as C from './calc.js';
import { $, go, icon, state } from './core.js';
import { runFace } from './gps.js';

const box = $('#lock');
let on = false;
export const lockBtn = (cls = 'round') => `<button id="lockit" class="${cls}" data-act="lock" aria-label="Lock the screen">${icon('lock')}</button>`;

/** What to show: the break or set that's counting down, or the total time. */
function face(a) {
  const now = Date.now(), total = C.clock(C.elapsed(a, now)), next = a.items.find((i) => i.sets.some((s) => !s.done));
  if (a.cd) return { label: a.cd.kind === 'work' ? a.items[a.cd.ei].name : 'Break', time: C.clock(C.remaining(a, now), true), note: `${a.pausedAt ? 'Paused at' : 'Total'} ${total}` };
  return { label: a.pausedAt ? 'Paused' : a.name, time: total, note: a.type === 'run' ? runFace(a) : next ? `Next: ${next.name}` : 'All sets done' };
}
/** Keeps the locked screen up to date, and takes it away if the workout was finished in another window. */
export function paintLock() {
  if (!on) return;
  if (!state.active) return unlock();
  const f = face(state.active);
  for (const k of ['label', 'time', 'note']) { const el = $(`[data-l=${k}]`, box); if (el.textContent !== f[k]) el.textContent = f[k]; }
}
function unlock() {
  on = false;
  box.close(); box.innerHTML = '';
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  const a = state.active, home = a && (a.type === 'run' ? '#/run' : '#/active');
  if (a && location.hash !== home) go(home, true); // the phone's Back button may have moved the app underneath
}
function lock() {
  if (!state.active || on) return;
  on = true;
  box.innerHTML = `<div class="lockface"><p data-l="label"></p><div class="total" role="timer" data-l="time"></div><p class="soft" data-l="note"></p></div>
    <div class="slide"><span aria-hidden="true">Slide to unlock</span><button id="knob" aria-label="Unlock. Slide the padlock across, or press Enter.">${icon('lock')}</button></div>`;
  box.showModal();
  paintLock();
  // Hides the phone's own buttons too, where it's allowed. Opening again afterwards keeps the lock above the full-screen page.
  document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => { if (!on) return document.exitFullscreen(); box.close(); box.showModal(); }).catch(() => {});
}

// Unlocking takes one drag that starts on the padlock, stays near the track and is let go at the far end. Anything else springs back.
const STRAY = 90;
let drag = null;
const room = () => $('.slide', box).clientWidth - $('#knob').offsetWidth - 12;
function move(x) { const s = $('.slide', box); s.style.setProperty('--x', `${x}px`); s.style.setProperty('--gone', String(Math.min(1, (2 * x) / room()))); s.classList.toggle('held', !!drag); }
const letGo = () => { drag = null; if (on) { $('.slide', box).classList.remove('ready'); move(0); } };
box.addEventListener('pointerdown', (e) => {
  if (drag) return;
  if (e.target.closest('#knob')) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; e.target.closest('#knob').setPointerCapture(e.pointerId); move(0); return; }
  const s = $('.slide', box);
  s.classList.remove('hint'); void s.offsetWidth; s.classList.add('hint');
});
box.addEventListener('pointermove', (e) => {
  if (e.pointerId !== drag?.id) return;
  if (Math.abs(e.clientY - drag.y) > STRAY) return letGo();
  const x = Math.max(0, Math.min(room(), e.clientX - drag.x)), ready = x >= room();
  move(x);
  if (ready && !drag.ready) navigator.vibrate?.(30);
  drag.ready = ready;
  $('.slide', box).classList.toggle('ready', ready);
});
for (const k of ['pointerup', 'pointercancel']) box.addEventListener(k, (e) => { if (e.pointerId !== drag?.id) return; if (drag.ready && k === 'pointerup') { drag = null; unlock(); } else letGo(); });
// A key press or a screen reader has no finger to slide with: its click carries no tap count.
box.addEventListener('click', (e) => { if (e.detail === 0 && e.target.closest('#knob')) unlock(); });
box.addEventListener('contextmenu', (e) => e.preventDefault());
// Back and Esc ask the box to close. A browser only lets a page refuse once in a row, so if it closes anyway, put it back.
box.addEventListener('cancel', (e) => e.preventDefault());
box.addEventListener('close', () => { if (on && !box.open) { box.showModal(); letGo(); } });

export const lockActs = { lock };

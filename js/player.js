// Plays the useful part of a how-to video inside the app. It talks to YouTube's player by message, so none of YouTube's code runs in the app itself.
import { clock } from './calc.js';
import { demo } from './data.js';
import { buttons, commit, dlg, esc, findEx, icon, open, state, toast } from './core.js';
import { clipFrom, seconds, withPart } from './video.js';

const SITE = 'https://www.youtube-nocookie.com', REPEAT = 90;
/** What's playing: { id, from, to, tall, url, name, ex, at, part, edit, whole, loud, t, length, heard }. */
let now = null;
const time = (s) => clock(Math.round(s) * 1000);
const frame = () => dlg.querySelector('#clip');
const tell = (o) => frame()?.contentWindow?.postMessage(JSON.stringify(o), SITE);
const order = (func, ...args) => tell({ event: 'command', func, args });

/** A link to a video. One that can play here opens in the app; anything else opens where it lives. */
export const videoLink = (url, text, { name = '', ex = '', at = '', cls = 'link clip', body = `${icon('video')}${text}`, label = '' } = {}) => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer"${clipFrom(url) ? ` data-act="watch" data-name="${esc(name)}" data-ex="${esc(ex)}" data-at="${esc(at)}"` : ''}${label ? ` aria-label="${esc(label)}"` : ''}>${body}</a>`;

/** Draws the player. A new one each time, so the phone's back button never steps through old ones. */
function load() {
  const { id, tall, loud, edit, whole } = now, from = whole ? 0 : now.from, to = whole || edit ? null : now.to;
  Object.assign(now, { t: from, heard: false });
  const q = new URLSearchParams({ start: from, ...(to !== null && { end: to }), autoplay: 1, mute: loud ? 0 : 1, playsinline: 1, rel: 0, enablejsapi: 1, origin: location.origin });
  dlg.querySelector('.screen').className = `screen${tall ? ' tall' : ''}`;
  dlg.querySelector('.screen').innerHTML = `<iframe id="clip" title="${esc(now.name)} video" src="${SITE}/embed/${id}?${q}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  const mine = frame();
  let tries = 0;
  // Ask the player to report back, until it does.
  mine.onload = () => { const again = setInterval(() => { if (frame() !== mine || now?.heard || ++tries > 40) return clearInterval(again); tell({ event: 'listening', id: 1, channel: 'widget' }); }, 250); };
}
const repeats = () => { const end = now.to ?? now.length; return !now.whole && !now.edit && !!end && end - now.from <= REPEAT; };
function says() {
  const box = dlg.querySelector('#clipsays');
  if (!box || !now) return;
  const part = now.whole || !now.part ? '' : now.to === null ? `Starts at ${time(now.from)}. ` : `Plays ${time(now.from)} to ${time(now.to)}${repeats() ? ', on repeat' : ''}. `;
  box.textContent = part + (now.loud ? '' : 'The sound is off so your music keeps playing.');
  dlg.querySelector('#clipsound').textContent = now.loud ? 'Sound off' : 'Sound on';
  const w = dlg.querySelector('#clipwhole');
  w.hidden = !now.part; w.textContent = now.whole ? 'Just the useful part' : 'Whole video';
}
addEventListener('message', (e) => {
  if (!now || e.origin !== SITE || e.source !== frame()?.contentWindow) return;
  let d;
  try { d = JSON.parse(e.data); } catch { return; }
  const i = d?.info;
  now.heard = true;
  if (!i || typeof i !== 'object') return;
  if (Number.isFinite(i.currentTime)) now.t = i.currentTime;
  if (i.duration > 0 && i.duration !== now.length) { now.length = i.duration; says(); }
  if (i.playerState === 0 && repeats()) { order('seekTo', now.from, true); order('playVideo'); }
});
// Closing the box, with the back button too, stops the video.
dlg.addEventListener('close', () => { if (!dlg.open && now) { frame()?.remove(); now = null; } });

const head = (title) => `<div class="head" style="margin:0"><h2>${esc(title)}</h2><button type="button" class="link" data-act="close">Done</button></div><div class="screen"></div>`;
function start(url, { name, ex, at }, edit = false) {
  const c = clipFrom(url, ex);
  if (navigator.onLine === false) return toast('Videos need the internet. You’re offline right now.');
  now = { ...c, url, ex, at, edit, name: findEx(ex)?.name || name || 'Workout', part: c.from > 0 || c.to !== null, whole: false, loud: state.prefs.sound === true };
  if (edit) editor(); else {
    open(`<section class="stack">${head(now.name)}<p class="soft small" id="clipsays" aria-live="polite"></p><div class="row"><button type="button" class="link" id="clipsound" data-act="clipSound"></button><button type="button" class="link" id="clipwhole" data-act="clipWhole"></button>${at ? `<button type="button" class="link" data-act="clipPart" data-at="${esc(at)}" data-ex="${esc(ex)}" data-name="${esc(name)}">Choose the part</button>` : ''}<a class="link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open in YouTube</a></div></section>`);
    says();
  }
  load();
}
/** Picks where the video starts and ends: play it and tap, or type the times. */
function editor() {
  const { url, from, to, name, ex, at } = now;
  open(`<form class="stack">${head('Choose the part')}<p class="soft small">Play the video and tap when the useful part starts and ends, or type the times.</p>
    <div class="grid2"><label>Start<input name="from" autocomplete="off" value="${time(from)}"></label><label>End<input name="to" autocomplete="off" value="${to === null ? '' : time(to)}" placeholder="The end"></label></div>
    <div class="grid2"><button type="button" class="btn alt" data-act="clipMark" data-k="from">Starts here</button><button type="button" class="btn alt" data-act="clipMark" data-k="to">Ends here</button></div><button class="btn">Save</button></form>`, (f) => {
    const a = f.from.trim() ? seconds(f.from) : 0, b = f.to.trim() ? seconds(f.to) : null;
    if (a === null || (b === null && f.to.trim())) return toast('Write times as minutes and seconds, like 1:05.');
    if (b !== null && b <= a) return toast('The end needs to come after the start.');
    if (now.length && a >= now.length) return toast(`This video is only ${time(now.length)} long.`);
    const link = withPart(url, a, b);
    keep(at, ex, link); toast('Saved. This is the part that plays.');
    start(link, { name, ex, at });
  });
}

let keep = () => {};
/** `link(at, ex)` gives the saved link for a place a video is attached to, and `save(at, ex, url)` changes it. */
export const playerActs = ({ link, save }) => {
  keep = save;
  return {
    watch(d, el) { start(el.href, d); },
    clipPart({ at, ex, name }) {
      const typed = link(at, ex).trim(), url = typed || (ex && demo(ex)?.url) || '';
      if (!url) return toast('Add a YouTube link first.');
      if (!clipFrom(url)) return toast('This works with YouTube links. Other links open on their own site.');
      start(url, { name, ex, at }, true);
    },
    clipSound() { now.loud = !now.loud; order(now.loud ? 'unMute' : 'mute'); if (now.loud) state.prefs.sound = true; else delete state.prefs.sound; commit(); says(); },
    clipWhole() { now.whole = !now.whole; says(); load(); },
    clipMark({ k }) { if (!now.heard) return toast('Play the video first.'); dlg.querySelector(`[name=${k}]`).value = time(now.t); },
  };
};

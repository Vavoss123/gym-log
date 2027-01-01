// Supplements: what you take, when, where you get it, and ticking each one off. doses.js does the working out.
import { amountText, aheadOf, countOn, dropSupp, dueNow, saveSupp, tickDose, ticksOn } from './doses.js';
import { addDays, DAYS, dowOf, fromKey, googleUrl, isTime, keyOf, toIcs } from './schedule.js';
import { newId, safeUrl } from './store.js';
import { $, allowed, android, buttons, canNotify, close, commit, confirmBox, dlg, esc, giveCalendar, hooks, icon, ios, keyText, open, state, timeText, toast, today } from './core.js';
import { parseNum } from './calc.js';

const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L19 7"/></svg>';
const MOST = 12, per = (n) => (n === 1 ? 'once a day' : n === 2 ? 'twice a day' : `${n} times a day`);
const host = (url) => new URL(url).hostname.replace(/^www\./, '');
const byTime = () => [...state.supps].sort((a, b) => a.times[0].localeCompare(b.times[0]));
let just = '';

// ---------- On screen ----------
/** One button for each time you take it. Tap to say you've had it, tap again if you haven't. */
function ticks(x, k) {
  const done = ticksOn(state, k, x), now = Date.now();
  return `<div class="doses">${x.times.map((t) => { const on = done.includes(t), id = `dose-${x.id}-${t.replace(':', '')}`; return `<button id="${id}" class="dose ${!on && fromKey(k, t).getTime() <= now ? 'due' : ''} ${just === id ? 'pop' : ''}" data-act="dose" data-id="${x.id}" data-t="${t}" data-k="${k}" aria-pressed="${on}" aria-label="${esc(x.name)} at ${timeText(t)}, taken">${TICK}<span>${timeText(t)}</span></button>`; }).join('')}</div>`;
}
const counter = (x, k) => { const { done, of } = countOn(state, k, x); return `<b class="tally ${done === of ? 'full' : ''}"><span aria-hidden="true">${done}/${of}</span><span class="sr">${done} of ${of} taken today</span></b>`; };
/** Today's supplements, on the Today screen. */
export function suppCard() {
  const k = today();
  if (!state.supps.length) return '';
  return `<section class="panel stack" id="suppcard"><div class="row ends"><h2>Supplements</h2><a class="link" href="#/supplements">See all</a></div>${byTime().map((x) => `<div class="supp"><div class="row ends"><div class="grow"><h3>${esc(x.name)}</h3><p class="soft small">${esc(amountText(x))}${x.times.length > 1 ? ' each time' : ''}</p></div>${counter(x, k)}</div>${ticks(x, k)}</div>`).join('')}</section>`;
}
/** The last seven days as dots: full, part or none. */
function week(x) {
  const t = today(), days = Array.from({ length: 7 }, (_, n) => addDays(t, n - 6)).map((k) => ({ k, ...countOn(state, k, x) })), all = days.filter((d) => d.done === d.of).length;
  return `<div class="suppweek" role="img" aria-label="Last 7 days: all taken on ${all}">${days.map((d) => `<span><i class="${d.done === d.of ? 'all' : d.done ? 'some' : ''}"></i>${DAYS[dowOf(d.k)][0]}</span>`).join('')}</div>`;
}
const alertNote = () => (!state.supps.some((x) => !x.quiet) || allowed() ? '' : !canNotify() ? `<p class="note">${ios ? 'To get reminders on iPhone, add this app to your Home Screen first.' : 'This browser can’t show reminders.'}</p>`
  : Notification.permission === 'denied' ? '<p class="note">Notifications are blocked for this app, so reminders can’t show. Allow them in your phone’s settings, then come back.</p>'
    : '<div class="note stack"><p>Notifications are off, so you won’t be reminded yet.</p><div><button class="btn" id="bells" data-act="notifyOn">Turn on notifications</button></div></div>');
/** The iPhone app plans reminders on the phone itself, so they always come. A web app can't, so offer the calendar. */
const calendarOffer = () => (phone || !state.supps.some((x) => !x.quiet) ? '' : '<section class="panel stack"><h2>Reminders that always come</h2><p>Phones can hold back reminders from web apps while they’re closed. For ones you can rely on, put the times in your calendar.</p><button class="btn alt" data-act="doseCal">Add times to your calendar</button></section>');
export const suppViews = {
  supplements() {
    const k = today();
    return `<div class="head"><h1>Supplements</h1></div><div class="stack">${alertNote()}
      ${byTime().map((x) => `<article class="panel stack"><div class="row ends"><div class="grow"><h2>${esc(x.name)}</h2><p>${esc(amountText(x))}, ${per(x.times.length)}</p>${x.times.length > 1 ? `<p class="soft small">${esc(amountText(x, x.times.length))} a day in total</p>` : ''}</div>${counter(x, k)}</div>
        ${ticks(x, k)}${week(x)}
        <div class="row chips">${x.url ? `<a class="link" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${icon('link')}Get more at ${esc(host(x.url))}</a>` : ''}<button class="link" id="edit-${x.id}" data-act="editSupp" data-id="${x.id}" aria-label="Edit ${esc(x.name)}">${icon('edit')}Edit</button></div>${x.quiet ? '<p class="soft small">Reminders are off for this one.</p>' : ''}</article>`).join('')
      || `<section class="panel stack"><h2>Nothing added yet</h2><p>Add what you take and when. You’ll get a reminder each time, and you can tick it off here or on Today.</p><button class="btn" id="addsupp" data-act="addSupp">${icon('plus')}Add a supplement</button></section>`}
      ${state.supps.length ? `<button class="btn wide" id="addsupp" data-act="addSupp">${icon('plus')}Add another</button>` : ''}${calendarOffer()}</div>`;
  },
};

// ---------- Adding and changing ----------
const timeRow = (t) => `<div class="row timerow"><input class="grow" type="time" name="time" value="${t}" aria-label="Time" required><button type="button" class="round" data-act="dropTime" aria-label="Remove this time">${icon('trash')}</button></div>`;
const times = () => [...dlg.querySelectorAll('[name=time]')];
/** "That's 3 capsules a day", kept up to date while you type. */
function total() {
  const out = $('#perday'), amount = out && parseNum($('#dlg [name=amount]').value), n = times().length;
  if (!out) return;
  out.textContent = amount > 0 ? `That’s ${amountText({ amount, unit: $('#dlg [name=unit]').value.trim() }, n)} a day.` : '';
  for (const b of dlg.querySelectorAll('[data-act=dropTime]')) b.hidden = n < 2;
  $('#moretime').hidden = n >= MOST;
}
dlg.addEventListener('input', total);
function form(x) {
  const was = x || { name: '', amount: 1, unit: '', times: ['08:00'], url: '' };
  open(`<form class="stack"><h2>${x ? 'Edit supplement' : 'Add a supplement'}</h2>
    <label>What do you take?<input name="name" maxlength="60" autocomplete="off" placeholder="Creatine, vitamin D…" value="${esc(was.name)}" required></label>
    <div class="grid2"><label>How many each time<input name="amount" inputmode="decimal" autocomplete="off" value="${esc(amountText({ amount: was.amount }))}" required></label><label>Of what (optional)<input name="unit" maxlength="20" autocomplete="off" autocapitalize="none" placeholder="capsules, scoops, g" value="${esc(was.unit)}"></label></div>
    <div class="field">When you take it<div class="stack tight" id="times">${was.times.map(timeRow).join('')}</div></div>
    <div><button type="button" class="link" id="moretime" data-act="moreTime">${icon('plus')}Add another time</button></div><p class="soft" id="perday" aria-live="polite"></p>
    <label>Where you get it (optional)<input name="url" inputmode="url" autocomplete="off" autocapitalize="none" maxlength="500" placeholder="Paste a link" value="${esc(was.url)}"></label>
    <button type="button" class="switch" role="switch" id="bell" data-act="suppBell" aria-checked="${!was.quiet}"><span>Remind me each time</span><i></i></button>
    ${x ? `<div><button type="button" class="link danger" data-act="delSupp" data-id="${x.id}">${icon('trash')}Delete</button></div>` : ''}${buttons('Save')}</form>`, (f) => {
    const name = f.name.trim(), amount = parseNum(f.amount), at = times().map((i) => i.value), url = safeUrl(f.url);
    if (!name) return toast('Type what you take.');
    if (!(amount >= 0.01 && amount <= 10000)) return toast('Check how many you take each time.');
    if (!at.every(isTime)) return toast('Choose a time.');
    if (new Set(at).size < at.length) return toast('Two of the times are the same.');
    if (f.url.trim() && !url) return toast('That isn’t a web link.');
    saveSupp(state, { id: x?.id || newId(), name, amount: Math.round(amount * 100) / 100, unit: f.unit.trim(), times: at.sort(), url, ...($('#bell').getAttribute('aria-checked') === 'false' && { quiet: true }) }, today());
    commit(); close(); hooks.render(); toast(x ? 'Saved' : `${name} added`);
  });
  total();
}

// ---------- Reminders ----------
const phone = window.ReactNativeWebView;
let sent = '[]', told = '';
/** In the iPhone app, the phone keeps the coming reminders itself, so they arrive with the app closed. */
export function planDoses() {
  if (!phone) return;
  const list = allowed() ? aheadOf(state, Date.now()) : [], text = JSON.stringify(list);
  if (text === sent) return;
  sent = text; phone.postMessage(JSON.stringify({ type: 'ahead', group: 'dose', list }));
}
/** Everywhere else, a reminder comes while the app is open or in the background. */
export function remindDoses(tell) {
  planDoses();
  const d = phone ? null : dueNow(state, Date.now());
  if (!d) return;
  try { if (d.id === (sessionStorage.dosed ?? told)) return; sessionStorage.dosed = d.id; } catch { if (d.id === told) return; }
  told = d.id;
  navigator.vibrate?.([200, 100, 200]);
  tell(d.title, d.text, 'dose', '#/supplements');
}
/** Every time you take something, as an event that repeats daily for a year. */
function daily() {
  const t = today(), at = new Map();
  for (const x of state.supps) if (!x.quiet) for (const time of x.times) at.set(time, [...(at.get(time) || []), x]);
  return [...at].sort(([a], [b]) => a.localeCompare(b)).map(([time, l]) => ({ uid: `dose-${time.replace(':', '')}`, title: `Take ${l.map((x) => `${x.name} (${amountText(x)})`).join(', ')}`, first: fromKey(t, time) > new Date() ? t : addDays(t, 1), time, mins: 10, dows: [0, 1, 2, 3, 4, 5, 6], until: addDays(t, 365), skips: [] }));
}

export const suppActs = {
  addSupp() { if (state.supps.length >= 50) return toast('50 supplements is the most.'); form(); },
  editSupp({ id }) { form(state.supps.find((x) => x.id === id)); },
  delSupp({ id }) { const x = state.supps.find((s) => s.id === id); confirmBox(`Delete ${x.name}?`, 'Its reminders stop, and the record of when you took it goes too.', 'Delete', () => { dropSupp(state, id); commit(); hooks.render(); toast('Deleted'); }); },
  dose({ id, t, k }) { const on = tickDose(state, k, id, t); just = on ? `dose-${id}-${t.replace(':', '')}` : ''; commit(); hooks.render(); just = ''; if (on) navigator.vibrate?.(30); },
  moreTime() {
    const last = times().at(-1).value, h = isTime(last) ? Math.min(23, +last.slice(0, 2) + 4) : 12, next = `${String(h).padStart(2, '0')}:${isTime(last) ? last.slice(3) : '00'}`;
    $('#times').insertAdjacentHTML('beforeend', timeRow(next)); total(); times().at(-1).focus();
  },
  dropTime(_, b) { if (times().length > 1) b.closest('.timerow').remove(); total(); },
  suppBell(_, b) { b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); },
  doseCal() {
    const l = daily(), tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const google = ios ? '' : `<section class="stack"><h3>Google Calendar</h3><p class="soft small">${l.length > 1 ? 'Tap each one, then' : 'Tap it, then'} press Save. Set the alert to “At time of event” if it isn’t already.</p>${l.map((e) => `<a class="btn alt wide" href="${esc(googleUrl(e, { tz, android }))}" ${android ? '' : 'target="_blank" rel="noopener"'}>Every day at ${timeText(e.time)}</a>`).join('')}</section>`;
    open(`<form class="stack"><h2>Add to your calendar</h2>${google}<section class="stack"><h3>${ios ? 'Apple Calendar and others' : 'Samsung, Outlook, Apple and others'}</h3><button type="button" class="btn alt wide" data-act="doseIcs">Get calendar file</button><p class="soft small">Open the file and choose your calendar app. Every time comes with its alert.</p></section><p class="soft small">This is a copy for the next year, up to ${keyText(l[0].until, { day: 'numeric', month: 'long', year: 'numeric' })}. If you change your times, delete the old ones from your calendar and add them again.</p><div class="row end"><button type="button" class="btn" data-act="close">Done</button></div></form>`);
  },
  doseIcs() { return giveCalendar(toIcs({ series: daily(), singles: [] }, { lead: 0, now: new Date(), url: location.href.split('#')[0] }), 'supplements.ics', 'Downloaded supplements.ics. Open it to add your times.'); },
};

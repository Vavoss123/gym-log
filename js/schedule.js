// Plans, gym days and calendar export. Dates are local 'YYYY-MM-DD' keys; weeks start on Monday.
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const BY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
const two = (n) => String(n).padStart(2, '0');

export const keyOf = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const fromKey = (k, time = '00:00') => { const [y, m, d] = k.split('-').map(Number), [h, n] = time.split(':').map(Number); return new Date(y, m - 1, d, h, n); };
export const isKey = (k) => typeof k === 'string' && /^\d{4}-\d\d-\d\d$/.test(k) && keyOf(fromKey(k)) === k;
export const isTime = (t) => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
export const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return keyOf(d); };
export const dowOf = (k) => (fromKey(k).getDay() + 6) % 7;
export const daysBetween = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
export const mondayOf = (k) => addDays(k, -dowOf(k));
/** Six weeks of keys covering the month that k is in. */
export function monthGrid(k) { const from = mondayOf(k.slice(0, 8) + '01'); return Array.from({ length: 42 }, (_, i) => addDays(from, i)); }

const planOf = (s, id) => s.plans.find((p) => p.id === id);
/** "Push, Pull or Legs" */
export const either = (names) => { const l = [...new Set(names)], last = l.pop(); return l.length ? `${l.join(', ')} or ${last}` : last; };

// Several plans can run side by side. Days they share become a choice.
/** The plans running now, in the order they were added: { planId, start, from?, plan }. */
export const running = (s) => s.running.map((r) => ({ ...r, plan: planOf(s, r.planId) }));
export const runOf = (s, id) => running(s).find((r) => r.planId === id) || null;
export const lastDay = (r) => addDays(r.start, r.plan.weeks * 7 - 1);
/** The first day a plan shows on. Later than `start` when you carry on partway through. */
export const firstDay = (r) => r.from || r.start;
/** 1-based week of a running plan, or null outside it. */
export function weekOf(r, k) {
  const n = daysBetween(r.start, k);
  return n >= 0 && n < r.plan.weeks * 7 && k >= firstDay(r) ? Math.floor(n / 7) + 1 : null;
}
/** Puts a running plan away with the week it had reached, and takes its days off the calendar. Other plans carry on. */
export function leavePlan(s, id, today) {
  const r = runOf(s, id);
  if (!r) return;
  const first = firstDay(r), at = weekOf(r, today > first ? today : first);
  if (at > 1) r.plan.at = at; else delete r.plan.at;
  s.running = s.running.filter((x) => x.planId !== id);
  const moved = s.extras.filter((e) => e.plan === id);
  s.extras = s.extras.filter((e) => e.plan !== id);
  s.skips = s.skips.filter((k) => optionsOn(s, k).length && !moved.some((e) => e.of === k));
  for (const k in s.picks) if (s.picks[k] === id) delete s.picks[k];
}
/** Starts a plan from the given day and week, next to any others, or instead of one of them. */
export function usePlan(s, id, from, week, today, instead) {
  for (const x of new Set([id, instead])) if (x) leavePlan(s, x, today);
  delete planOf(s, id).at;
  s.running.push(week > 1 ? { planId: id, start: addDays(from, -7 * (week - 1)), from } : { planId: id, start: from });
}
/** Undoes a skip or a move: the session comes back to its day, and the one it was moved to goes unless it's been done. */
export function putBack(s, k, today) {
  s.skips = s.skips.filter((x) => x !== k);
  s.extras = s.extras.filter((e) => e.of !== k || dayView(s, e.date, today).items.some((x) => x.id === e.id && x.status === 'done'));
}
/** Saves a new or changed plan. New training days in a running plan count from today, so past weeks aren't marked as missed. */
export function savePlan(s, p, today) {
  const at = s.plans.findIndex((x) => x.id === p.id), old = s.plans[at], r = s.running.find((x) => x.planId === p.id), days = (x) => JSON.stringify(x.days.map((d) => [d.dow, d.wid]));
  if (old?.at <= p.weeks) p.at = old.at;
  if (r && days(old) !== days(p) && weekOf({ ...r, plan: p }, today) && firstDay(r) < today) r.from = today;
  if (at < 0) s.plans.unshift(p); else s.plans[at] = p;
}
/** What the running plans offer on a day, even if it was skipped. The same workout in two plans is one option. */
export function optionsOn(s, k) {
  const out = [];
  for (const r of running(s)) {
    const d = weekOf(r, k) && r.plan.days.find((x) => x.dow === dowOf(k));
    if (d && !out.some((o) => o.wid === d.wid)) out.push({ plan: r.planId, date: k, time: d.time, wid: d.wid });
  }
  return out;
}
/** What counts on a day: gym times you added, plus one slot for the plans. `open` means the slot still needs a choice. */
export function plannedOn(s, k) {
  const out = s.extras.filter((e) => e.date === k).map((e) => ({ src: 'extra', id: e.id, date: k, time: e.time, wid: e.wid }));
  const options = s.skips.includes(k) ? [] : optionsOn(s, k);
  if (options.length) {
    const mine = options.find((o) => o.plan === s.picks[k]) || (options.length === 1 ? options[0] : null);
    out.push({ src: 'plan', id: k, ...(mine || { ...options[0], time: options.map((o) => o.time).sort()[0], open: true }), options });
  }
  return out.sort((a, b) => a.time.localeCompare(b.time));
}
const logsOn = (s, k) => [...s.sessions.filter((x) => keyOf(new Date(x.t)) === k).map((x) => ({ kind: 'session', wid: x.wid, name: x.name, x })), ...s.runs.filter((x) => keyOf(new Date(x.t)) === k).map((x) => ({ kind: 'run', wid: 'run', name: 'Run', x }))];
/** What was planned (with a status) and anything else that was logged that day. Doing any one option does the slot. */
export function dayView(s, k, today) {
  const logs = logsOn(s, k);
  const items = plannedOn(s, k).map((p) => {
    for (const o of p.options ? [...(p.open ? [] : [p]), ...p.options] : [p]) {
      const name = s.workouts.find((w) => w.id === o.wid)?.name, at = logs.findIndex((l) => l.wid === o.wid || (!l.wid && l.name === name));
      if (at < 0) continue;
      logs.splice(at, 1);
      const { open, ...rest } = p;
      return { ...rest, wid: o.wid, time: o.time, ...(o.plan && { plan: o.plan }), status: 'done' };
    }
    return { ...p, status: k < today ? 'missed' : k === today ? 'today' : 'upcoming' };
  });
  return { items, others: logs };
}
export function nextUp(s, today, after = false) {
  for (let i = after ? 1 : 0; i <= 60; i++) { const it = dayView(s, addDays(today, i), today).items.find((x) => x.status !== 'done'); if (it) return it; }
  return null;
}

// ---------- Calendar export ----------
/** Future sessions as weekly series and single events. about(wid) gives { name, mins }. Options at the same time share one event. */
export function calendarEvents(s, now, about) {
  const today = keyOf(now), all = running(s), weekly = [], ahead = (k, t) => fromKey(k, t) > now;
  // What's on offer only changes when a plan starts or ends, so work between those days.
  const edges = [...new Set(all.flatMap((r) => [firstDay(r), addDays(lastDay(r), 1)]))].sort();
  for (let n = 0; n < edges.length - 1; n++) {
    const from = edges[n], until = addDays(edges[n + 1], -1), live = all.filter((r) => firstDay(r) <= from && lastDay(r) >= until);
    for (let dow = 0; dow < 7; dow++) {
      const seen = new Set(), by = new Map();
      for (const r of live) for (const d of r.plan.days) if (d.dow === dow && !seen.has(d.wid)) { seen.add(d.wid); by.set(d.time, [...(by.get(d.time) || []), { r, wid: d.wid }]); }
      for (const [time, l] of by) {
        const wids = l.map((x) => x.wid), same = weekly.find((e) => e.dow === dow && e.time === time && String(e.wids) === String(wids) && addDays(e.until, 1) === from), { r } = l[0];
        if (same) same.until = until;
        else weekly.push({ uid: `${r.planId}-${dow}-${r.start}${from === firstDay(r) ? '' : `-${from}`}`, dow, time, wids, from, until });
      }
    }
  }
  const series = weekly.flatMap(({ uid, dow, time, wids, from, until }) => {
    const start = from > today ? from : today, skipped = s.skips.filter((k) => dowOf(k) === dow);
    let first = addDays(start, (dow - dowOf(start) + 7) % 7);
    while (first <= until && (!ahead(first, time) || skipped.includes(first))) first = addDays(first, 7);
    if (first > until) return [];
    const a = wids.map(about), name = either(a.map((x) => x.name));
    return [{ uid, title: `Gym: ${name}`, name, dows: [dow], time, mins: Math.max(...a.map((x) => x.mins)), first, until, skips: skipped.filter((k) => k > first && k <= until) }];
  });
  const singles = s.extras.filter((e) => ahead(e.date, e.time)).map((e) => { const a = about(e.wid); return { uid: e.id, title: `Gym: ${a.name}`, name: a.name, time: e.time, mins: a.mins, first: e.date }; });
  return { series, singles: singles.sort((a, b) => a.first.localeCompare(b.first)) };
}
/** Google adds one event per link, so days that share a start time and an end date travel together. */
export function googleGroups(series, planName) {
  const by = new Map();
  for (const e of series) by.set(e.time + e.until, [...(by.get(e.time + e.until) || []), e]);
  return [...by.values()].map((l) => {
    const names = new Set(l.map((e) => e.name)), sorted = [...l].sort((a, b) => a.dows[0] - b.dows[0]);
    return { ...l[0], title: names.size === 1 ? l[0].title : planName ? `Gym: ${planName}` : 'Gym', dows: sorted.map((e) => e.dows[0]), mins: Math.max(...l.map((e) => e.mins)), first: l.map((e) => e.first).sort()[0], details: sorted.map((e) => `${DAYS[e.dows[0]]}: ${e.name}`).join('\n') };
  });
}
const stamp = (d) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`;
const utc = (d) => d.toISOString().replace(/[-:]|\.\d+/g, '');
const range = (e) => { const a = fromKey(e.first, e.time); return [stamp(a), stamp(new Date(a.getTime() + e.mins * 60000))]; };

export function googleUrl(e, { tz, android = false }) {
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: range(e).join('/'), ctz: tz });
  if (e.details) q.set('details', e.details);
  if (e.dows) q.set('recur', `RRULE:FREQ=WEEKLY;BYDAY=${e.dows.map((d) => BY[d]).join(',')};UNTIL=${utc(fromKey(e.until, '23:59'))}`);
  const path = `calendar.google.com/calendar/render?${q}`;
  // On Android, go straight to the Calendar app and fall back to the website.
  return android ? `intent://${path}#Intent;scheme=https;package=com.google.android.calendar;S.browser_fallback_url=${encodeURIComponent('https://' + path)};end` : `https://${path}`;
}

const text = (s) => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
/** Lines may be at most 75 bytes; longer ones continue after a space. */
function fold(line) {
  const out = []; let cur = '', size = 0;
  for (const ch of line) { const b = new TextEncoder().encode(ch).length; if (size + b > 73) { out.push(cur); cur = ''; size = 0; } cur += ch; size += b; }
  return [...out, cur].join('\r\n ');
}
/** Calendar file with an alert on every session. Times are "floating", so they follow the phone's clock. */
export function toIcs({ series, singles }, { lead, now, url }) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gym log//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const e of [...series, ...singles]) {
    const [a, b] = range(e);
    L.push('BEGIN:VEVENT', `UID:${e.uid}@gym-log`, `DTSTAMP:${utc(now)}`, `SEQUENCE:${Math.floor(now / 60000)}`, `DTSTART:${a}`, `DTEND:${b}`, `SUMMARY:${text(e.title)}`, `DESCRIPTION:${text(url)}`);
    if (e.dows) {
      L.push(`RRULE:FREQ=WEEKLY;BYDAY=${e.dows.map((d) => BY[d]).join(',')};UNTIL=${stamp(fromKey(e.until, '23:59'))}`);
      if (e.skips.length) L.push(`EXDATE:${e.skips.map((k) => stamp(fromKey(k, e.time))).join(',')}`);
    }
    L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text(e.title)}`, `TRIGGER:-PT${lead}M`, 'END:VALARM', 'END:VEVENT');
  }
  return [...L, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
/** Changes whenever the planned times change, to spot a calendar that's out of date. */
export const scheduleSig = (s) => JSON.stringify([running(s).map((r) => [r.start, r.from, r.plan.weeks, r.plan.days]), s.skips, s.extras.map((e) => [e.date, e.time, e.wid])]);

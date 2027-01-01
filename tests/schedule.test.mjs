import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import * as P from '../js/schedule.js';
import { sanitizeState } from '../js/store.js';
import { LIB, PLANS, EXERCISES } from '../js/data.js';

const make = (o = {}) => sanitizeState({ plans: [{ id: 'p', name: 'PPL', weeks: 2, days: [{ dow: 0, time: '18:00', wid: 's-push' }, { dow: 2, time: '18:00', wid: 's-pull' }, { dow: 4, time: '07:15', wid: 's-legs' }] }], schedule: { planId: 'p', start: '2027-01-04' }, ...o });
const about = (wid) => ({ name: { 's-push': 'Push', 's-pull': 'Pull', 's-legs': 'Legs; heavy, slow' }[wid] || 'Run', mins: 60 });

test('dates: weekday, month edges and clock changes', () => {
  assert.equal(P.dowOf('2027-01-04'), 0); assert.equal(P.mondayOf('2027-01-03'), '2026-12-28');
  assert.equal(P.addDays('2026-12-31', 1), '2027-01-01'); assert.equal(P.daysBetween('2027-03-01', '2027-04-30'), 60);
  const g = P.monthGrid('2027-02-15'); assert.equal(g[0], '2027-02-01'); assert.equal(g.length, 42); assert.equal(new Set(g).size, 42);
  assert.equal(P.isKey('2027-02-30'), false);
});
test('a plan fills its days, for its weeks only', () => {
  const s = make();
  assert.deepEqual(P.plannedOn(s, '2027-01-06').map((x) => x.wid), ['s-pull']);
  assert.equal(P.plannedOn(s, '2027-01-05').length, 0);
  assert.equal(P.plannedOn(s, '2027-01-01').length, 0);
  assert.equal(P.plannedOn(s, '2027-01-15').length, 1);
  assert.equal(P.plannedOn(s, '2027-01-18').length, 0);
  assert.equal(P.weekOf(P.runOf(s, 'p'), '2027-01-12'), 2); assert.equal(P.weekOf(P.runOf(s, 'p'), '2027-01-18'), null);
});
test('starting midweek does not invent missed days', () => {
  const s = make({ schedule: { planId: 'p', start: '2027-01-07' } });
  assert.equal(P.plannedOn(s, '2027-01-06').length, 0); assert.equal(P.plannedOn(s, '2027-01-08').length, 1); assert.equal(P.plannedOn(s, '2027-01-20').length, 1);
});
test('moving a session: skipped day plus an extra', () => {
  const s = make({ skips: ['2027-01-06'], extras: [{ id: 'e', date: '2027-01-07', time: '12:00', wid: 's-pull' }] });
  assert.equal(P.plannedOn(s, '2027-01-06').length, 0); assert.equal(P.optionsOn(s, '2027-01-06')[0].wid, 's-pull'); assert.equal(P.plannedOn(s, '2027-01-07')[0].src, 'extra');
});
test('status: done, missed, today, upcoming, and each log counts once', () => {
  const at = (k) => P.fromKey(k, '19:00').getTime();
  const s = make({ sessions: [{ id: 'a', t: at('2027-01-04'), wid: 's-push', name: 'Renamed', ms: 1, items: [] }, { id: 'b', t: at('2027-01-06'), name: 'Pull', ms: 1, items: [] }], runs: [{ id: 'r', t: at('2027-01-06'), ms: 1000, m: 100 }], extras: [{ id: 'e', date: '2027-01-04', time: '20:00', wid: 's-push' }] });
  const st = (k, today) => P.dayView(s, k, today).items.map((x) => x.status);
  assert.deepEqual(st('2027-01-04', '2027-01-09'), ['done', 'missed']);
  assert.deepEqual(st('2027-01-06', '2027-01-09'), ['done']); assert.equal(P.dayView(s, '2027-01-06', '2027-01-09').others[0].kind, 'run');
  assert.deepEqual(st('2027-01-08', '2027-01-08'), ['today']); assert.deepEqual(st('2027-01-11', '2027-01-08'), ['upcoming']);
  assert.equal(P.nextUp(s, '2027-01-08').wid, 's-legs'); assert.equal(P.nextUp(s, '2027-01-08', true).date, '2027-01-11');
  assert.equal(P.nextUp(s, '2027-02-20'), null);
});
test('calendar export starts at the next session still to come', () => {
  const now = P.fromKey('2027-01-04', '18:30'), { series } = P.calendarEvents(make({ skips: ['2027-01-06'] }), now, about);
  assert.deepEqual(series.map((e) => [e.name, e.first]), [['Push', '2027-01-11'], ['Pull', '2027-01-13'], ['Legs; heavy, slow', '2027-01-08']]);
  assert.equal(P.calendarEvents(make(), P.fromKey('2027-03-01'), about).series.length, 0);
});
test('Google links: days at the same time share one weekly event', () => {
  const now = P.fromKey('2027-01-02'), { series } = P.calendarEvents(make(), now, about), g = P.googleGroups(series, 'PPL');
  assert.deepEqual(g.map((e) => [e.time, e.dows, e.title]), [['18:00', [0, 2], 'Gym: PPL'], ['07:15', [4], 'Gym: Legs; heavy, slow']]);
  const q = new URL(P.googleUrl(g[0], { tz: 'Europe/London' })).searchParams;
  assert.equal(q.get('dates'), '20270104T180000/20270104T190000'); assert.match(q.get('recur'), /^RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=202701\d\dT\d{6}Z$/);
  assert.equal(q.get('details'), 'Monday: Push\nWednesday: Pull'); assert.equal(q.get('ctz'), 'Europe/London');
  assert.match(P.googleUrl(g[0], { tz: 'UTC', android: true }), /^intent:\/\/calendar\.google\.com.*package=com\.google\.android\.calendar;S\.browser_fallback_url=https%3A.*;end$/);
});
test('calendar file: repeats, skipped days, alert, escaping and line length', () => {
  const s = make({ skips: ['2027-01-11'], extras: [{ id: 'one', date: '2027-01-05', time: '23:30', wid: 'run' }] });
  const ics = P.toIcs(P.calendarEvents(s, P.fromKey('2027-01-02'), about), { lead: 30, now: new Date(), url: 'https://example.test/' + 'x'.repeat(90) });
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 4); assert.equal((ics.match(/TRIGGER:-PT30M/g) || []).length, 4);
  assert.match(ics, /DTSTART:20270104T180000\r\n/); assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20270117T235900\r\nEXDATE:20270111T180000\r\n/);
  assert.match(ics, /SUMMARY:Gym: Legs\\; heavy\\, slow\r\n/); assert.match(ics, /DTSTART:20270105T233000\r\nDTEND:20270106T003000\r\n/);
  assert.ok(ics.split('\r\n').every((l) => Buffer.byteLength(l) <= 75)); assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
});
test('the out-of-date check notices time changes and nothing else', () => {
  const a = make(), b = make(); b.plans[0].name = 'New name'; assert.equal(P.scheduleSig(a), P.scheduleSig(b));
  b.plans[0].days[0].time = '19:00'; assert.notEqual(P.scheduleSig(a), P.scheduleSig(b));
});
test('ready-made plans use real workouts and exercises', () => {
  for (const p of PLANS) for (const d of p.days) assert.ok(d.wid === 'run' || LIB[d.wid], d.wid);
  for (const w of Object.values(LIB)) for (const i of w.items) assert.ok(EXERCISES.some((e) => e.id === i.exId), i.exId);
});
test('every script is saved for offline use', () => {
  const sw = readFileSync('sw.js', 'utf8');
  for (const f of readdirSync('js')) assert.ok(sw.includes(`'${f.replace('.js', '')}'`), f);
});
test('switching plans saves the old one with its place', () => {
  const two = make({ plans: [...make().plans, { id: 'q', name: 'Home', weeks: 4, days: [{ dow: 1, time: '07:00', wid: 'run' }] }], skips: ['2027-01-13'], extras: [{ id: 'm', date: '2027-01-14', time: '12:00', wid: 's-pull', plan: 'p' }, { id: 'own', date: '2027-01-16', time: '12:00', wid: 'run' }] });
  P.usePlan(two, 'q', '2027-01-12', 1, '2027-01-12', 'p');
  assert.deepEqual(two.plans.map((p) => [p.id, p.at]), [['p', 2], ['q', undefined]]); assert.equal(two.plans[0].days.length, 3);
  assert.deepEqual(two.running, [{ planId: 'q', start: '2027-01-12' }]); assert.deepEqual(two.skips, []);
  assert.deepEqual(two.extras.map((e) => e.id), ['own'], 'sessions moved within the old plan go, your own stay');
  const s = sanitizeState(JSON.parse(JSON.stringify(two))); assert.equal(s.plans[0].at, 2, 'the place survives a reload');
  P.usePlan(s, 'p', '2027-02-03', 2, '2027-02-02', 'q');
  const p = P.runOf(s, 'p');
  assert.equal(s.plans.find((p) => p.id === 'p').at, undefined); assert.equal(s.plans.find((p) => p.id === 'q').at, 4);
  assert.equal(P.firstDay(p), '2027-02-03'); assert.equal(P.weekOf(p, '2027-02-03'), 2); assert.equal(P.weekOf(p, '2027-02-02'), null);
  assert.equal(P.plannedOn(s, '2027-02-01').length, 0, 'no invented missed days'); assert.equal(P.plannedOn(s, '2027-02-08').length, 1); assert.equal(P.plannedOn(s, '2027-02-10').length, 0, 'ends after the last week');
  assert.deepEqual(P.calendarEvents(s, P.fromKey('2027-02-01'), about).series.map((e) => e.first), ['2027-02-08', '2027-02-03', '2027-02-05']);
  assert.deepEqual(sanitizeState(JSON.parse(JSON.stringify(s))).running, s.running);
});
test('leaving a plan in week 1, before it starts or after it ends keeps no place', () => {
  for (const [day, at] of [['2027-01-05', undefined], ['2027-01-01', undefined], ['2027-03-01', undefined], ['2027-01-17', 2]]) { const s = make(); P.leavePlan(s, 'p', day); assert.equal(s.plans[0].at, at, day); assert.deepEqual(s.running, []); }
  const s = make(); s.running = []; P.leavePlan(s, 'p', '2027-01-05'); assert.equal(s.plans.length, 1);
});
// Three plans, all with something on Monday.
const layered = (o = {}) => sanitizeState({
  plans: [{ id: 'a', name: 'PPL', weeks: 8, days: [{ dow: 0, time: '18:00', wid: 's-push' }, { dow: 2, time: '18:00', wid: 's-pull' }] }, { id: 'b', name: 'Legs', weeks: 2, days: [{ dow: 0, time: '18:00', wid: 's-legs' }] }, { id: 'c', name: 'Runs', weeks: 8, days: [{ dow: 0, time: '07:00', wid: 'run' }, { dow: 2, time: '19:00', wid: 's-pull' }] }],
  running: ['a', 'b', 'c'].map((planId) => ({ planId, start: '2027-01-04' })), ...o,
});
test('three plans on one day give three options and one thing to do', () => {
  const s = layered(), [slot, ...rest] = P.plannedOn(s, '2027-01-04');
  assert.equal(rest.length, 0); assert.equal(slot.open, true); assert.equal(slot.time, '07:00'); assert.deepEqual(slot.options.map((o) => [o.plan, o.wid]), [['a', 's-push'], ['b', 's-legs'], ['c', 'run']]);
  s.picks['2027-01-04'] = 'b';
  const [mine] = P.plannedOn(s, '2027-01-04'); assert.equal(mine.open, undefined); assert.equal(mine.wid, 's-legs'); assert.equal(mine.time, '18:00'); assert.equal(mine.options.length, 3);
  assert.equal(P.plannedOn(s, '2027-01-06')[0].open, undefined, 'the same workout in two plans needs no choice');
  assert.equal(P.optionsOn(s, '2027-01-18').length, 2, 'the two-week plan has ended');
});
test('doing any option does the day; doing none is one missed session', () => {
  const at = (k) => P.fromKey(k, '19:00').getTime(), log = (wid) => ({ id: wid, t: at('2027-01-04'), wid, name: 'x', ms: 1, items: [] });
  const one = P.dayView(layered({ sessions: [log('s-legs')] }), '2027-01-04', '2027-01-05'); assert.equal(one.items.length, 1); assert.equal(one.items[0].status, 'done'); assert.equal(one.items[0].wid, 's-legs'); assert.equal(one.items[0].open, undefined); assert.equal(one.others.length, 0);
  const two = P.dayView(layered({ sessions: [log('s-legs'), log('s-push')], picks: { '2027-01-04': 'b' } }), '2027-01-04', '2027-01-05'); assert.equal(two.items[0].wid, 's-legs'); assert.equal(two.others[0].wid, 's-push');
  const other = P.dayView(layered({ sessions: [log('s-push')], picks: { '2027-01-04': 'b' } }), '2027-01-04', '2027-01-05'); assert.equal(other.items[0].wid, 's-push', 'changed your mind'); assert.equal(other.items[0].status, 'done');
  assert.deepEqual(P.dayView(layered(), '2027-01-04', '2027-01-05').items.map((x) => x.status), ['missed']);
});
test('stopping one plan leaves the others, their skips and their choices alone', () => {
  const s = layered({ skips: ['2027-01-11', '2027-01-06', '2027-01-13'], picks: { '2027-01-04': 'b', '2027-01-18': 'a' }, extras: [{ id: 'm', date: '2027-01-12', time: '12:00', wid: 's-legs', plan: 'b', of: '2027-01-11' }] });
  P.leavePlan(s, 'b', '2027-01-11');
  assert.deepEqual(s.running.map((r) => r.planId), ['a', 'c']); assert.equal(s.plans[1].at, 2); assert.deepEqual(s.picks, { '2027-01-18': 'a' }); assert.deepEqual(s.extras, []);
  assert.deepEqual(s.skips, ['2027-01-06', '2027-01-13'], 'the day a stopped plan moved away from comes back for the others');
  P.usePlan(s, 'b', '2027-01-11', 2, '2027-01-11'); assert.deepEqual(s.running.map((r) => r.planId), ['a', 'c', 'b']); assert.equal(P.optionsOn(s, '2027-01-11').length, 3);
});
test('calendar: options share an event, and it changes when a plan ends', () => {
  const s = layered(), { series } = P.calendarEvents(s, P.fromKey('2027-01-02'), about);
  assert.deepEqual(series.map((e) => [e.name, e.time, e.first, e.until]), [['Push or Legs; heavy, slow', '18:00', '2027-01-04', '2027-01-17'], ['Run', '07:00', '2027-01-04', '2027-02-28'], ['Pull', '18:00', '2027-01-06', '2027-02-28'], ['Push', '18:00', '2027-01-18', '2027-02-28']]);
  assert.equal(new Set(series.map((e) => e.uid)).size, 4); assert.equal(P.either(['Push', 'Pull', 'Legs']), 'Push, Pull or Legs'); assert.equal(P.either(['Push', 'Push']), 'Push');
  const g = P.googleGroups(series); assert.ok(g.some((e) => e.title === 'Gym' && e.dows.join() === '2,0') || g.some((e) => e.title === 'Gym' && e.dows.join() === '0,2'));
  const sig = P.scheduleSig(s); s.picks['2027-01-04'] = 'a'; assert.equal(P.scheduleSig(s), sig, 'choosing doesn’t make the calendar out of date');
});
test('putting a moved day back removes the one it was moved to, unless that was done', () => {
  const s = make({ skips: ['2027-01-11'], extras: [{ id: 'm', date: '2027-01-12', time: '18:00', wid: make().plans[0].days[0].wid, plan: 'p', of: '2027-01-11' }, { id: 'other', date: '2027-01-12', time: '07:00', wid: 'run' }] });
  const done = structuredClone(s); done.sessions = [{ id: 'z', t: new Date(2027, 0, 12, 18).getTime(), wid: s.extras[0].wid, name: 'x', items: [] }];
  P.putBack(s, '2027-01-11', '2027-01-11'); assert.deepEqual(s.skips, []); assert.deepEqual(s.extras.map((e) => e.id), ['other']);
  P.putBack(done, '2027-01-11', '2027-01-13'); assert.deepEqual(done.extras.map((e) => e.id), ['m', 'other']);
});
test('changing a running plan’s days doesn’t mark past weeks as missed', () => {
  const s = make(), old = s.plans[0], today = P.addDays(s.running[0].start, 8), add = (x) => ({ ...structuredClone(old), ...x });
  const free = [0, 1, 2, 3, 4, 5, 6].find((d) => !old.days.some((x) => x.dow === d)), past = Array.from({ length: 7 }, (_, n) => P.addDays(s.running[0].start, n)).find((k) => P.dowOf(k) === free);
  P.savePlan(s, add({ name: 'Renamed' }), today); assert.equal(s.running[0].from, undefined);
  P.savePlan(s, add({ days: [...old.days, { dow: free, time: '18:00', wid: 'run' }] }), today);
  assert.equal(s.running[0].from, today); assert.deepEqual(P.dayView(s, past, today).items, []); assert.equal(P.weekOf(P.running(s)[0], today), 2);
  P.savePlan(s, { id: 'new', name: 'N', weeks: 2, days: [] }, today); assert.equal(s.plans[0].id, 'new'); assert.equal(s.running.length, 1);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { backupDue } from '../js/backup.js';
import { addMonths, firstMonth, isMonth, monthOf, monthStats } from '../js/month.js';
import { cleanKit, KIT, kitFor, load, warmUps } from '../js/plates.js';
import { firstIn, groupOf, groups, joinItems, lastOf, midRound, moveItem, nextIn, paired, removeItem, split, tidy } from '../js/superset.js';

const DAY = 86400000, kg = kitFor(null, 'kg', 'bench'), lb = kitFor(null, 'lb', 'bench');
const it = (name, join, rest = 60, sets = 3, done = 0) => ({ name, rest, ...(join && { join: true }), sets: Array.from({ length: sets }, (_, n) => ({ done: n < done })) }), names = (l) => l.map((i) => (i.join ? '+' : '') + i.name).join(' ');

test('plates: the fewest that make the weight', () => {
  for (const [w, side] of [[100, [25, 15]], [60, [20]], [142.5, [25, 25, 10, 1.25]], [20, []], [22.5, [1.25]]]) assert.deepEqual(load(w, kg), { side, total: w, exact: true }, String(w));
  assert.deepEqual(load(135, lb).side, [45]); assert.deepEqual(load(225, lb).side, [45, 45]);
  assert.deepEqual(load(135.00000001, lb).side, [45]); // from kg
});
test('plates: the closest when it can’t be made, and nothing below the bar', () => {
  assert.deepEqual(load(101, kg), { side: [25, 15], total: 100, exact: false }); assert.equal(load(102, kg).total, 102.5);
  assert.equal(load(19, kg), null);
  // Only 20s and 15s: 30 a side is two 15s, which taking the biggest first would miss.
  assert.deepEqual(load(80, { bar: 20, plates: [20, 15] }), { side: [15, 15], total: 80, exact: true });
  assert.equal(load(2000, kg).total, 2000);
});
test('the bar and plates you choose are kept, and odd ones dropped', () => {
  assert.deepEqual(cleanKit({ kg: { bar: 15, trap: 99, plates: [20, 7, '5', 5] }, lb: 4 }), { kg: { bar: 15, plates: [20, 5] } });
  for (const k of [null, 5, {}, { kg: { plates: [] } }, { kg: null }]) assert.equal(cleanKit(k), null);
  assert.equal(kitFor({ kg: { bar: 15 } }, 'kg', 'squat').bar, 15); assert.equal(kitFor({ kg: { bar: 15 } }, 'kg', 'trapbar').bar, 25);
});
test('warm-ups build up, can be loaded, and stop short of the working weight', () => {
  assert.deepEqual(warmUps(100, 'kg', kg).map((s) => [s.w, s.r]), [[20, 10], [50, 5], [70, 3], [85, 2]]);
  for (const [unit, kit] of [['kg', kg], ['lb', lb], ['kg', null], ['lb', null]]) for (let w = 1; w <= 400; w += 0.5) {
    const l = warmUps(w, unit, kit); let last = 0;
    for (const s of l) { assert.ok(s.w > last && s.w < w, `${w} ${unit}: ${l.map((x) => x.w)}`); last = s.w; if (kit) { assert.ok(s.load.exact || s.load.total === s.w); assert.ok(s.w >= kit.bar); } }
    assert.ok(l.length <= 5);
  }
  assert.deepEqual(warmUps(20, 'kg', kg), []);
  for (const s of warmUps(87.5, 'kg', kg)) assert.ok(!s.load.side.includes(1.25), 'no small plates on the way up');
});

test('supersets: groups, rounds and the break at the end', () => {
  const l = [it('A'), it('B', 1), it('C')];
  assert.deepEqual([groupOf(l, 0), groupOf(l, 1), groupOf(l, 2)], [[0, 2], [0, 2], [2, 3]]); assert.deepEqual(groups(l), [[0, 2], [2, 3]]);
  assert.ok(paired(l, 1) && !paired(l, 2)); assert.equal(lastOf(l, 0), 1);
  const order = []; let at = 0, breaks = 0;
  for (let k = 0; k < 6; k++) { order.push(l[at].name); l[at].sets.find((s) => !s.done).done = true; if (!midRound(l, at)) breaks++; at = nextIn(l, at); }
  assert.equal(order.join(''), 'ABABAB'); assert.equal(breaks, 3); assert.equal(at, -1);
});
test('supersets: different numbers of sets, and picking up after a reload', () => {
  const l = [it('A', 0, 60, 1), it('B', 1, 60, 3)];
  l[0].sets[0].done = true; assert.ok(midRound(l, 0)); l[1].sets[0].done = true; assert.ok(!midRound(l, 1)); assert.equal(nextIn(l, 1), 1);
  const m = [it('A', 0, 60, 3, 2), it('B', 1, 60, 3, 1)]; assert.equal(firstIn(m, 0), 1); m[1].sets[1].done = true; assert.equal(firstIn(m, 1), 0);
  assert.equal(firstIn([it('A')], 0), 0);
});
test('supersets: moving, removing, joining and splitting', () => {
  let l = [it('A'), it('B', 0, 30), it('C', 1, 90), it('D')];
  moveItem(l, 1, 1); assert.equal(names(l), 'A C +B D'); assert.deepEqual(l.map((i) => i.rest), [60, 30, 90, 60]);
  moveItem(l, 1, -1); assert.equal(names(l), 'C +B A D'); moveItem(l, 2, -1); assert.equal(names(l), 'A C +B D'); moveItem(l, 2, 1); assert.equal(names(l), 'A D C +B');
  moveItem(l, 0, -1); moveItem(l, 3, 1); assert.equal(names(l), 'A D C +B');
  removeItem(l, 2); assert.equal(names(l), 'A D B');
  l = [it('A'), it('B', 1, 120), it('C')]; removeItem(l, 1); assert.equal(names(l), 'A C'); assert.equal(l[0].rest, 120);
  l = [it('A', 0, 30), it('B'), it('C', 0, 90), it('D')]; assert.deepEqual(joinItems(l, [3, 0]), [0, 2, 3, 1]); assert.equal(names(l), 'A +D B C'); assert.equal(l[1].rest, 60);
  split(l, 1); assert.equal(names(l), 'A D B C');
  l = [it('A'), it('B', 1), it('C', 1), it('D')]; joinItems(l, [0, 3]); assert.equal(names(l), 'A +D B +C');
  assert.equal(names(tidy([it('A', 1), it('B', 1)])), 'A +B'); assert.deepEqual(tidy([]), []);
});

test('the backup reminder waits three weeks and three sessions, and can be put off', () => {
  const now = 1e12, s = (days, backup = { at: null, later: null }) => ({ sessions: days.map((d) => ({ t: now - d * DAY })), runs: [], backup });
  assert.equal(backupDue(s([]), now), null); assert.equal(backupDue(s([30, 20]), now), null); assert.equal(backupDue(s([20, 10, 5]), now), null);
  assert.deepEqual(backupDue(s([30, 20, 5]), now), { fresh: 3, weeks: 4, never: true });
  assert.equal(backupDue(s([30, 20, 5], { at: now - 22 * DAY, later: null }), now), null);
  assert.deepEqual(backupDue(s([30, 20, 5, 2], { at: now - 22 * DAY, later: null }), now), { fresh: 3, weeks: 3, never: false });
  assert.equal(backupDue(s([30, 20, 5], { at: null, later: now + 1 }), now), null);
});

test('months', () => {
  assert.equal(addMonths('2026-12', 1), '2027-01'); assert.equal(addMonths('2027-01', -1), '2026-12');
  assert.ok(isMonth('2027-01')); for (const m of ['2027-13', '2027-1', '', null, 5]) assert.ok(!isMonth(m));
  const at = (d, h = 12) => new Date(2026, 11, d, h).getTime(), set = (w, r, d) => ({ w, r, ...(d && { d }) });
  const s = { sessions: [
    { id: 'a', t: at(1), wid: 'x', ms: 3600000, items: [{ exId: 'bench', name: 'Bench', mode: 'weight', sets: [set(60, 5), set(50, 10)] }, { exId: 'plank', name: 'Plank', mode: 'time', sets: [set(null, 60)] }] },
    { id: 'b', t: at(31, 23), wid: 'y', ms: 1800000, items: [{ exId: 'squat', name: 'Squat', mode: 'weight', sets: [set(100, 5)] }, { exId: 'bike', name: 'Bike', mode: 'cardio', sets: [set(null, 600, 5000)] }] },
    { id: 'c', t: new Date(2026, 10, 30, 23, 59).getTime(), wid: 'x', ms: 1, items: [] }], runs: [{ id: 'r', t: at(1, 20), ms: 1500000, m: 5000 }] };
  const m = monthStats(s, '2026-12', { color: (w) => (w === 'x' ? 0 : 2), won: new Map([['a', [{ exId: 'bench' }]]]) });
  assert.equal(m.count, 3); assert.equal(m.was, 1); assert.equal(m.trained, 2); assert.equal(m.days.length, 31); assert.deepEqual([m.days[0], m.days[30]], [[0, 4], [2]]); assert.equal(m.lead, 1);
  assert.equal(m.kg, 60 * 5 + 50 * 10 + 500); assert.equal(m.m, 10000); assert.equal(m.ms, 6900000); assert.equal(m.records, 1);
  assert.deepEqual(m.lifts.map((l) => [l.name, l.set.w, l.set.r, l.record]), [['Bench', 60, 5, true], ['Squat', 100, 5, false], ['Plank', 0, 60, false]]);
  assert.equal(firstMonth(s, at(31)), '2026-11'); assert.equal(firstMonth({ sessions: [], runs: [] }, at(5)), '2026-12'); assert.equal(monthOf(at(5)), '2026-12');
  const none = monthStats({ sessions: [], runs: [] }, '2026-02', { color: () => 0 }); assert.equal(none.count, 0); assert.equal(none.days.length, 28); assert.deepEqual(none.lifts, []);
});

const { decodePlan, decodeWorkout, encodePlan, encodeWorkout, planFrom } = await import('../js/share.js');
const { EXERCISES, LIB, PLANS } = await import('../js/data.js');
const { cleanWorkout, sanitizeState } = await import('../js/store.js');
const mine = { id: 'mine1', name: 'Sled push', anim: 'lunge', mode: 'weight' }, findEx = (id) => [...EXERCISES, mine].find((e) => e.id === id);
const own = cleanWorkout({ id: 'w1', name: 'Café “A”', effort: 'hard', color: 2, items: [{ exId: 'bench', sets: 4, reps: 8, low: 6, rest: 0, weight: 80, note: 'Secret grip' }, { exId: 'row', sets: 4, reps: 10, rest: 75, join: true }, { exId: 'mine1', sets: 2, reps: 5, rest: 60, video: 'https://youtu.be/x' }] });

test('a whole plan goes into a link and back, without weights, notes or your playlist', () => {
  const plan = { name: 'My plan', weeks: 6, music: 'https://open.spotify.com/playlist/secret', at: 3, days: [{ dow: 0, wid: 'w1', time: '07:30' }, { dow: 2, wid: 'run', time: '18:00' }, { dow: 4, wid: 's-pull', time: '18:00' }, { dow: 5, wid: 'w1', time: '09:00' }] };
  const ws = [own, cleanWorkout(structuredClone(LIB['s-pull']))], code = encodePlan(plan, ws, findEx), text = Buffer.from(code.replaceAll('-', '+').replaceAll('_', '/'), 'base64').toString(), p = decodePlan(code);
  assert.ok(!/secret|Secret|80/.test(text), text); assert.match(text, /"s-pull"/);
  assert.equal(p.name, 'My plan'); assert.equal(p.weeks, 6); assert.deepEqual(p.days.map((d) => [d.dow, d.time]), [[0, '07:30'], [2, '18:00'], [4, '18:00'], [5, '09:00']]);
  assert.equal(p.days[1].wid, 'run'); assert.equal(p.days[2].wid, 's-pull'); assert.equal(p.days[0].wid, p.days[3].wid); assert.equal(p.workouts.length, 2); assert.equal(p.exercises.length, 1);
  const w = p.workouts[0]; assert.deepEqual(w.items.map((i) => [i.sets, i.reps, i.low, i.rest, i.join]), [[4, 8, 6, 0, undefined], [4, 10, undefined, 75, true], [2, 5, undefined, 60, undefined]]); assert.equal(w.items[2].exId, p.exercises[0].id); assert.equal(w.items[0].weight, null);
  assert.equal(decodePlan(encodePlan(plan, ws, findEx, true)).workouts[0].items[0].note, 'Secret grip');
  assert.equal(planFrom('Look: https://x.test/#p=' + code + ' ok'), code);
});
test('a changed ready-made workout keeps its id and its own notes', () => {
  const t = PLANS.find((p) => p.id === 'tpl-leon'), ws = t.days.map((d) => cleanWorkout(structuredClone(LIB[d.wid])));
  assert.ok(encodePlan(t, ws, findEx).length < 400, 'unchanged ones only need their names');
  ws[1].items[1].sets = 5; const p = decodePlan(encodePlan(t, ws, findEx)), w = p.workouts.find((x) => x.id === 'p-leon-tue');
  assert.equal(w.items[1].sets, 5); assert.equal(w.items[5].note, 'Standing.'); assert.deepEqual(p.days.map((d) => d.wid), t.days.map((d) => d.wid));
});
test('damaged and hostile plan links are refused or cleaned', () => {
  const enc = (d) => Buffer.from(JSON.stringify(d)).toString('base64url');
  for (const c of ['', 'abc', null, enc({}), enc([2]), enc([1, 'x', 4, [], []]), enc([1, 'x', 4, [[0, '18:00', 5]], []]), enc([1, 'x', 4, [[0, '18:00', 0]], ['constructor']]), enc([1, 'x', 4, [[9, '18:00', -1]], []]), enc([1, 'x', 4, [[1, '18:00', -1], [1, '18:00', -1]], []])]) assert.equal(decodePlan(c), null, String(c));
  const p = decodePlan(enc([1, '<img src=x>', 1e9, [[0, 'noon', -1]], []])); assert.equal(p.weeks, 52); assert.equal(p.days[0].time, '18:00');
  const two = decodePlan(enc([1, 'x', 4, [[0, '18:00', 0], [1, '18:00', 1]], ['s-pull', 's-pull']])); assert.notEqual(two.days[0].wid, two.days[1].wid);
});
test('old workout links still open, and new ones keep supersets', () => {
  const old = Buffer.from(JSON.stringify([1, 'Legs', 'hard', 0, [['squat', 4, 6, 180, 0], ['calf', 3, 12, 60, 0, 8]], 2])).toString('base64url'), o = decodeWorkout(old).workout;
  assert.deepEqual(o.items.map((i) => [i.exId, i.sets, i.low]), [['squat', 4, undefined], ['calf', 3, 8]]);
  const n = decodeWorkout(encodeWorkout(own, findEx)).workout; assert.ok(n.items[1].join && !n.items[0].join && !n.items[0].note);
});
test('the new things are saved, and odd ones dropped', () => {
  const s = sanitizeState({ measures: [{ id: 'm', t: 5, part: 'waist', cm: 80 }, { t: 5, part: 'constructor', cm: 80 }, { t: 5, part: 'arm', cm: 'x' }, null], backup: { at: 5, later: 'x' }, prefs: { kit: { kg: { bar: 15 } } }, workouts: [{ id: 'w', items: [{ exId: 'nope' }, { exId: 'bench', join: true }, { exId: 'row', join: true }, { exId: 'curl', join: 'yes' }] }], active: { type: 'workout', startedAt: 1, items: [{ exId: 'bench', join: true, warm: [true, 1, 'x'], sets: [{}] }, { exId: 'row', join: true, sets: [{}] }] } });
  assert.deepEqual(s.measures, [{ id: 'm', t: 5, part: 'waist', cm: 80 }]); assert.deepEqual(s.backup, { at: 5, later: null }); assert.deepEqual(s.prefs.kit, { kg: { bar: 15 } });
  assert.deepEqual(s.workouts[0].items.map((i) => !!i.join), [false, true, false]); assert.deepEqual(s.active.items.map((i) => !!i.join), [false, true]); assert.deepEqual(s.active.items[0].warm, [true, false, false]);
  assert.deepEqual(sanitizeState(JSON.parse(JSON.stringify(s))), s); assert.deepEqual(sanitizeState({}).measures, []);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { advise, grow, keyFor, record, records } from '../js/bests.js';
import { addItem, dropItem, skipItem, swapItem, LB } from '../js/calc.js';
import { left, midRound, nextIn } from '../js/superset.js';
import { sanitizeState } from '../js/store.js';

const DAY = 86400000, S = (...l) => l.map(([w, r]) => ({ w, r })), ses = (id, day, ...items) => ({ id, t: day * DAY, items: items.map(([exId, mode, sets]) => ({ exId, name: exId, mode, sets })) });
const kinds = (r, id) => (r.won.get(id) || []).map((x) => x.kind);

test('the first time is never a record, and matching your best isn’t either', () => {
  const r = records([ses('a', 1, ['bench', 'weight', S([60, 8])]), ses('b', 2, ['bench', 'weight', S([60, 8], [60, 8])])]);
  assert.deepEqual([...r.won], []); assert.equal(r.best.get('bench:weight').w, 60);
});
test('heavier, and more reps at the same weight, are records; lighter sets are not', () => {
  const r = records([ses('c', 3, ['bench', 'weight', S([62.5, 5])]), ses('a', 1, ['bench', 'weight', S([60, 8])]), ses('d', 4, ['bench', 'weight', S([60, 10])]), ses('e', 5, ['bench', 'weight', S([20, 30], [62.5, 6])])]);
  assert.deepEqual(r.won.get('c'), [{ exId: 'bench', name: 'bench', kind: 'weight', w: 62.5, r: 5, was: 60 }]);
  assert.deepEqual(r.won.get('d'), [{ exId: 'bench', name: 'bench', kind: 'reps', w: 60, r: 10 }]); assert.deepEqual(kinds(r, 'e'), []);
  const b = r.best.get('bench:weight'); assert.deepEqual([b.w, b.wr, b.wt], [62.5, 6, 5 * DAY]);
});
test('reps, seconds, distance and time', () => {
  const r = records([ses('a', 1, ['pushup', 'reps', S([null, 10])], ['plank', 'time', S([null, 40])], ['mill', 'cardio', [{ w: null, r: 600, d: 1500 }]], ['walk', 'cardio', [{ w: null, r: 600 }]]),
    ses('b', 2, ['pushup', 'reps', S([null, 12])], ['plank', 'time', S([null, 41])], ['mill', 'cardio', [{ w: null, r: 300, d: 800 }, { w: null, r: 300, d: 800 }]], ['walk', 'cardio', [{ w: null, r: 900 }]])]);
  assert.deepEqual(r.won.get('b').map((x) => [x.kind, x.r ?? x.d, x.was]), [['count', 12, 10], ['time', 41, 40], ['far', 1600, 1500], ['long', 900, 600]]);
});
test('an exercise done twice in a session counts once, and a changed type starts again', () => {
  const r = records([ses('a', 1, ['x', 'weight', S([50, 5])], ['x', 'weight', S([60, 5])]), ses('b', 2, ['x', 'weight', S([65, 5])], ['x', 'weight', S([70, 5])]), ses('c', 3, ['x', 'time', S([null, 500])])]);
  assert.deepEqual(kinds(r, 'a'), []); assert.equal(r.won.get('b').length, 1); assert.equal(r.won.get('b')[0].w, 70); assert.deepEqual(kinds(r, 'c'), []);
});
test('empty, zero and missing numbers never make a record', () => {
  assert.equal(record(undefined, S([100, 5]), 'weight'), null);
  const b = grow(null, S([60, 8]), 'weight', 1);
  for (const s of [[], S([null, null]), S([100, 0]), S([100, null]), S([0, 50])]) assert.equal(record(b, s, 'weight'), null, JSON.stringify(s));
  assert.equal(record(grow(null, S([null, 10]), 'weight'), S([40, 8]), 'weight'), null); assert.equal(record(grow(null, S([null, 10]), 'weight'), S([null, 11]), 'weight').kind, 'count');
  assert.equal(keyFor({ exId: 'a', mode: 'reps' }), 'a:reps');
});

const plan = { target: 8, sets: 3, anim: 'bench', now: 10 * DAY }, past = (...l) => l.map(([day, ...sets]) => ({ t: day * DAY, sets: S(...sets) }));
const all = (w, r = 8) => [[w, r], [w, r], [w, r]];
test('every rep done means a little more weight', () => {
  const up = (w, o) => advise(past([8, ...all(w)]), { ...plan, ...o });
  assert.deepEqual(up(60), { kind: 'up', w: 62.5, from: 60 }); assert.deepEqual(up(100, { anim: 'squat' }), { kind: 'up', w: 105, from: 100 }); assert.deepEqual(up(8, { anim: 'lateral' }), { kind: 'up', w: 9, from: 8 });
  const lb = up(135 * LB, { unit: 'lb' }); assert.ok(Math.abs(lb.w / LB - 140) < 1e-9);
  assert.equal(advise(past([8, [40, 10], [50, 8], ...all(60)]), plan).w, 62.5, 'warm-up sets don’t count against you');
});
test('missed reps mean staying, three misses mean going lighter', () => {
  const miss = (d) => [d, [60, 8], [60, 7], [60, 6]];
  assert.deepEqual(advise(past(miss(8)), plan), { kind: 'stay', w: 60 }); assert.deepEqual(advise(past(miss(8), miss(6)), plan), { kind: 'stay', w: 60 });
  assert.deepEqual(advise(past(miss(8), miss(6), miss(4)), plan), { kind: 'stuck', w: 55, tries: 3, from: 60 });
  assert.equal(advise(past(miss(8), miss(6), [4, ...all(57.5)], miss(2)), plan).kind, 'stay'); assert.deepEqual(advise(past([8, [60, 8]]), plan), { kind: 'sets', w: 60 });
});
test('a month off means easing back in', () => assert.deepEqual(advise(past([1, ...all(60)]), { ...plan, now: 40 * DAY }), { kind: 'back', w: 55, weeks: 5 }));
test('no advice without history, or when you already planned more', () => {
  assert.equal(advise([], plan), null); assert.equal(advise(past([8, [null, 8], [60, 0]]), plan), null);
  assert.equal(advise(past([8, ...all(60)]), { ...plan, targetW: 65 }), null); assert.equal(advise(past([8, ...all(60)]), { ...plan, targetW: 55 }).w, 62.5);
  const tiny = advise(past([8, [1, 5]], [7, [1, 5]], [6, [1, 5]]), plan); assert.equal(tiny.kind, 'stay', 'never suggests zero');
});

const live = () => ({ cd: null, items: ['a', 'b', 'c'].map((exId) => ({ exId, rest: 60, sets: [0, 1, 2].map(() => ({ w: null, r: null, done: false })) })) });
test('swapping keeps sets you’ve done and the right timer', () => {
  const a = live(); assert.equal(swapItem(a, 1, { exId: 'n' }), 1); assert.deepEqual(a.items.map((i) => i.exId), ['a', 'n', 'c']); assert.equal(a.items[1].sets.length, 3);
  const b = live(); b.items[0].sets[0] = { w: 60, r: 8, done: true }; b.cd = { kind: 'break', ei: 2 };
  assert.equal(swapItem(b, 0, { exId: 'n' }), 1); assert.deepEqual(b.items.map((i) => [i.exId, i.sets.length]), [['a', 1], ['n', 2], ['b', 3], ['c', 3]]); assert.equal(b.cd.ei, 3);
  const c = live(); c.cd = { kind: 'work', ei: 1 }; swapItem(c, 1, { exId: 'n' }, 1); assert.equal(c.cd, null); assert.equal(c.items[1].sets.length, 1);
});
test('taking an exercise out keeps what you did', () => {
  const a = live(); a.cd = { kind: 'break', ei: 2 }; dropItem(a, 0); assert.deepEqual(a.items.map((i) => i.exId), ['b', 'c']); assert.equal(a.cd.ei, 1); dropItem(a, 1); assert.equal(a.cd, null);
  const b = live(); b.items[0].sets[1].done = true; dropItem(b, 0); assert.equal(b.items.length, 3); assert.equal(b.items[0].sets.length, 1);
  assert.equal(addItem(b, { exId: 'z' }, 2), 3); assert.equal(b.items[3].sets.length, 2);
});

test('skipping an exercise keeps it to put back, with its sets', () => {
  const s = (...d) => ({ rest: 60, sets: d.map((done) => ({ w: 1, r: 1, done: !!done })) }), a = { cd: { kind: 'work', ei: 1, si: 0 }, items: [s(1, 0), s(0, 0), s(0)] };
  assert.equal(skipItem(a, 1), true); assert.equal(a.cd, null, 'its timer stops'); assert.deepEqual(a.items.map(left), [true, false, true]); assert.equal(a.items[1].sets.length, 2);
  a.cd = { kind: 'break', ei: 0 }; skipItem(a, 0); assert.ok(a.cd, 'a break carries on while there’s more to do'); assert.equal(a.items[0].sets[0].done, true); skipItem(a, 2); assert.equal(a.cd, null, 'but not when nothing’s left');
  assert.equal(skipItem(a, 1), false); assert.deepEqual(a.items.map(left), [false, true, false]); assert.ok(!('skip' in a.items[1]));
  swapItem(a, 0, { exId: 'n' }); assert.deepEqual(a.items.map((i) => !!i.skip), [false, false, false, true], 'replacing one brings it back in'); assert.deepEqual(a.items.slice(0, 2).map((i) => i.sets.length), [1, 1]);
});
test('a superset goes round without the skipped one', () => {
  const s = (join, skip) => ({ ...(join && { join }), ...(skip && { skip }), sets: [{ done: false }, { done: false }] }), l = [s(), s(true, true), s(true)];
  assert.equal(nextIn(l, 0), 2); assert.equal(midRound(l, 0), true); l[2].skip = true; assert.equal(midRound(l, 0), false); assert.equal(nextIn(l, 0), 0);
});
test('a skip is remembered if the app closes, and only in the session', () => {
  const item = { exId: 'bench', name: 'Bench', mode: 'weight', sets: [{}] }, s = sanitizeState({ active: { type: 'workout', startedAt: 1, items: [{ ...item, skip: true }, { ...item, skip: 'yes' }] }, workouts: [{ id: 'w', name: 'W', items: [{ exId: 'bench', sets: 3, reps: 8, skip: true }] }] });
  assert.deepEqual(s.active.items.map((i) => i.skip), [true, undefined]); assert.ok(!('skip' in s.workouts[0].items[0]));
});

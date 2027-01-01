import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../js/calc.js';
const near = (a, b, d = 0.01) => assert.ok(Math.abs(a - b) < d, `${a} vs ${b}`);

test('resting rate follows Mifflin-St Jeor', () => {
  assert.equal(c.restingPerDay({ kg: 80, heightCm: 180, age: 30, sex: 'male' }), 1780);
  assert.equal(c.restingPerDay({ kg: 80, heightCm: 180, age: 30, sex: 'female' }), 1614);
  assert.equal(c.restingPerDay({ kg: 80, heightCm: 180 }), 1697);
});
test('no calorie number without height and weight', () => {
  assert.equal(c.calories({ kg: 80 }, 5, 1e6), null);
  assert.equal(c.calories({ heightCm: 180 }, 5, 1e6), null);
});
test('calories scale with time and effort', () => near(c.calories({ kg: 80, heightCm: 180, age: 30, sex: 'male' }, 5, 3600000), 370.83));
test('running at 10 km/h is about 10.5 MET', () => near(c.runMet(10000, 3600000), 10.52));
test('pausing freezes both clocks, resuming shifts the break', () => {
  const a = { startedAt: 1000, pausedAt: null, pausedMs: 0, cd: { endsAt: 91000 } };
  assert.equal(c.elapsed(a, 31000), 30000); assert.equal(c.remaining(a, 31000), 60000);
  c.pause(a, 31000);
  assert.equal(c.elapsed(a, 99000), 30000); assert.equal(c.remaining(a, 99000), 60000);
  c.resume(a, 41000);
  assert.equal(c.elapsed(a, 41000), 30000); assert.equal(c.remaining(a, 41000), 60000);
});
test('one-rep max', () => { assert.equal(c.oneRepMax(100, 1), 100); near(c.oneRepMax(100, 10), 133.33); assert.equal(c.oneRepMax(null, 5), 0); });
test('lift series takes the best of each session in date order', () => {
  const s = (t, sets) => ({ t, items: [{ exId: 'a', sets }] });
  const r = c.liftSeries([s(2, [{ w: 60, r: 10 }, { w: 70, r: 1 }]), s(1, [{ w: 50, r: 5 }]), { t: 3, items: [] }], 'a');
  assert.deepEqual(r.map((x) => [x.t, x.weight, x.e1rm]), [[1, 50, 50 * (1 + 5 / 30)], [2, 70, 80]]);
});
test('numbers: decimal comma, blanks, rubbish', () => {
  assert.equal(c.parseNum('62,5'), 62.5); assert.equal(c.parseNum(''), null); assert.equal(c.parseNum('abc'), null); assert.equal(c.parseNum('-4'), null);
});
test('pounds survive a round trip', () => { for (const lb of [45, 135, 137.5, 225]) assert.equal(c.fmtWeight(c.fromWeight(lb, 'lb'), 'lb'), String(lb)); });
test('durations', () => {
  assert.equal(c.parseDuration('25:30'), 1530000); assert.equal(c.parseDuration('25'), 1500000); assert.equal(c.parseDuration('1:05:00'), 3900000);
  assert.equal(c.parseDuration('x'), null); assert.equal(c.parseDuration('0'), null);
  assert.equal(c.clock(3905000), '1:05:05'); assert.equal(c.clock(59100, true), '1:00');
});

test('progress against last time: weight first, then reps', () => {
  const s = (w, r) => ({ w, r });
  assert.deepEqual(c.change([s(60, 8), s(62.5, 6)], [s(60, 8)]), { w: 2.5, r: 0 });
  assert.deepEqual(c.change([s(60, 10), s(60, 7)], [s(60, 8)]), { w: 0, r: 2 });
  assert.deepEqual(c.change([s(null, 12)], [s(null, 15)]), { w: 0, r: -3 });
  assert.equal(c.change([s(60, 8)], []), null);
});

test('a break typed as minutes and seconds', () => {
  assert.equal(c.breakSec('1', '30'), 90); assert.equal(c.breakSec('', '45'), 45); assert.equal(c.breakSec('2', ''), 120); assert.equal(c.breakSec('0', '90'), 90);
  assert.equal(c.breakSec('0', '0'), 0); assert.equal(c.breakSec('15', '0'), 900);
  for (const [m, s] of [['', ''], ['15', '1'], ['x', '30'], ['1', '-5']]) assert.equal(c.breakSec(m, s), null, `${m}:${s}`);
});
test('changing a break moves the one counting down for that exercise', () => {
  const run = (cd, more = {}) => ({ startedAt: 0, pausedAt: null, pausedMs: 0, items: [{ rest: 90 }, { rest: 60 }], cd: { kind: 'break', endsAt: 90000, total: 90000, ei: 0, ...cd }, ...more });
  let a = run(); c.setBreaks(a, [0], 120, 30000);
  assert.deepEqual([a.items[0].rest, a.items[1].rest, a.cd.endsAt, a.cd.total], [120, 60, 120000, 120000]);
  a = run(); c.setBreaks(a, [0], 15, 30000); assert.equal(a.cd, null, 'already rested longer than that');
  a = run(); c.setBreaks(a, [0, 1], 0, 30000); assert.equal(a.cd, null); assert.deepEqual(a.items, [{ rest: 0 }, { rest: 0 }]);
  a = run(); c.setBreaks(a, [1], 0, 30000); assert.equal(a.cd.endsAt, 90000, 'another exercise’s break is left alone');
  a = run({ kind: 'work' }); c.setBreaks(a, [0], 0, 30000); assert.equal(a.cd.kind, 'work', 'a timed set keeps going');
  a = run({}, { pausedAt: 10000 }); c.setBreaks(a, [0], 30, 999999); assert.equal(c.remaining(a, 999999), 20000, 'paused time doesn’t count');
  a = run(null); a.cd = null; c.setBreaks(a, [0], 30, 0); assert.equal(a.items[0].rest, 30);
});
test('treadmill incline costs more energy, walking or running', () => {
  near(c.runMet(10000, 3600000, 1), 10.95); near(c.runMet(5000, 3600000, 10), 7.67); assert.equal(c.runMet(10000, 3600000), c.runMet(10000, 3600000, 0));
});
test('cardio totals and history add up every set', () => {
  const sets = [{ w: null, r: 600, d: 1500, g: 2 }, { w: null, r: 300 }];
  assert.deepEqual(c.cardio(sets), { r: 900, d: 1500 });
  assert.deepEqual(c.liftSeries([{ t: 1, items: [{ exId: 'treadmill', sets }] }], 'treadmill').map((x) => [x.time, x.dist]), [[900, 1500]]);
});
test('odd ways of typing numbers and times', () => {
  for (const [v, want] of [['62,5', 62.5], ['.5', 0.5], ['5.', 5], ['1e3', null], ['0x10', null], ['-1', null], ['62kg', null], ['', null]]) assert.equal(c.parseNum(v), want, v);
  for (const [v, want] of [['25.30', 1530e3], ['25,30', 1530e3], ['7.5', 450e3], ['25', 1500e3], ['1:05:00', 3900e3], ['-5', null], ['1:2:3:4', null]]) assert.equal(c.parseDuration(v), want, v);
});

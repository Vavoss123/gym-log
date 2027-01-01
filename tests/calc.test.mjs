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

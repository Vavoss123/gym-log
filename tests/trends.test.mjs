import test from 'node:test';
import assert from 'node:assert/strict';
import { cardioTrend, endurance, fiveK, strength, trend } from '../js/trends.js';

const at = (day, h = 12) => new Date(2026, 0, 1 + day, h).getTime(), e = (day, key, v) => ({ t: at(day), key, v }), pct = (l) => l.map((p) => Math.round(p.v));
const ses = (day, ...items) => ({ id: 's' + day, t: at(day), items: items.map(([exId, mode, ...sets]) => ({ exId, mode, sets: sets.map(([w, r, d, g]) => ({ w, r, d, g })) })) });

test('starts at zero and follows one thing up', () => assert.deepEqual(pct(trend([e(0, 'a', 100), e(7, 'a', 110), e(14, 'a', 121)])), [0, 10, 21]));
test('an easy day doesn’t pull it down, but a month of them does', () => assert.deepEqual(pct(trend([e(0, 'a', 100), e(7, 'a', 120), e(14, 'a', 60), e(30, 'a', 90), e(50, 'a', 90)])), [0, 20, 20, 20, -10]));
test('several things count equally, whatever their size', () => assert.deepEqual(pct(trend([e(0, 'a', 200), e(0, 'b', 10), e(7, 'a', 242), e(7, 'b', 10)])), [0, 10]));
test('starting or stopping an exercise doesn’t move the line', () => {
  assert.deepEqual(pct(trend([e(0, 'a', 100), e(7, 'a', 150), e(14, 'b', 20), e(21, 'a', 150)])), [0, 50, 50, 50]);
  assert.deepEqual(pct(trend([e(0, 'a', 100), e(0, 'b', 100), e(7, 'a', 121), e(200, 'a', 121)])), [0, 10, 10]);
});
test('one point a day, any order, nothing from nothing', () => {
  assert.equal(trend([e(3, 'a', 5), { t: at(3, 20), key: 'a', v: 6 }, e(1, 'a', 5)]).length, 2);
  for (const bad of [[], [e(0, 'a', 0)], [e(0, 'a', NaN)], [e(0, 'a', null)]]) assert.deepEqual(trend(bad), []);
});
test('strength reads weights, endurance reads reps and holds, and they don’t mix', () => {
  const l = [ses(0, ['bench', 'weight', [60, 8], [60, 5]], ['pushup', 'reps', [null, 10]], ['plank', 'time', [null, 30]]), ses(7, ['bench', 'weight', [66, 8]], ['pushup', 'reps', [null, 20]], ['plank', 'time', [null, 30]])];
  assert.deepEqual(pct(strength(l)), [0, 10]); assert.deepEqual(pct(endurance(l)), [0, 41]);
  assert.deepEqual(strength([ses(0, ['bench', 'weight', [null, 8], [0, 9], [60, 0]])]), []); assert.deepEqual(strength([]), []);
});
test('5 km time: known runs', () => {
  assert.equal(fiveK(5000, 1500000), 1500000);
  const ten = fiveK(10000, 3000000); assert.ok(ten < 1500000 && ten > 1400000, 'the same pace for twice as far is better');
  assert.ok(fiveK(5000, 1500000, 2) < 1500000, 'uphill is harder'); assert.equal(fiveK(400, 60000), null); assert.equal(fiveK(undefined, 60000), null); assert.equal(fiveK(5000, 0), null);
});
test('cardio joins runs and treadmill runs, and keeps walking apart', () => {
  const anim = (id) => ({ treadmill: 'treadmill', 'tread-walk': 'treadwalk' })[id], runs = [{ t: at(0), m: 5000, ms: 1650000 }, { t: at(9), m: 5000, ms: 1500000 }];
  const a = cardioTrend({ runs, sessions: [] }, anim); assert.deepEqual(pct(a.points), [0, 10]); assert.equal(a.five, 1500000);
  const b = cardioTrend({ runs, sessions: [ses(10, ['treadmill', 'cardio', [null, 1375, 5000]])] }, anim); assert.deepEqual(pct(b.points), [0, 10, 20]); assert.equal(b.five, 1375000);
  const c = cardioTrend({ runs, sessions: [ses(10, ['tread-walk', 'cardio', [null, 3600, 5000]])] }, anim); assert.deepEqual(pct(c.points), [0, 10, 10]); assert.equal(c.five, 1500000);
  assert.deepEqual(cardioTrend({ runs: [], sessions: [ses(1, ['treadmill', 'cardio', [null, 600]])] }, anim), { points: [], five: null });
  const old = cardioTrend({ runs: [{ t: at(0), m: 5000, ms: 1200000 }, { t: at(99), m: 5000, ms: 1500000 }], sessions: [] }, anim); assert.equal(old.five, 1500000);
});

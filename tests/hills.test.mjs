import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addFix, climbs, newTrack, paceNow, profile, slope } from '../js/track.js';
import { sanitizeState } from '../js/store.js';
globalThis.window ??= globalThis; // pace.js is drawn in a page, but its sums aren't

const T = 1.8e12, at = (x) => ({ lat: 51.5, lon: -0.1 + x / (111195 * Math.cos((51.5 * Math.PI) / 180)) });
/** A run along a straight line: speed(metres so far) a second, height(metres so far). */
function run(m, speed, height, more = {}) { const t = newTrack(); for (let i = 0, x = 0; x <= m; i++, x += speed(x)) addFix(t, { ...at(x), acc: 5, t: T + i * 1000, ...(height && { alt: height(x), altAcc: 3 }), ...more }, i * 1000); return t; }
const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} should be within ${by} of ${b}`), hill = (x) => 50 + 15 * (1 - Math.cos((2 * Math.PI * x) / 2000));

test('a 30 m hill counts once up and once down', () => { const c = climbs(run(2000, () => 3, hill)); near(c.up, 30, 2); near(c.down, 30, 2); });
test('a steady climb has no way down, and a flat run climbs nothing', () => { const c = climbs(run(3000, () => 3, (x) => x * 0.03)); near(c.up, 90, 4); assert.equal(c.down, 0); assert.deepEqual(climbs(run(3000, () => 3, (x) => 40 + 2 * Math.sin(x / 90))), { up: 0, down: 0 }); });
test('the less sure the phone is of its height, the bigger a hill has to be', () => { const small = (x) => 50 + 4 * (1 - Math.cos((2 * Math.PI * x) / 1000)); assert.ok(climbs(run(3000, () => 3, small)).up > 15); assert.equal(climbs(run(3000, () => 3, small, { altAcc: 20 })).up, 0); });
test('no height, no hills', () => { for (const more of [{ alt: null }, { alt: 20, altAcc: -1 }, { alt: NaN }]) { const t = run(600, () => 3, null, more); assert.equal(climbs(t), null); assert.equal(slope(t.pts), null); assert.ok(!('h' in profile(t.pts))); near(t.m, 600, 15); } });
test('how steep it is now', () => { near(slope(run(600, () => 3, (x) => x * 0.06).pts), 6, 1); near(slope(run(600, () => 3, (x) => 100 - x * 0.05).pts), -5, 1); near(slope(run(600, () => 3, () => 9).pts), 0, 0.2); assert.equal(slope(run(40, () => 3, hill).pts), null); });
test('pace now follows the last half minute, not the average', () => {
  const t = run(1500, (x) => (x < 1000 ? 2.5 : 4)), end = t.pts.at(-1)[2]; near(paceNow(t.pts, end), 0.25, 0.01);
  assert.equal(paceNow(t.pts, end + 30), null, 'you’ve stopped'); assert.equal(paceNow([], 5), null); assert.equal(paceNow(run(20, () => 3).pts, 7), null, 'only just started');
});
test('the run is cut into equal parts with the right time and height', () => {
  const p = profile(run(3000, (x) => (x < 1500 ? 4 : 2.5), (x) => x * 0.02).pts); assert.equal(p.d, 100); assert.ok(p.s.length >= 29 && p.s.length <= 30); assert.equal(p.h.length, p.s.length + 1); near(p.s[5], 25, 2); near(p.s[25], 40, 2); near(p.h[20], 40, 2);
  assert.equal(profile(run(60, () => 3).pts), null); assert.equal(profile([]), null); assert.equal(profile(run(42000, () => 6).pts).d, 1000);
});
test('the saved pace and hills survive a reload, and damaged ones are dropped', () => {
  const r = (more) => sanitizeState({ runs: [{ id: 'r', t: T, m: 3000, ms: 9e5, ...more }] }).runs[0], prof = { d: 100, s: [30, 31, 29], h: [0, 1, 2.5, 2] };
  assert.deepEqual(r({ prof, up: 12, down: 9 }).prof, prof); assert.deepEqual([r({ up: 12.4, down: 9 }).up, r({ up: 5 }).down], [12, 0]); assert.ok(!('prof' in r({ prof: { d: 100, s: [30, 'x'] } }))); assert.ok(!('h' in r({ prof: { ...prof, h: [1] } }).prof)); for (const p of [null, 5, {}, { d: 1, s: 'no' }]) assert.ok(!('prof' in r({ prof: p }))); assert.ok(!('up' in r({ up: '9' })));
  const t = run(300, () => 3, hill), s = sanitizeState({ active: { type: 'run', startedAt: T, pausedMs: 0, track: { ...t, seen: T + 5 } } }).active.track; assert.deepEqual(s.pts, t.pts); assert.equal(s.seen, T + 5); near(s.sure, 3, 0.1);
  assert.deepEqual(sanitizeState({ active: { type: 'run', startedAt: T, track: { m: 5, pts: [[1, 2, 3, 4], [1, 2, 3, 'x']] } } }).active.track.pts, [[1, 2, 3, 4, null]], 'a run started before this version carries on');
});

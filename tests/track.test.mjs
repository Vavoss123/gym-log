import test from 'node:test';
import assert from 'node:assert/strict';
import { addFix, between, isRoute, lift, newTrack, packRoute, readRoute, splits } from '../js/track.js';
import { sanitizeState } from '../js/store.js';

const at = (x, y = 0) => ({ lat: 51.5 + y / 111195, lon: -0.1 + x / (111195 * Math.cos((51.5 * Math.PI) / 180)) }), T = 1.8e12;
/** Runs along path(second) → [x, y] in metres. */
const run = (path, secs, { acc = 5, track = newTrack(), from = 0 } = {}) => { for (let i = from; i <= from + secs; i++) addFix(track, { ...at(...path(i)), acc, t: T + i * 1000 }, i * 1000); return track; };
const close = (a, b, pct) => assert.ok(Math.abs(a - b) <= (b * pct) / 100, `${a} should be within ${pct}% of ${b}`);

test('a known distance', () => { close(between({ lat: 51.5, lon: 0 }, { lat: 52.5, lon: 0 }), 111195, 0.1); close(between(at(0), at(300, 400)), 500, 0.1); });
test('a straight 3 km, and a 400 m track', () => {
  close(run((i) => [3 * i, 0], 1000).m, 3000, 1);
  close(run((i) => [63.7 * Math.cos((3 * i) / 63.7), 63.7 * Math.sin((3 * i) / 63.7)], 1334).m, 4000, 2);
});
test('fast running in a poor signal still counts in full', () => close(run((i) => [6 * i, 0], 1000, { acc: 20 }).m, 6000, 2));
test('standing still doesn’t count', () => { let s = 3; const u = () => (s = (s * 16807) % 2147483647) / 2147483647 - 0.5; assert.ok(run(() => [6 * u(), 6 * u()], 600).m < 15); });
test('vague, broken and out-of-order readings are ignored', () => {
  const t = run((i) => [3 * i, 0], 100), m = t.m, ok = { ...at(310), acc: 5, t: T + 101000 };
  for (const bad of [{ acc: 80 }, { acc: NaN }, { lat: undefined }, { lat: 95 }, { lon: 200 }, { acc: -1 }, { t: T }, { t: undefined }]) assert.equal(addFix(t, { ...ok, ...bad }, 101000), false);
  assert.equal(t.m, m); assert.equal(addFix(t, ok, 101000), true);
  assert.equal(addFix(newTrack(), { ...ok, acc: 30 }, 0), false, 'the first reading has to be a good one');
});
test('one wild jump is ignored', () => { const t = newTrack(); for (let i = 0; i <= 600; i++) addFix(t, { ...at(i === 300 ? 5000 : 3 * i), acc: 5, t: T + i * 1000 }, i * 1000); close(t.m, 1800, 2); });
test('a wrong start is corrected without counting the jump', () => { const t = newTrack(); addFix(t, { ...at(-900), acc: 10, t: T }, 0); run((i) => [3 * i, 0], 600, { track: t, from: 1 }); close(t.m, 1800, 3); });
test('a pause isn’t counted, and a gap with the app closed is joined up', () => {
  const t = run((i) => [3 * i, 0], 300); lift(t); run((i) => [3 * i + 2000, 0], 300, { track: t, from: 301 }); close(t.m, 1800, 2);
  const g = run((i) => [3 * i, 0], 300); run((i) => [3 * i, 0], 300, { track: g, from: 600 }); close(g.m, 2700, 2);
});
test('times for each km and mile', () => {
  const s = splits(run((i) => [i <= 500 ? 2 * i : 1000 + 4 * (i - 500), 0], 1000).pts);
  assert.equal(s.km.length, 2 + (s.km.length > 2)); close(s.km[0], 500, 2); close(s.km[1], 250, 3); assert.equal(s.mi.length, 1);
  assert.deepEqual(splits([]), { km: [], mi: [] }); assert.deepEqual(splits([[51, 0, 0, 0]]), { km: [], mi: [] });
});
test('a route packs small and reads back', () => {
  const t = run((i) => [300 * Math.cos(i / 100), 200 * Math.sin(i / 50)], 1800), s = packRoute(t.pts), l = readRoute(s);
  assert.ok(isRoute(s) && s.length < 2000, String(s.length)); assert.ok(between({ lat: l[0][0], lon: l[0][1] }, { lat: t.pts[0][0], lon: t.pts[0][1] }) < 2);
  const far = run((i) => [3 * i + 20 * Math.sin(i / 7), 40 * Math.sin(i / 11)], 15000); assert.ok(readRoute(packRoute(far.pts)).length <= 400);
  assert.equal(packRoute([]), ''); assert.equal(packRoute([[1, 2, 3, 4]]), '');
  for (const bad of ['', 'ab', 7, null, '<b>x</b>', 'x'.repeat(9000), 'é'.repeat(9)]) assert.equal(isRoute(bad), false);
  assert.ok(readRoute('~~~~').length <= 1);
});
test('a run being measured, a goal and saved routes survive a reload, tidied', () => {
  const t = run((i) => [3 * i, 0], 400), s = sanitizeState(JSON.parse(JSON.stringify({ prefs: { goal: 5000 }, active: { type: 'run', startedAt: T, goal: 5000, track: t }, runs: [{ id: 'r', t: 5, ms: 9e5, m: 3000, route: packRoute(t.pts), splits: { km: [300, 'x', -4], mi: [480] } }, { id: 'q', t: 5, ms: 9e5, m: 3000, place: 'treadmill', route: '????', splits: { km: [1] } }, { id: 'p', t: 5, ms: 9e5, m: 3000, route: '<svg>', splits: 4 }] })));
  assert.equal(s.prefs.goal, 5000); assert.equal(s.active.goal, 5000); assert.equal(s.active.track.m, t.m);
  const before = s.active.track.m; run((i) => [3 * i, 0], 100, { track: s.active.track, from: 430 }); close(s.active.track.m - before, 390, 5);
  assert.deepEqual(s.runs[0].splits, { km: [300], mi: [480] }); assert.ok(s.runs[0].route); assert.deepEqual(Object.keys(s.runs[1]), ['id', 't', 'ms', 'm', 'kcal', 'place']); assert.deepEqual(Object.keys(s.runs[2]), ['id', 't', 'ms', 'm', 'kcal']);
  for (const track of [7, {}, { pts: 'x', m: 'y', at: 4 }, { pts: [[1, 2], [1, 2, 3, null], [999, 0, 0, 0]], at: { lat: 'a' } }]) { const a = sanitizeState({ active: { type: 'run', startedAt: T, track, goal: -5 } }).active; assert.ok(!('goal' in a)); run((i) => [3 * i, 0], 50, { track: a.track ?? newTrack() }); }
  assert.ok(!('track' in sanitizeState({ active: { type: 'run', place: 'treadmill', startedAt: T, track: t, goal: 5000 } }).active));
});

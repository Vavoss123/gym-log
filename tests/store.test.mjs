import test from 'node:test';
import assert from 'node:assert/strict';
import { KEY, load, save, sanitizeState, safeUrl, latestKg } from '../js/store.js';
import { EXERCISES, starterWorkouts } from '../js/data.js';
import { ANIMS, ANIM_NAMES, figure, joints } from '../js/figures.js';
const mem = (o = {}) => ({ getItem: (k) => o[k] ?? null, setItem: (k, v) => { o[k] = v; }, o });

test('first run gets starter workouts that use real exercises and animations', () => {
  const { state } = load(mem());
  assert.equal(state.workouts.length, 6);
  for (const w of starterWorkouts()) for (const i of w.items) assert.ok(EXERCISES.some((e) => e.id === i.exId), i.exId);
  for (const e of EXERCISES) assert.ok(ANIMS.includes(e.anim), e.id);
});
test('deleting every workout sticks', () => assert.equal(sanitizeState({ workouts: [] }).workouts.length, 0));
test('damaged data is set aside', () => {
  const m = mem({ [KEY]: '{oops' });
  assert.equal(load(m).damaged, true); assert.equal(m.o[KEY + '.damaged'], '{oops');
});
test('an active workout with a running break survives a reload', () => {
  const s = sanitizeState({});
  s.active = { type: 'workout', name: 'Push', effort: 'hard', startedAt: 1000, pausedAt: null, pausedMs: 5, cd: { kind: 'break', endsAt: 9000, total: 60000, ei: 0, si: 0 }, items: [{ exId: 'bench', id: 'bench', name: 'Bench press', anim: 'bench', mode: 'weight', rest: 60, target: 8, video: '', sets: [{ w: 60, r: 8, done: true }, { w: null, r: null, done: false }] }] };
  const m = mem(); save(m, s);
  assert.deepEqual(load(m).state.active, s.active);
});
test('a full disk is reported', () => assert.equal(save({ setItem() { throw new Error('quota'); } }, {}), false));
test('hostile backup is cleaned', () => {
  const s = sanitizeState({ weights: [{ id: '"><img>', t: 1, kg: '<b>' }, { id: '"><img>', t: 1, kg: 80 }], runs: [{ t: 1, m: 0, ms: 0 }], workouts: [{ name: 'x', items: [{ exId: 'nope' }] }], units: 7, active: { type: 'zzz' } });
  assert.equal(s.weights.length, 1); assert.match(s.weights[0].id, /^\w+$/); assert.equal(s.runs.length, 0); assert.equal(s.workouts[0].items.length, 0); assert.equal(s.active, null);
});
test('video links: web addresses only', () => {
  assert.equal(safeUrl('youtube.com/watch?v=1'), 'https://youtube.com/watch?v=1');
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'nonsense', '']) assert.equal(safeUrl(bad), '');
});
test('latest weight is by date, not by entry order', () => assert.equal(latestKg({ weights: [{ t: 5, kg: 80 }, { t: 1, kg: 90 }] }), 80));
test('every figure stays in frame and above the floor', () => {
  for (const a of ANIMS) {
    assert.ok(ANIM_NAMES[a], a);
    assert.ok(!figure(a).includes('NaN'), a);
    assert.ok(!figure(a, { still: true }).includes('<animate'));
    for (const k of [0, 0.25, 0.5, 0.75, 1]) for (const [n, [x, y]] of Object.entries(joints(a, k))) assert.ok(x > 8 && x < 112 && y > -9 && y < 95, `${a} ${n} at ${k}: ${x.toFixed(1)},${y.toFixed(1)}`);
  }
});

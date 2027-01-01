import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/muscles.js';
import { bodyMap } from '../js/bodymap.js';
import { EXERCISES, LIB } from '../js/data.js';
import { ANIMS } from '../js/figures.js';

const exOf = (id) => EXERCISES.find((e) => e.id === id), sets = (n, r = 8) => Array.from({ length: n }, () => ({ w: 50, r }));
const did = (t, ...items) => ({ t, items: items.map(([exId, n, r]) => ({ exId, name: exOf(exId)?.name ?? 'Gone', sets: sets(n, r) })) });

test('every figure and exercise works real muscles, and every muscle is drawn and trainable', () => {
  for (const a of ANIMS) assert.equal(Object.keys(M.worksOf({ anim: a })).length > 0, !M.STRETCHES.has(a), a);
  const all = EXERCISES.flatMap((e) => Object.entries(M.worksOf(e)));
  for (const [m, n] of all) { assert.ok(M.MUSCLES[m], m); assert.ok(n === 1 || n === 0.5); }
  const svg = bodyMap(Object.fromEntries(M.IDS.map((m) => [m, 0])), { pick: true });
  for (const m of M.IDS) { assert.ok(svg.includes(`data-id="${m}"`), m); assert.ok(all.some(([x]) => x === m), m); }
});
test('sets count fully for the muscle doing the work and half for helpers', () => {
  const t = M.tally({ sessions: [did(100, ['bench', 4], ['pushdown', 3]), did(50, ['bench', 2])] }, exOf);
  assert.equal(t.chest.sets, 6); assert.equal(t.triceps.sets, 6); assert.equal(t.shoulders.sets, 3); assert.equal(t.quads.sets, 0);
  assert.deepEqual({ ...t.triceps.by }, { 'Bench press': 3, 'Triceps pushdown': 3 }); assert.equal(t.chest.last, 100); assert.equal(t.quads.last, null);
  assert.equal(M.tally({ sessions: [did(100, ['bench', 4]), did(50, ['bench', 2])] }, exOf, 60).chest.sets, 4, 'only since the given time');
});
test('runs and treadmill time count by the minute, and deleted exercises are ignored', () => {
  const t = M.tally({ sessions: [did(1, ['treadmill', 1, 1200], ['gone', 5])], runs: [{ t: 2, ms: 1800000, m: 5000 }] }, exOf);
  assert.equal(t.calves.sets, 5); assert.equal(t.quads.sets, 2.5); assert.equal(t.chest.sets, 0); assert.equal(t.calves.by.Runs, 3);
});
test('heat rises to the weekly target', () => {
  const heat = (n) => M.weekHeat(M.tally({ sessions: [did(1, ['bench', n])] }, exOf)).chest;
  assert.deepEqual([0, 1, 4, 7, 9, 10, 20].map(heat), [0, 1, 2, 3, 3, 4, 4]);
});
test('score: nothing is 0, full targets are 100, and one muscle can’t carry the rest', () => {
  const none = M.tally({}, exOf); assert.equal(M.weekScore(none), 0); assert.equal(M.balance(none), 0); assert.deepEqual(new Set(Object.values(M.setHeat(none))), new Set([0]));
  const full = Object.fromEntries(M.IDS.map((m) => [m, { sets: M.MUSCLES[m].target }])); assert.equal(M.weekScore(full), 100); assert.equal(M.balance(full), 100);
  assert.ok(M.weekScore(M.tally({ sessions: [did(1, ['leg-ext', 200])] }, exOf)) <= 8); assert.ok(M.balance(M.tally({ sessions: [did(1, ['leg-ext', 200])] }, exOf)) <= 8);
  const ppl = M.weekScore(M.planned([...LIB['s-push'].items, ...LIB['s-pull'].items, ...LIB['s-legs'].items], exOf)); assert.ok(ppl >= 70 && ppl < 95, String(ppl));
});
test('a workout’s muscles are known before it’s done, coldest come first', () => {
  const t = M.planned(LIB['s-push'].items, exOf); assert.equal(t.chest.sets, 6); assert.deepEqual(M.coldest(t).reverse().slice(0, 4), ['shoulders', 'triceps', 'chest', 'traps']); assert.equal(M.setHeat(t).shoulders, 4); assert.equal(M.setHeat(t).traps, 2);
  assert.equal(M.planned([{ exId: 'treadmill', sets: 1, reps: 600 }], exOf).calves.sets, 1);
});
test('an exercise can have any name', () => {
  for (const name of ['constructor', '__proto__', 'toString']) assert.deepEqual(Object.entries(M.tally({ sessions: [{ t: 1, items: [{ exId: 'x', name, sets: [{}, {}] }] }] }, () => ({ anim: 'press' })).shoulders.by), [[name, 2]]);
});

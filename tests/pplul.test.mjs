import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demo, EXERCISES, LIB, othersFor, PLANS } from '../js/data.js';
import { cleanItem } from '../js/store.js';
import { clipFrom } from '../js/video.js';

const plan = PLANS.find((p) => p.id === 'tpl-pplul'), items = (d) => LIB[`p-pplul-${d}`].items, one = (d, id) => items(d).find((i) => i.exId === id), mode = (id) => EXERCISES.find((e) => e.id === id)?.mode;
const all = plan.days.flatMap(({ wid }) => LIB[wid].items.flatMap((i) => [i, ...othersFor(wid, i.exId)]));

test('five days in order, with a rest day after legs', () => {
  assert.deepEqual(plan.days.map((d) => [d.dow, LIB[d.wid].name]), [[0, 'Push'], [1, 'Pull'], [2, 'Legs'], [4, 'Upper'], [5, 'Lower']]);
  assert.deepEqual(['push', 'pull', 'legs', 'upper', 'lower'].map((d) => items(d).length), [9, 9, 9, 10, 8]);
  for (const d of plan.days) { const ids = LIB[d.wid].items.map((i) => i.exId); assert.equal(new Set(ids).size, ids.length, d.wid); assert.equal(ids.at(-1), 'ab-machine'); }
});
test('the weights are the ones from the split, counting both sides', () => {
  const w = (d, list) => assert.deepEqual(list.map(([id]) => [id, one(d, id)?.weight]), list);
  w('push', [['incline-press', 20], ['pec-deck', 45], ['shoulder-machine', 18], ['lat-machine', 18], ['pushdown', 18], ['cable-tri-ext', 10.2], ['assist-dip', undefined], ['wrist-curl', 6], ['ab-machine', 45]]);
  w('pull', [['pulldown', 34.3], ['machine-row', 36], ['cable-row', 39], ['rev-pec-deck', 27.3], ['preacher', 27], ['hammer', 10], ['wrist-curl', 6], ['wrist-ext', 4], ['ab-machine', 45]]);
  w('legs', [['leg-press', 100], ['calf-press', 110], ['leg-ext', 79], ['lying-curl', 36], ['abductor', 59], ['adductor', 45], ['hyperext', 15], ['wall-sit', undefined], ['ab-machine', 45]]);
  w('upper', [['incline-press', 20], ['pec-deck', 45], ['pulldown', 34.3], ['cable-row', 39], ['pushdown', 18], ['preacher', 27], ['lat-machine', 18], ['hammer', 10], ['dip-machine', 45], ['ab-machine', 45]]);
  w('lower', [['leg-press', 100], ['calf-press', 110], ['leg-ext', 79], ['lying-curl', 36], ['abductor', 59], ['adductor', 45], ['hyperext', 15], ['ab-machine', 45]]);
});
test('each “or” can be swapped there and back, with its own weight', () => {
  const others = (d, id) => othersFor(`p-pplul-${d}`, id).map((i) => [i.exId, i.weight]);
  assert.deepEqual(others('push', 'shoulder-machine'), [['db-press', 10]]); assert.deepEqual(others('push', 'db-press'), [['shoulder-machine', 18]]);
  assert.deepEqual(others('push', 'assist-dip'), [['dip-machine', 45]]); assert.deepEqual(others('pull', 'wrist-ext'), [['rev-cable-curl', undefined]]);
  assert.deepEqual(others('pull', 'rev-cable-curl').map(([id]) => id), ['wrist-curl', 'wrist-ext']);
  assert.deepEqual(others('upper', 'cable-row'), [['machine-row', 36], ['t-bar', 20]]); assert.deepEqual(others('upper', 't-bar'), [['cable-row', 39], ['machine-row', 36]]);
  assert.deepEqual(others('legs', 'leg-press'), [['hack-squat', 20]]); assert.deepEqual(others('lower', 'hyperext'), [['rdl', undefined]]);
  assert.deepEqual(others('push', 'ab-machine'), []);
});
test('everything is saved as it is, and has a video that plays in the app', () => {
  for (const i of all) {
    assert.ok(mode(i.exId), i.exId); assert.ok(clipFrom(demo(i.exId)?.url, i.exId), `${i.exId} has no video`);
    assert.deepEqual(cleanItem(i), { weight: null, ...i }); assert.ok(!i.weight || mode(i.exId) === 'weight', i.exId);
    assert.ok(!i.note || /[.]$/.test(i.note), i.note);
  }
});

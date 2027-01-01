import test from 'node:test';
import assert from 'node:assert/strict';
import { draftBox } from '../js/drafts.js';

const mem = (o = {}) => ({ o, getItem: (k) => o[k] ?? null, setItem(k, v) { o[k] = v; } });
const saved = { a: { id: 'a', name: 'A', items: [{ exId: 'x' }, { exId: 'y' }] }, b: { id: 'b', name: 'B', items: [] } };
const box = (m, gone = []) => draftBox(m, 'workouts', (id) => saved[id], (d) => { d.items = d.items.filter((i) => !gone.includes(i.exId)); });

test('looking at something doesn’t count as changing it', () => {
  const m = mem(), b = box(m); b.open('a'); b.keep();
  assert.deepEqual(b.unsaved(), []); assert.equal(b.of('a'), null); assert.equal(Object.keys(JSON.parse(m.o['gym.v1.edits.workouts'])).length, 0);
  assert.equal(b.open('nope'), null);
});
test('each one keeps its own changes, and they survive closing the app', () => {
  const m = mem(), b = box(m); b.open('a').name = 'A2'; b.keep(); b.open('b').name = 'B2'; b.keep();
  const n = b.add({ id: 'n', isNew: true, name: '', items: [] }); assert.equal(b.started(), n); assert.equal(b.open('n'), n); n.name = 'New'; b.keep();
  const again = box(m); assert.equal(again.open('a').name, 'A2'); assert.equal(again.open('b').name, 'B2'); assert.equal(again.started().name, 'New');
  assert.equal(saved.a.name, 'A'); again.drop('a'); assert.equal(again.open('a').name, 'A'); again.clear(); assert.deepEqual(box(m).unsaved(), []);
});
test('exercises deleted since are taken out, and nonsense is ignored', () => {
  const m = mem(), b = box(m); b.open('a').name = 'A2'; b.keep();
  assert.deepEqual(box(m, ['x']).open('a').items, [{ exId: 'y' }]);
  for (const bad of ['{oops', 'null', '5', '{"a":5}', '{"a":{"d":{"id":"a"}}}', '{"a":{"d":{"id":"b","items":[]}}}']) assert.deepEqual(box(mem({ 'gym.v1.edits.workouts': bad })).unsaved(), []);
  assert.doesNotThrow(() => box({ getItem() { throw Error('blocked'); }, setItem() { throw Error('blocked'); } }).keep());
});

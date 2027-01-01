import test from 'node:test';
import assert from 'node:assert/strict';
import { codeFrom, decodeWorkout, encodeWorkout } from '../js/share.js';
import { EXERCISES } from '../js/data.js';
const mine = { id: 'mine', name: 'Sled push 💪', anim: 'run', mode: 'time' };
const find = (id) => [...EXERCISES, mine].find((e) => e.id === id);
const w = { id: 'a', name: 'Día de pierna', effort: 'hard', color: 3, video: 'https://youtu.be/abc', items: [{ exId: 'squat', sets: 4, reps: 6, rest: 180, weight: 100, video: '' }, { exId: 'mine', sets: 2, reps: 30, rest: 60, video: 'https://youtu.be/x' }] };
const raw = (o) => btoa(JSON.stringify(o));

test('a workout survives the trip, custom exercise included', () => {
  const code = encodeWorkout(w, find);
  assert.match(code, /^[\w-]+$/);
  const d = decodeWorkout(codeFrom(`Try this! https://x.test/app/#w=${code}`));
  assert.equal(d.workout.name, w.name); assert.equal(d.workout.effort, 'hard'); assert.equal(d.workout.color, 3); assert.equal(d.workout.video, w.video);
  assert.equal(d.exercises[0].name, mine.name); assert.equal(d.workout.items[1].exId, d.exercises[0].id);
  assert.deepEqual(d.workout.items[0], { ...w.items[0], weight: null }); // your weights stay private
});
test('links made before colours existed still open', () => {
  const d = decodeWorkout(raw([1, 'Legs', 'hard', 0, [['squat', 4, 6, 180, 0]]]));
  assert.equal(d.workout.name, 'Legs'); assert.ok(d.workout.color >= 0 && d.workout.color <= 4);
});
test('bad links give null', () => {
  for (const bad of ['', '!!!', 'abcd', raw({}), raw([2, 'x', 'hard', 0, []]), raw([1, 'x', 'hard', 0, [5]]), 'a'.repeat(70000), encodeWorkout(w, find).slice(0, 50)]) assert.equal(decodeWorkout(bad), null);
  assert.equal(codeFrom('hello'), null);
});
test('hostile values are tamed', () => {
  const d = decodeWorkout(raw([1, 'x'.repeat(999), 'constructor', 'javascript:alert(1)', [['squat', 1e9, '<b>', -5, 'javascript:1']]]));
  assert.equal(d.workout.name.length, 60); assert.equal(d.workout.effort, 'moderate'); assert.equal(d.workout.video, '');
  assert.deepEqual(d.workout.items[0], { exId: 'squat', sets: 20, reps: 10, rest: 0, weight: null, video: '' });
});
test('your notes stay out of shared links', () => {
  const code = encodeWorkout({ ...w, note: 'My knee hurts', items: w.items.map((i) => ({ ...i, note: 'Seat 4' })) }, find);
  const d = decodeWorkout(code); assert.ok(!('note' in d.workout)); assert.ok(d.workout.items.every((i) => !('note' in i)));
});

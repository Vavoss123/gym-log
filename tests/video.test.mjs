import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PARTS_IDS, clipFrom, seconds, videoId, withPart } from '../js/video.js';
import { EXERCISES, LIB, demo, madeBy } from '../js/data.js';
import { safeUrl } from '../js/store.js';

const V = 'dQw4w9WgXcQ';
test('finds the video in every kind of YouTube link', () => {
  for (const u of [`https://www.youtube.com/watch?v=${V}`, `https://m.youtube.com/watch?app=desktop&v=${V}&t=5s`, `https://youtu.be/${V}?si=abc`, `https://youtube.com/shorts/${V}?feature=share`, `https://www.youtube.com/embed/${V}`, `https://www.youtube.com/live/${V}`, `https://www.youtube-nocookie.com/embed/${V}`]) assert.equal(videoId(u), V, u);
  for (const u of ['', null, undefined, 'hello', 'https://vimeo.com/123', `https://youtube.com.evil.test/watch?v=${V}`, `https://evil.test/?u=youtube.com/watch?v=${V}`, 'https://www.youtube.com/watch?v=short', 'https://www.youtube.com/@name', 'https://www.youtube.com/playlist?list=PL1234567890', `https://youtu.be/${V}"onload="x`, `https://notyoutu.be/${V}`]) assert.equal(videoId(u), null, String(u));
});
test('reads the part from a link', () => {
  const part = (q) => { const { from, to } = clipFrom(`https://youtu.be/${V}${q}`); return [from, to]; };
  assert.deepEqual(part(''), [0, null]);
  assert.deepEqual(part('?t=90'), [90, null]);
  assert.deepEqual(part('?t=1m30s&end=120'), [90, 120]);
  assert.deepEqual(part('?t=1h2m3s'), [3723, null]);
  assert.deepEqual(part('?start=10&end=40'), [10, 40]);
  assert.deepEqual(part('?end=40'), [0, 40]);
  assert.deepEqual(part('#t=12'), [12, null]);
  assert.deepEqual(part('?t=50&end=20'), [50, null], 'an end before the start is ignored');
  assert.deepEqual(part('?t=-5&end=x'), [0, null]);
  assert.ok(part('?t=99999999999')[0] <= 43200);
});
test('a chosen part survives saving, and can be chosen again', () => {
  for (const u of [`https://youtu.be/${V}?si=abc&t=7`, `https://www.youtube.com/shorts/${V}`, `https://www.youtube.com/watch?v=${V}&list=PL1&start=3#t=4`]) {
    const a = withPart(u, 20, 50), b = withPart(a, 0, null);
    assert.equal(safeUrl(a), a);
    assert.deepEqual([clipFrom(a).id, clipFrom(a).from, clipFrom(a).to, clipFrom(a).tall], [V, 20, 50, u.includes('shorts')]);
    assert.deepEqual([clipFrom(b).from, clipFrom(b).to], [0, null]);
  }
});
test('typed times', () => {
  assert.deepEqual(['1:05', '1.05', '65', ' 0:09 ', '1:02:03', '90:00'].map(seconds), [65, 65, 65, 9, 3723, 5400]);
  assert.deepEqual(['', 'abc', '1:75', '1:99:00', '-4', '1:2:3:4', '1e3'].map(seconds), [null, null, null, null, null, null, null]);
});
test('every built-in part belongs to a video the app uses, and is a sensible length', () => {
  const used = new Map();
  for (const e of EXERCISES) if (demo(e.id)) used.set(videoId(demo(e.id).url), e.id);
  for (const w of Object.values(LIB)) for (const i of w.items) if (i.video) used.set(videoId(i.video), i.exId);
  for (const id of PARTS_IDS) {
    assert.ok(used.has(id), `${id} isn’t used`);
    const { from, to } = clipFrom(`https://youtu.be/${id}`, used.get(id)), n = to - from;
    assert.ok(to > from && ((n >= 15 && n <= 45) || n > 200), `${id} plays ${n} seconds`);
  }
  for (const e of EXERCISES) if (demo(e.id)) assert.ok(clipFrom(demo(e.id).url, e.id), e.id);
});
test('a shared video can show a different part for each exercise, and your own times win', () => {
  const url = demo('wrist-iso').url;
  assert.equal(demo('wrist-flex-hold').url, url);
  assert.notEqual(clipFrom(url, 'wrist-iso').from, clipFrom(url, 'wrist-flex-hold').from);
  assert.equal(clipFrom(withPart(url, 5, 9), 'wrist-flex-hold').from, 5);
  assert.equal(clipFrom(withPart(demo('chest-press').url, 0, null), 'chest-press').from, 0);
  assert.equal(madeBy(withPart(demo('chest-press').url, 5, 9)), 'PureGym');
  assert.equal(madeBy('https://vimeo.com/1'), null);
  for (const x of ['__proto__', 'constructor', undefined]) assert.equal(clipFrom(`https://youtu.be/${V}`, x).from, 0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { demo, EXERCISES, LIB, madeBy, othersFor, PLANS } from '../js/data.js';
import { LEON_WEEKS, leonWeek, phaseAt, PHASES } from '../js/leon.js';
import { cleanMusic, musicApp } from '../js/music.js';
import { cleanItem, sanitizeState } from '../js/store.js';
import { decodeWorkout, encodeWorkout } from '../js/share.js';

const plans = PLANS.filter((p) => p.notes), day = (id, week) => leonWeek(LIB[id].items, week), one = (l, exId, n = 0) => l.filter((i) => i.exId === exId)[n], findEx = (id) => EXERCISES.find((e) => e.id === id);

test('both versions have five days, and a video for everything but walking', () => {
  assert.equal(plans.length, 2);
  for (const p of plans) {
    assert.deepEqual(p.days.map((d) => d.dow), [0, 1, 2, 3, 4]); assert.equal(p.weeks, 12); assert.ok(PLANS.some((x) => x.id === p.other[0]));
    for (const d of p.days) for (const i of LIB[d.wid].items) { assert.ok(findEx(i.exId), i.exId); if (i.exId !== 'walk') assert.ok(i.video ? madeBy(i.video) : demo(i.exId), i.exId); assert.ok(!i.low || i.low < i.reps, i.exId); assert.deepEqual(cleanItem(i), { weight: null, ...i }); }
  }
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length);
});
test('the personal plans and the ones made from a guide are link only, and the others are listed', () => {
  assert.deepEqual(PLANS.filter((p) => p.linkOnly).map((p) => p.id), ['tpl-toning', 'tpl-leon', 'tpl-leon-home', 'tpl-pplul']);
  assert.ok(PLANS.some((p) => !p.linkOnly));
});
test('the weeks follow on from each other', () => {
  for (let w = 1; w <= LEON_WEEKS; w++) assert.equal(PHASES.filter((p) => w >= p.from && w <= p.to).length, 1, String(w));
  assert.equal(phaseAt(0), null); assert.equal(phaseAt(13), null);
});
test('runs change with the weeks', () => {
  const shape = (w) => { const l = day('p-leon-mon', w), s = one(l, 'standing-start'); return [s.sets, s.note, one(l, 'jog', 1).reps, one(l, 'fast-run')?.sets, one(l, 'walk', 1)?.reps, one(day('p-leon-thu', w), 'jog').reps]; };
  assert.deepEqual(shape(1), [4, '10 m each.', 300, 4, 480, 1200]);
  assert.deepEqual(shape(3), [5, '10 m each.', 300, 4, 480, 1500]);
  assert.deepEqual(shape(6), [4, '15 m each.', 300, 5, 300, 1500]);
  assert.deepEqual(shape(7), [3, '10 m each.', 900, undefined, undefined, 900]);
  assert.deepEqual(shape(11), [4, '20 m each.', 300, 5, 300, 1500]);
  assert.deepEqual(shape(12), [4, '10 m each.', 900, undefined, undefined, 1200]);
  for (const w of [1, 5, 9]) { const l = day('p-leon-mon', w), run = one(l, 'jog', 1).reps + one(l, 'fast-run').sets * 180 + one(l, 'walk', 1).reps; assert.equal(run, 1500, 'always 25 minutes'); }
});
test('week 7 has about 40% fewer sets, and other weeks have them all', () => {
  const sets = (w) => LIB && ['tue', 'wed', 'fri'].flatMap((d) => day('p-leon-' + d, w)).filter((i) => i.sets > 1 || i.rest).reduce((n, i) => n + i.sets, 0);
  for (const w of [1, 4, 6, 8, 12]) assert.equal(sets(w), sets(1));
  assert.ok(sets(7) / sets(1) > 0.55 && sets(7) / sets(1) < 0.65, String(sets(7) / sets(1)));
  assert.equal(LIB['p-leon-tue'].items[1].sets, 3, 'the saved workout is left alone');
});
test('your own changes to the runs are kept', () => {
  const mine = structuredClone(LIB['p-leon-mon'].items); one(mine, 'fast-run').sets = 6; one(mine, 'standing-start').sets = 2;
  const l = leonWeek(mine, 12); assert.equal(one(l, 'fast-run').sets, 6); assert.equal(one(l, 'standing-start').sets, 2); assert.equal(one(l, 'walk', 1).reps, 480);
  assert.deepEqual(leonWeek([], 7), []); assert.deepEqual(leonWeek(mine, 99), mine);
});
test('each gym exercise can be swapped for its home one and back', () => {
  for (const d of plans[0].days) LIB[d.wid].items.forEach((i, n) => { const home = LIB[d.wid + '-home'].items[n]; if (home.exId === i.exId) return; assert.ok(othersFor(d.wid, i.exId).some((o) => o.exId === home.exId && o.sets === home.sets && o.reps === home.reps)); assert.ok(othersFor(d.wid + '-home', home.exId).some((o) => o.exId === i.exId)); });
  assert.deepEqual(othersFor('p-tone-cardio', 'cross-trainer').map((x) => x.exId), ['stairs']);
  assert.deepEqual(othersFor('s-push', 'bench'), []); assert.deepEqual(othersFor('', undefined), []);
});
test('rep ranges are saved and shared, and odd ones are dropped', () => {
  assert.equal(cleanItem({ exId: 'a', reps: 12, low: 8 }).low, 8);
  for (const low of [12, 15, 0, -3, '8', NaN, null, undefined]) assert.ok(!('low' in cleanItem({ exId: 'a', reps: 12, low })), String(low));
  const back = decodeWorkout(encodeWorkout(LIB['p-leon-tue'], findEx)).workout.items; assert.equal(back[1].low, 5); assert.equal(back[1].reps, 7); assert.ok(!('low' in back[0]));
  const a = sanitizeState({ active: { type: 'workout', startedAt: 1, items: [{ exId: 'bench', name: 'x', target: 8, low: 6, sets: [{}] }] } }).active; assert.equal(a.items[0].low, 6);
});
test('playlist links are found in whatever was pasted', () => {
  const list = 'https://open.spotify.com/playlist/37i9dQZF1DX76Wlfdnj7AP';
  for (const t of [list, `  ${list} `, `Listen to this! ${list}`, 'open.spotify.com/playlist/37i9dQZF1DX76Wlfdnj7AP', 'spotify:playlist:37i9dQZF1DX76Wlfdnj7AP', list.replace('https', 'http')]) assert.equal(cleanMusic(t), list, t);
  for (const t of ['', 'my gym mix', 'javascript:alert(1)', 'file:///c:/x', 'https://', 'https://user:pw@open.spotify.com/x', 'https://x.com/' + 'a'.repeat(600), null, 5, {}]) assert.equal(cleanMusic(t), '', String(t).slice(0, 40));
});
test('a playlist opens in its own app, with the website to fall back on', () => {
  const s = 'https://open.spotify.com/playlist/abc?si=1';
  assert.deepEqual(musicApp(s), { name: 'Spotify', href: s });
  const a = musicApp(s, true).href; assert.ok(a.startsWith('intent://open.spotify.com/playlist/abc?si=1#Intent;scheme=https;package=com.spotify.music;')); assert.ok(a.includes(encodeURIComponent(s)));
  for (const [u, n] of [['https://music.youtube.com/playlist?list=x', 'YouTube Music'], ['https://youtu.be/x', 'YouTube'], ['https://music.apple.com/gb/playlist/x', 'Apple Music'], ['https://music.amazon.co.uk/playlists/x', 'Amazon Music'], ['https://spotify.link/x', 'Spotify'], ['https://open.spotify.com.evil.test/x', ''], ['https://example.com/x', '']]) assert.equal(musicApp(u).name, n, u);
  assert.equal(musicApp('https://example.com/x', true).href, 'https://example.com/x');
});
test('a plan keeps its playlist, and only a real link', () => {
  const plan = (music) => sanitizeState({ workouts: [], plans: [{ id: 'p', name: 'Mine', weeks: 4, days: [], music }] }).plans[0];
  assert.equal(plan('https://open.spotify.com/playlist/abc').music, 'https://open.spotify.com/playlist/abc');
  for (const m of ['javascript:alert(1)', 7, undefined]) assert.ok(!('music' in plan(m)));
});

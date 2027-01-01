import test from 'node:test';
import assert from 'node:assert/strict';
import { KEY, load, save, sanitizeState, safeUrl, latestKg } from '../js/store.js';
import { demo, EXERCISES, LIB, PLANS, starterWorkouts } from '../js/data.js';
import { ANIMS, ANIM_NAMES, benchPress, figure, joints } from '../js/figures.js';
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
  s.active = { type: 'workout', wid: 's-push', color: 0, name: 'Push', effort: 'hard', startedAt: 1000, pausedAt: null, pausedMs: 5, cd: { kind: 'break', endsAt: 9000, total: 60000, ei: 0, si: 0 }, items: [{ exId: 'bench', id: 'bench', name: 'Bench press', anim: 'bench', mode: 'weight', rest: 60, target: 8, targetW: 62.5, video: '', sets: [{ w: 60, r: 8, done: true }, { w: null, r: null, done: false }] }] };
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

test('every figure ends where it starts, so it repeats without a jump', () => {
  for (const a of ANIMS) for (const [, v] of figure(a).replace(/<path class="prop".*?<\/path>/g, '').matchAll(/values="([^"]+)"/g)) { const f = v.split(';'); if (f.length > 2) assert.equal(f[0], f.at(-1), a); }
});
test('built-in videos are YouTube links, and every exercise in the beginner plan has one', () => {
  for (const e of EXERCISES) { const d = demo(e.id); if (d) { assert.match(d.url, /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/); assert.ok(d.by); } }
  for (const d of PLANS.find((p) => p.id === 'tpl-toning').days) for (const i of LIB[d.wid].items) assert.ok(demo(i.exId), i.exId);
  for (const odd of ['constructor', '__proto__', 'mine']) assert.equal(demo(odd), null);
});
const PRESSES = [['flat bar', {}], ['flat dumbbells', { small: 1 }], ['incline bar', { back: 38 }], ['incline dumbbells', { back: 38, small: 1 }]];
const gap = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const bend = (p, s) => { const u = gap(p['sh' + s], p['elbow' + s]), f = gap(p['elbow' + s], p['hand' + s]), r = gap(p['sh' + s], p['hand' + s]); return (Math.acos((u * u + f * f - r * r) / (2 * u * f)) * 180) / Math.PI; };
// Up the body from the hips (0) to the shoulders (30), and out from the back.
const onBody = (p, at) => { const t = gap(p.sh, p.hp) / 30, up = p.sh.map((v, i) => (i < 2 ? (v - p.hp[i]) / 30 / t : 0)), d = at.map((v, i) => v - p.hip[i]); return [d[0] * up[0] + d[1] * up[1], d[0] * up[1] - d[1] * up[0]]; };
test('a bench press bends at the elbows, which go out to the sides', () => {
  for (const [name, how] of PRESSES) for (const s of ['', '2']) {
    const top = benchPress(0, how), low = benchPress(1, how);
    assert.ok(bend(top, s) > 165, `${name}: arms straight at the top, ${bend(top, s)}`); assert.ok(bend(low, s) < 95, `${name}: well bent at the bottom, ${bend(low, s)}`);
    assert.ok(Math.abs(low['elbow' + s][2]) > Math.abs(top['elbow' + s][2]) + 5, `${name}: elbows out`); assert.ok(low['elbow' + s][1] < low['hand' + s][1] - 10, `${name}: with the weight above them`);
    let was = 181; for (let k = 0; k <= 1.001; k += 0.05) { const p = benchPress(k, how), b = bend(p, s); assert.ok(b < was + 1, `${name}: never straightens on the way down`); was = b; assert.ok(Math.abs(gap(p['sh' + s], p['elbow' + s]) - 14) < 0.01 && Math.abs(gap(p['elbow' + s], p['hand' + s]) - 13) < 0.01, `${name}: arms keep their length`); }
  }
});
test('a bench press comes down to the chest, not the belly, and no further', () => {
  // The chest is 7.2 thick at the shoulder, and the bar itself about 2.
  for (const [name, how] of PRESSES) for (let k = 0; k <= 1.001; k += 0.05) { const p = benchPress(k, how), [up, out] = onBody(p, p.hand); assert.ok(up > 22, `${name} at ${k.toFixed(2)}: ${up.toFixed(1)} up the body`); assert.ok(Math.abs(out) > 9, `${name} at ${k.toFixed(2)}: ${out.toFixed(1)} out`); if (k > 0.99) assert.ok(Math.abs(out) < 11, `${name}: reaches the chest`); }
});

test('the reps you aimed for and your usual break are kept, tidied', () => {
  const one = (goal, rest) => { const s = sanitizeState({ sessions: [{ id: 's', t: 5, items: [{ exId: 'bench', mode: 'weight', goal, sets: [{ w: 60, r: 8 }] }] }], prefs: { rest } }); return [s.sessions[0].items[0].goal, s.prefs.rest]; };
  assert.deepEqual(one(8, 180), [8, 180]); assert.deepEqual(one('8', 'long'), [undefined, undefined]); assert.deepEqual(one(-4, 0), [1, 0]); assert.deepEqual(one(NaN, 9999), [undefined, 900]);
});

test('data saved by the first version keeps working', () => {
  const old = { workouts: [{ id: 's-legs', name: 'Legs', effort: 'hard', video: '', items: [{ exId: 'squat', sets: 4, reps: 6, rest: 180, video: '' }] }], sessions: [{ id: 'a', t: 5, name: 'Legs', ms: 1, kcal: 1, items: [] }] };
  const s = sanitizeState(old);
  assert.equal(s.workouts[0].color, 2); assert.deepEqual([s.plans, s.running, s.picks, s.skips, s.extras], [[], [], {}, [], []]);
  assert.equal(s.sessions.length, 1); assert.deepEqual(s.prefs, { notify: false, lead: 60 });
});
test('plans drop sessions whose workout is gone and bad values', () => {
  const s = sanitizeState({ plans: [{ id: 'p', name: '', weeks: 999, days: [{ dow: 2, wid: 's-push', time: '25:00' }, { dow: 2, wid: 'run', time: '07:30' }, { dow: 0, wid: 'run', time: '07:30' }, { dow: 1, wid: 'gone', time: '07:30' }] }], schedule: { planId: 'p', start: '2027-02-31' }, skips: ['x', '2027-01-04'], extras: [{ date: '2027-01-04', time: '9', wid: 'run' }] });
  assert.deepEqual(s.plans[0], { id: 'p', name: 'My plan', weeks: 52, days: [{ dow: 0, time: '07:30', wid: 'run' }, { dow: 2, time: '18:00', wid: 's-push' }] });
  assert.deepEqual(s.running, []); assert.deepEqual(s.skips, ['2027-01-04']); assert.equal(s.extras.length, 0);
});
test('notes and treadmill details survive a reload, tidied', () => {
  const s = sanitizeState({
    workouts: [{ id: 'w', name: 'A', note: '  Warm up first\nthen go ', items: [{ exId: 'treadmill', sets: 1, reps: 5400, rest: 0, note: 'Fan on' }, { exId: 'bench', sets: 3, reps: 8, rest: 60, note: '   ' }] }],
    sessions: [{ id: 's', t: 5, name: 'A', note: 'x'.repeat(5000), items: [{ exId: 'treadmill', name: 'Treadmill run', mode: 'cardio', sets: [{ w: null, r: 600, d: 1500, g: 2.5 }, { w: null, r: 60, d: 'far', g: 900 }] }] }],
    runs: [{ id: 'r', t: 5, ms: 1000, m: 100, place: 'treadmill', incline: 99, note: 'Easy' }, { id: 'q', t: 5, ms: 1000, m: 100, place: 'moon', incline: 3, note: 7 }],
    prefs: { place: 'treadmill' },
  });
  assert.equal(s.workouts[0].note, 'Warm up first\nthen go'); assert.equal(s.workouts[0].items[0].note, 'Fan on'); assert.equal(s.workouts[0].items[0].reps, 5400); assert.ok(!('note' in s.workouts[0].items[1]));
  assert.equal(s.sessions[0].note.length, 1000); assert.deepEqual(s.sessions[0].items[0].sets, [{ w: null, r: 600, d: 1500, g: 2.5 }, { w: null, r: 60, g: 40 }]);
  assert.deepEqual(s.runs, [{ id: 'r', t: 5, ms: 1000, m: 100, kcal: null, place: 'treadmill', incline: 40, note: 'Easy' }, { id: 'q', t: 5, ms: 1000, m: 100, kcal: null }]);
  assert.equal(s.prefs.place, 'treadmill'); assert.deepEqual(sanitizeState(JSON.parse(JSON.stringify(s))), s);
});
test('a single running plan from older data carries on; running plans and choices are tidied', () => {
  const day = [{ dow: 0, time: '18:00', wid: 'run' }], plans = [{ id: 'a', name: 'A', weeks: 4, days: day }, { id: 'b', name: 'B', weeks: 4, days: day }];
  const old = sanitizeState({ plans, schedule: { planId: 'a', start: '2027-01-04', from: '2027-01-11' } });
  assert.deepEqual(old.running, [{ planId: 'a', start: '2027-01-04', from: '2027-01-11' }]); assert.equal('schedule' in old, false);
  const s = sanitizeState({ plans, running: [{ planId: 'a', start: '2027-01-04' }, { planId: 'a', start: '2027-02-01' }, { planId: 'gone', start: '2027-01-04' }, { planId: 'b', start: 'soon' }], picks: { '2027-01-04': 'a', '2027-01-11': 'b', nonsense: 'a' } });
  assert.deepEqual(s.running, [{ planId: 'a', start: '2027-01-04' }]); assert.deepEqual(s.picks, { '2027-01-04': 'a' });
  assert.deepEqual(sanitizeState({ plans, running: 'x', picks: 7 }).running, []);
});
test('broken runs and workouts in progress from a file are repaired or left out', () => {
  const s = sanitizeState({ runs: [{ t: 1, ms: '5', m: 5 }, { t: 1, ms: 1000, m: 5 }], active: { type: 'workout', startedAt: 1, items: [{ exId: 'no good!', sets: [] }] } });
  assert.equal(s.runs.length, 1); assert.equal(s.active.items[0].id, s.active.items[0].exId); assert.equal(s.active.items[0].sets.length, 1);
});

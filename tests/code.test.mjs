import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { fromCode, toCode } from '../js/code.js';
import { EXERCISES, LIB, PLANS } from '../js/data.js';
import { decodePlan, decodeWorkout, encodePlan, encodeWorkout } from '../js/share.js';

const findEx = (id) => EXERCISES.find((e) => e.id === id), pplul = PLANS.find((p) => p.id === 'tpl-pplul');
const mine = { ...pplul, name: 'My split 💪', days: pplul.days.map((d) => ({ ...d, wid: 'my' + d.wid })) }, ws = pplul.days.map((d) => ({ ...structuredClone(LIB[d.wid]), id: 'my' + d.wid }));
const packed = encodePlan(mine, ws, findEx), plan = await toCode('p', packed), one = encodeWorkout(LIB['s-push'], findEx), workout = await toCode('w', one);

test('a plan and a workout go into a code and come back the same', async () => {
  assert.deepEqual(await fromCode(plan), { kind: 'p', packed }); assert.deepEqual(await fromCode(workout), { kind: 'w', packed: one });
  const p = decodePlan((await fromCode(plan)).packed); assert.equal(p.name, 'My split 💪'); assert.equal(p.workouts.length, 5);
  assert.equal(decodeWorkout((await fromCode(workout)).packed).workout.items.length, 5);
});
test('codes are only letters and numbers, and much shorter than the link was', () => {
  for (const c of [plan, workout]) assert.match(c, /^GYM(PLAN|WORKOUT)[0-9A-Za-z]+$/);
  assert.ok(plan.length < 600, String(plan.length)); assert.ok(plan.length < packed.length / 3); assert.ok(workout.length < 180, String(workout.length));
});
test('every length of data survives', async () => {
  for (let n = 0; n < 40; n++) { const b = Buffer.from(Array.from({ length: n }, (_, i) => (i * 97 + n * 31) % 256)).toString('base64url'); assert.deepEqual(await fromCode(await toCode('w', b)), { kind: 'w', packed: b }, String(n)); }
  const high = Buffer.alloc(33, 255).toString('base64url'); assert.equal((await fromCode(await toCode('p', high))).packed, high);
});
test('found inside a whole message, and when an app breaks the line', async () => {
  const wrapped = plan.replace(/.{60}/g, '$&\n');
  for (const t of [`My plan: a gym plan for you. Tap “Add with a code” and paste this in:\n\n${plan}`, `${plan} enjoy it`, `${plan}.`, wrapped, `Here\r\n${wrapped}\r\nSee you Monday`, `GYMPLAN is the one: ${plan}`]) assert.equal((await fromCode(t))?.packed, packed, t.slice(0, 40));
});
test('a code with any letter missing, changed or swapped is refused', async () => {
  for (let i = 10; i < plan.length; i += 7) {
    assert.equal(await fromCode(plan.slice(0, i) + plan.slice(i + 1)), null, `missing ${i}`);
    assert.equal(await fromCode(plan.slice(0, i) + (plan[i] === 'a' ? 'b' : 'a') + plan.slice(i + 1)), null, `changed ${i}`);
    assert.equal(await fromCode(plan.slice(0, i)), null, `cut at ${i}`);
  }
  for (const t of ['', 'hello', 'GYMPLAN', 'GYMPLAN hello there', 'GYMWORKOUT' + 'z'.repeat(500), 'gymplan' + plan.slice(7), null, undefined, 5, {}]) assert.equal(await fromCode(t), null, String(t).slice(0, 30));
});
test('a tiny code that unpacks to something huge is stopped', async () => {
  const bomb = deflateSync(Buffer.alloc(50_000_000)), t = Date.now(), ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', LONG = [0, 2, 3, 5, 6, 7, 9, 10, 11];
  let code = 'GYMPLAN'; for (let i = 0; i < bomb.length; i += 8) { const part = bomb.subarray(i, i + 8); let n = 0n, s = ''; for (const b of part) n = n * 256n + BigInt(b); for (let k = LONG[part.length]; k > 0; k--) { s = ABC[Number(n % 62n)] + s; n /= 62n; } code += s; }
  assert.equal(await fromCode(code), null); assert.ok(Date.now() - t < 3000, `${Date.now() - t} ms`);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { watchUpdates } from '../js/update.js';

/** A stand-in for the browser's offline copy. `controller` is the copy this screen was opened from. */
function setup(controller, { fails = false } = {}) {
  const sw = new EventTarget(), t = { now: 0, asked: 0, told: 0 };
  sw.controller = controller;
  sw.register = async (file) => { t.file = file; return { update: async () => { t.asked++; if (fails) throw new TypeError('offline'); } }; };
  t.arrive = () => { sw.controller = {}; sw.dispatchEvent(new Event('controllerchange')); };
  t.look = watchUpdates(sw, () => t.told++, () => t.now);
  return t;
}
const settle = () => new Promise((r) => setTimeout(r));

test('a newer version is announced, and the first copy is not', async () => {
  const old = setup({}); old.arrive(); assert.equal(old.told, 1); assert.equal(old.file, 'sw.js');
  const first = setup(null); first.arrive(); assert.equal(first.told, 0, 'installing for the first time');
  first.arrive(); assert.equal(first.told, 1, 'a real update while the same screen is still open');
});
test('it asks for a newer version at most once a minute', async () => {
  const t = setup({}); await settle();
  t.look(); assert.equal(t.asked, 0, 'opening the app has just checked');
  t.now = 6e4; t.look(); t.look(); assert.equal(t.asked, 1);
  t.now = 119e3; t.look(); assert.equal(t.asked, 1); t.now = 12e4; t.look(); assert.equal(t.asked, 2);
});
test('asking before it is ready, or with no connection, does nothing bad', async () => {
  const early = setup({}); early.now = 9e5; early.look(); assert.equal(early.asked, 0);
  const off = setup({}, { fails: true }); await settle(); off.now = 6e4; off.look(); await settle(); assert.equal(off.asked, 1); assert.equal(off.told, 0);
});

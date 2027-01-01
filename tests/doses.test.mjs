import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aheadOf, amountText, countOn, dropSupp, dueNow, saveSupp, tickDose } from '../js/doses.js';
import { googleUrl, toIcs } from '../js/schedule.js';
import { sanitizeState } from '../js/store.js';

const at = (d, h, m = 0) => new Date(2027, 0, d, h, m).getTime(), D = '2027-01-01';
const make = () => sanitizeState({ supps: [{ id: 'cre', name: 'Creatine', amount: 5, unit: 'g', times: ['08:00'], url: 'example.com/creatine' }, { id: 'vit', name: 'Vitamin D', amount: 1, unit: '', times: ['20:00', '08:00'] }] });

test('amounts read naturally', () => {
  assert.equal(amountText({ amount: 5, unit: 'g' }), '5 g'); assert.equal(amountText({ amount: 1, unit: '' }, 3), '3'); assert.equal(amountText({ amount: 0.1, unit: 'ml' }, 3), '0.3 ml'); assert.equal(amountText({ amount: 2, unit: 'capsules' }, 2), '4 capsules');
  assert.equal(amountText({ amount: 1, unit: 'capsule' }, 3), '3 capsules'); assert.equal(amountText({ amount: 1, unit: 'Scoops' }), '1 Scoop'); assert.equal(amountText({ amount: 2, unit: 'puffs' }), '2 puffs');
});
test('ticking counts up, and a second tap takes it back', () => {
  const s = make(), v = s.supps[1];
  assert.deepEqual(countOn(s, D, v), { done: 0, of: 2 });
  assert.equal(tickDose(s, D, 'vit', '20:00'), true); assert.equal(tickDose(s, D, 'vit', '08:00'), true); assert.deepEqual(countOn(s, D, v), { done: 2, of: 2 }); assert.deepEqual(countOn(s, '2027-01-02', v), { done: 0, of: 2 }, 'a new day starts again');
  tickDose(s, D, 'vit', '08:00'); assert.equal(tickDose(s, D, 'vit', '20:00'), false); assert.deepEqual(s.taken, {}, 'nothing left behind');
});
test('changing a time keeps what you’ve ticked today', () => {
  const s = make(); tickDose(s, D, 'vit', '08:00');
  saveSupp(s, { ...s.supps[1], times: ['08:30', '20:00'] }, D); assert.deepEqual(countOn(s, D, s.supps[1]), { done: 1, of: 2 }); assert.deepEqual(s.taken[D].vit, ['08:30']);
  saveSupp(s, { ...s.supps[1], times: ['08:30', '14:00', '20:00'] }, D); assert.deepEqual(countOn(s, D, s.supps[1]), { done: 1, of: 3 });
  assert.equal(s.supps.length, 2); dropSupp(s, 'vit'); assert.deepEqual([s.supps.length, s.taken], [1, {}]);
});
test('reminders: one alert for things due together, none for what’s taken or switched off', () => {
  const s = make(); let l = aheadOf(s, at(1, 7), 4);
  assert.deepEqual(l.map((x) => x.at), [at(1, 8), at(1, 20), at(2, 8), at(2, 20)]); assert.equal(l[0].title, 'Time for Creatine, Vitamin D'); assert.equal(l[0].text, 'Take Creatine: 5 g, Vitamin D: 1, then tick it off.'); assert.equal(l[1].title, 'Time for Vitamin D');
  tickDose(s, D, 'cre', '08:00'); assert.equal(aheadOf(s, at(1, 7), 1)[0].title, 'Time for Vitamin D'); tickDose(s, D, 'vit', '08:00'); assert.equal(aheadOf(s, at(1, 7), 1)[0].at, at(1, 20));
  s.supps[1].quiet = true; assert.equal(aheadOf(s, at(1, 7), 1)[0].at, at(2, 8)); s.supps[0].quiet = true; assert.deepEqual(aheadOf(s, at(1, 7)), []);
  assert.equal(aheadOf(make(), at(1, 7)).length, 32, 'never more than a phone will hold');
});
test('a reminder that came due a moment ago is caught, an old one isn’t', () => {
  const s = make(); assert.equal(dueNow(s, at(1, 7, 59)), null); assert.equal(dueNow(s, at(1, 8)).id, `${D} 08:00`); assert.ok(dueNow(s, at(1, 8, 29))); assert.equal(dueNow(s, at(1, 8, 30)), null);
  tickDose(s, D, 'cre', '08:00'); assert.equal(dueNow(s, at(1, 8, 5)).title, 'Time for Vitamin D'); tickDose(s, D, 'vit', '08:00'); assert.equal(dueNow(s, at(1, 8, 5)), null);
});
test('damaged or hostile saved data is tidied', () => {
  const s = sanitizeState({ supps: [{ id: 'a', name: ' <b>X</b> ', amount: -3, unit: 7, times: ['25:00', '09:00', '09:00'], url: 'javascript:alert(1)' }, { id: 'a', name: 'Twice' }, null, { name: 'No times', amount: 'lots', times: 'noon' }], taken: { '2027-01-01': { a: ['09:00', '09:00', 'x'], gone: ['08:00'] }, 'not a day': { a: ['09:00'] }, '2027-01-02': 5, '2027-01-03': { a: 'x' } } });
  assert.equal(s.supps.length, 2); assert.deepEqual(s.supps[0], { id: 'a', name: '<b>X</b>', amount: 0.01, unit: '', times: ['09:00'], url: '' }); assert.deepEqual([s.supps[1].amount, s.supps[1].times], [1, ['08:00']]); assert.deepEqual(s.taken, { '2027-01-01': { a: ['09:00'] } });
  assert.deepEqual([sanitizeState({}).supps, sanitizeState({}).taken], [[], {}]); assert.deepEqual(sanitizeState(JSON.parse(JSON.stringify(s))).supps, s.supps);
});
test('the calendar copy repeats every day', () => {
  const e = { uid: 'dose-0800', title: 'Take Creatine (5 g)', first: D, time: '08:00', mins: 10, dows: [0, 1, 2, 3, 4, 5, 6], until: '2028-01-01', skips: [] };
  const ics = toIcs({ series: [e], singles: [] }, { lead: 0, now: new Date(), url: 'https://x.y/' }).replace(/\r\n /g, ''); assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR,SA,SU;UNTIL=20280101T235900/); assert.match(ics, /TRIGGER:-PT0M/); assert.match(googleUrl(e, { tz: 'Europe/London' }), /BYDAY%3DMO%2CTU/);
});

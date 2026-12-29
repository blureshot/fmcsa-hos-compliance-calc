'use strict';
const test = require('node:test');
const assert = require('node:assert');
const h = require('../src/hos.js');

test('fresh start after 10 hours off', () => {
  const s = h.status({ driving: 0, window: 0, history: [0, 0, 0, 0, 0, 0, 0] });
  assert.ok(s.ok);
  assert.strictEqual(s.drivingLeft, 11);
  assert.strictEqual(s.windowLeft, 14);
  assert.strictEqual(s.breakDueIn, 8);
  assert.strictEqual(s.cycleLeft, 70);
  assert.deepStrictEqual(h.nextStop(s), { hours: 8, reason: 'break' });
});

test('window is the limit', () => {
  const s = h.status({ driving: 6, window: 12, sinceBreak: 2, history: [7, 7, 7, 7, 7, 7, 7] });
  assert.strictEqual(s.windowLeft, 2);
  assert.strictEqual(s.canDriveToday, 2);
  assert.strictEqual(s.limitedBy, 'window');
});

test('70/8 rolling total and hours back tomorrow', () => {
  const s = h.status({ driving: 5, window: 6, history: [10, 11, 9, 12, 8, 10, 9] });
  assert.strictEqual(s.cycleUsed, 75);
  assert.strictEqual(s.cycleLeft, 0);
  assert.strictEqual(s.cycleGainTomorrow, 10);
  assert.strictEqual(s.limitedBy, 'cycle');
  assert.ok(s.violations.some((v) => /70-hour/.test(v)));
});

test('60/7 uses only the last 6 previous days', () => {
  const s = h.status({ driving: 2, window: 3, cycle: '60/7', history: [14, 9, 9, 9, 9, 9, 9] });
  assert.strictEqual(s.cycleUsed, 57);
  assert.strictEqual(s.cycleLeft, 3);
  assert.strictEqual(s.canDriveToday, 3);
});

test('34-hour restart clears the period', () => {
  const s = h.status({ driving: 0, window: 0, history: [12, 12, 12, 12, 12, 10], offDuty: 34 });
  assert.strictEqual(s.restarted, true);
  assert.strictEqual(s.cycleLeft, 70);
  const n = h.status({ driving: 0, window: 0, history: [12, 12, 12, 12, 12, 10, 0], offDuty: 33.5 });
  assert.strictEqual(n.restarted, false);
  assert.strictEqual(n.cycleLeft, 0);
});

test('30-minute break required after 8 hours of driving', () => {
  const s = h.status({ driving: 8, window: 9, sinceBreak: 8, history: [] });
  assert.strictEqual(s.breakRequiredNow, true);
  assert.deepStrictEqual(h.nextStop(s), { hours: 0, reason: 'break' });
  const v = h.status({ driving: 9, window: 10, sinceBreak: 8.5 });
  assert.ok(v.violations.some((x) => /30-minute break/.test(x)));
});

test('adverse conditions add 2 hours to 11 and 14', () => {
  const s = h.status({ driving: 11, window: 13, sinceBreak: 3, adverse: true });
  assert.strictEqual(s.limits.driving, 13);
  assert.strictEqual(s.limits.window, 16);
  assert.strictEqual(s.drivingLeft, 2);
  assert.strictEqual(s.violations.length, 0);
});

test('driving over 11 hours is a violation', () => {
  const s = h.status({ driving: 11.5, window: 12, sinceBreak: 3 });
  assert.ok(s.violations.some((x) => /Driving limit of 11 hours exceeded by 0h 30m/.test(x)));
});

test('invalid input', () => {
  assert.ok(!h.status({ driving: 5, window: 4 }).ok);
  assert.ok(!h.status({ driving: 2, window: 3, sinceBreak: 3 }).ok);
  assert.ok(!h.status({ driving: 1, window: 1, cycle: '80/8' }).ok);
  assert.ok(!h.status({ driving: 1, window: 1, history: [25] }).ok);
});

test('hm formatting and list parsing', () => {
  assert.strictEqual(h.hm(8.5), '8h 30m');
  assert.strictEqual(h.hm(0.25), '0h 15m');
  assert.deepStrictEqual(h.parseList('10, 11 9;12'), [10, 11, 9, 12]);
});

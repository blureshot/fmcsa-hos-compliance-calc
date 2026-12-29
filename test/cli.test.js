'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { execFileSync, spawnSync } = require('node:child_process');
const path = require('node:path');
const bin = path.join(__dirname, '..', 'bin', 'hos-calc.js');

test('cli status', () => {
  const r = spawnSync(process.execPath, [bin, '--drive', '6', '--window', '8.5', '--since-break', '6', '--days', '9,10,8,11,9,10,8']);
  assert.strictEqual(r.status, 3);
  const out = r.stdout.toString();
  assert.match(out, /Driving left \(11h\): 5h 00m/);
  assert.match(out, /Window left \(14h\): 5h 30m/);
  assert.match(out, /30-minute break due in: 2h 00m/);
  assert.match(out, /70\/8 used: 73h 30m, left: 0h 00m, back tomorrow: 9h 00m/);
  assert.match(out, /VIOLATION: 70-hour/);
});

test('cli exit codes', () => {
  assert.strictEqual(spawnSync(process.execPath, [bin, '--drive', '2', '--window', '3']).status, 0);
  assert.strictEqual(spawnSync(process.execPath, [bin, '--drive', '12', '--window', '13', '--since-break', '3']).status, 3);
  assert.strictEqual(spawnSync(process.execPath, [bin, '--drive', '5', '--window', '4']).status, 1);
});

test('cli json', () => {
  const j = JSON.parse(execFileSync(process.execPath, [bin, '--drive', '0', '--window', '0', '--json']).toString());
  assert.deepStrictEqual(j.nextStop, { hours: 8, reason: 'break' });
});

#!/usr/bin/env node
'use strict';
const h = require('../src/hos.js');
const HELP = `hos-calc: FMCSA Hours of Service, property-carrying (11h driving, 14h window, 30-minute break after 8h, 60/7 or 70/8, 34h restart)

Usage:
  hos-calc --drive H --window H [--since-break H] [--today H] [--cycle 70/8|60/7] [--days h1,h2,...] [--off H] [--adverse] [--json]

Options:
  --drive        hours driven since the last 10 hours off duty
  --window       hours since coming on duty after the last 10 hours off (14-hour window)
  --since-break  hours driven since the last 30-minute interruption (default = --drive)
  --today        on-duty hours today, driving + on duty not driving (default = --window)
  --cycle        70/8 (default) or 60/7
  --days         on-duty hours of previous days, oldest first (7 days for 70/8, 6 for 60/7)
  --off          current consecutive off-duty hours (34 or more = restart)
  --adverse      adverse driving conditions exception (+2h to 11 and 14)
  --json         print JSON

Times are decimal hours (8.5 = 8h 30m). Exit code 3 if the input shows a violation.`;

function parse(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (!k.startsWith('--')) continue;
    const key = k.slice(2), nx = argv[i + 1];
    if (nx === undefined || nx.startsWith('--')) a[key] = true; else { a[key] = nx; i++; }
  }
  return a;
}

function main(argv) {
  const a = parse(argv);
  if (a.help || argv.length === 0) { console.log(HELP); return 0; }
  const s = h.status({ driving: a.drive, window: a.window, sinceBreak: a['since-break'], today: a.today, cycle: a.cycle, history: a.days, offDuty: a.off, adverse: !!a.adverse });
  if (a.json) { console.log(JSON.stringify(Object.assign({}, s, { nextStop: h.nextStop(s) }), null, 2)); return s.ok ? (s.violations.length ? 3 : 0) : 1; }
  if (!s.ok) { s.errors.forEach((e) => console.error('error: ' + e)); return 1; }
  const n = h.nextStop(s);
  console.log(`Driving left (${s.limits.driving}h): ${h.hm(s.drivingLeft)}`);
  console.log(`Window left (${s.limits.window}h): ${h.hm(s.windowLeft)}`);
  console.log(`30-minute break due in: ${s.breakRequiredNow ? 'now' : h.hm(s.breakDueIn)}`);
  console.log(`${s.cycle} used: ${h.hm(s.cycleUsed)}, left: ${h.hm(s.cycleLeft)}${s.cycleGainTomorrow ? `, back tomorrow: ${h.hm(s.cycleGainTomorrow)}` : ''}`);
  console.log(`Can still drive today: ${h.hm(s.canDriveToday)} (limited by ${s.limitedBy})`);
  console.log(`Next mandatory stop in: ${h.hm(n.hours)} (${n.reason})`);
  s.violations.forEach((v) => console.log('VIOLATION: ' + v));
  s.notes.forEach((v) => console.log('note: ' + v));
  return s.violations.length ? 3 : 0;
}
if (require.main === module) process.exitCode = main(process.argv.slice(2));
module.exports = { main, parse };

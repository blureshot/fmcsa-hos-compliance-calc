/* FMCSA Hours of Service for property-carrying drivers (49 CFR 395.3). No dependencies, Node and browser. */
(function (root) {
  'use strict';
  var RULES = {
    driving: 11,        // max driving after 10 consecutive hours off duty
    window: 14,         // driving not allowed after the 14th hour since coming on duty
    breakAfter: 8,      // 30-minute break required after 8 cumulative hours of driving
    breakMinutes: 30,
    offDutyReset: 10,   // consecutive hours off duty that start a new 11/14
    restart: 34,        // consecutive hours off duty that restart the 60/70-hour period
    adverse: 2,         // adverse driving conditions extend 11 and 14 by up to 2 hours
    cycles: { '60/7': { hours: 60, days: 7 }, '70/8': { hours: 70, days: 8 } }
  };

  function num(v, d) {
    if (v === undefined || v === null || v === '') return d === undefined ? NaN : d;
    return typeof v === 'number' ? v : Number(String(v).trim());
  }
  function hm(h) {
    if (!isFinite(h)) return '-';
    var m = Math.round(h * 60), s = m < 0 ? '-' : '';
    m = Math.abs(m);
    return s + Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm';
  }
  function parseList(v) {
    if (Array.isArray(v)) return v.map(Number);
    if (v === undefined || v === null || String(v).trim() === '') return [];
    return String(v).split(/[\s,;]+/).filter(Boolean).map(Number);
  }

  /* input:
     driving     hours driven since the last 10 hours off
     window      hours elapsed since coming on duty after the last 10 hours off
     sinceBreak  hours driven since the last 30-minute interruption
     cycle       '70/8' (default) or '60/7'
     history     on-duty hours of previous days, oldest first (most recent last)
     today       on-duty hours today so far (driving + on duty not driving)
     adverse     true if the adverse driving conditions exception applies
     offDuty     hours of the current consecutive off-duty period (34 or more = restart) */
  function status(input) {
    var i = input || {}, errors = [], notes = [];
    var cyc = RULES.cycles[i.cycle || '70/8'];
    if (!cyc) errors.push('cycle must be 60/7 or 70/8');
    var driving = num(i.driving, 0), win = num(i.window, 0), since = num(i.sinceBreak, driving);
    var today = num(i.today, win), hist = parseList(i.history), off = num(i.offDuty, 0);
    [['driving', driving], ['window', win], ['sinceBreak', since], ['today', today], ['offDuty', off]].forEach(function (p) {
      if (!(p[1] >= 0)) errors.push(p[0] + ' must be a number 0 or greater');
    });
    hist.forEach(function (h, k) { if (!(h >= 0 && h <= 24)) errors.push('history day ' + (k + 1) + ' must be between 0 and 24 hours'); });
    if (today > 24) errors.push('today cannot exceed 24 hours');
    if (since > driving) errors.push('driving since the last break cannot exceed driving since the last 10 hours off');
    if (driving > win) errors.push('driving hours cannot exceed hours elapsed in the 14-hour window');
    if (errors.length) return { ok: false, errors: errors };

    var ext = i.adverse ? RULES.adverse : 0;
    var driveLim = RULES.driving + ext, winLim = RULES.window + ext;
    var restarted = off >= RULES.restart;
    var prev = restarted ? [] : hist.slice(-(cyc.days - 1));
    if (!restarted && hist.length < cyc.days - 1) notes.push('History has ' + hist.length + ' day(s); ' + (cyc.days - 1) + ' previous days are needed for the ' + (i.cycle || '70/8') + ' total. Missing days count as 0.');
    var used = prev.reduce(function (a, b) { return a + b; }, 0) + today;
    var cycleLeft = cyc.hours - used;
    var driveLeft = driveLim - driving, winLeft = winLim - win, breakIn = RULES.breakAfter - since;

    var violations = [];
    if (driveLeft < 0) violations.push('Driving limit of ' + driveLim + ' hours exceeded by ' + hm(-driveLeft));
    if (winLeft < 0 && driving > 0) violations.push('Past the ' + winLim + '-hour window by ' + hm(-winLeft) + ' (no driving allowed until 10 hours off)');
    if (breakIn < 0) violations.push('Drove ' + hm(since) + ' without a 30-minute break (limit 8 hours)');
    if (cycleLeft < 0) violations.push(cyc.hours + '-hour / ' + cyc.days + '-day limit exceeded by ' + hm(-cycleLeft));

    var canDrive = Math.max(0, Math.min(driveLeft, winLeft, cycleLeft));
    var m = Math.min(driveLeft, winLeft, cycleLeft);
    var limitedBy = m === cycleLeft ? 'cycle' : m === winLeft ? 'window' : 'driving';
    // Hours that drop out of the rolling total at the start of tomorrow (oldest day of the period).
    var dropTomorrow = restarted ? 0 : (prev.length === cyc.days - 1 ? prev[0] : 0);
    if (restarted) notes.push('Off duty ' + off + ' hours (34 or more): the ' + cyc.days + '-day period restarts, previous days are not counted.');
    if (i.adverse) notes.push('Adverse driving conditions: 11 and 14 hours extended by up to 2 hours.');

    return {
      ok: true, errors: [], notes: notes, violations: violations, cycle: i.cycle || '70/8',
      limits: { driving: driveLim, window: winLim, cycle: cyc.hours },
      drivingLeft: Math.max(0, driveLeft), windowLeft: Math.max(0, winLeft),
      breakDueIn: Math.max(0, breakIn), breakRequiredNow: breakIn <= 0 && driving > 0,
      cycleUsed: used, cycleLeft: Math.max(0, cycleLeft),
      canDriveToday: canDrive, limitedBy: limitedBy,
      cycleGainTomorrow: dropTomorrow, restarted: restarted
    };
  }

  /* Driving possible before the next mandatory stop: min(time left, time until the 30-minute break). */
  function nextStop(s) {
    if (!s.ok) return null;
    if (s.canDriveToday <= 0) return { hours: 0, reason: s.limitedBy };
    if (s.breakDueIn < s.canDriveToday) return { hours: s.breakDueIn, reason: 'break' };
    return { hours: s.canDriveToday, reason: s.limitedBy };
  }

  var api = { RULES: RULES, status: status, nextStop: nextStop, hm: hm, parseList: parseList };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.HosCalc = api;
})(this);

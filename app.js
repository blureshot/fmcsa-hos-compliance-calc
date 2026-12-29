(function () {
  'use strict';
  var h = window.HosCalc, $ = function (id) { return document.getElementById(id); };
  var REASON = { driving: '11-hour driving limit', window: '14-hour window', cycle: '60/70-hour limit', break: '30-minute break' };
  function run() {
    var s = h.status({ driving: $('drive').value, window: $('win').value, sinceBreak: $('since').value, today: $('today').value, cycle: $('cycle').value, history: $('days').value, offDuty: $('off').value, adverse: $('adv').checked });
    var msg = $('msg');
    if (!s.ok) {
      $('can').textContent = 'Check the input'; $('can').className = 'big bad';
      ['o-drive', 'o-win', 'o-break', 'o-cycle', 'o-gain', 'o-next'].forEach(function (id) { $(id).textContent = '-'; });
      msg.textContent = s.errors.join('. ') + '.'; msg.className = 'msg bad';
      return;
    }
    var n = h.nextStop(s);
    $('can').textContent = 'Can still drive today: ' + h.hm(s.canDriveToday) + ' (' + REASON[s.limitedBy] + ')';
    $('can').className = 'big ' + (s.violations.length ? 'bad' : s.canDriveToday > 0 ? 'good' : 'warn');
    $('o-drive').textContent = h.hm(s.drivingLeft) + ' of ' + s.limits.driving + 'h';
    $('o-win').textContent = h.hm(s.windowLeft) + ' of ' + s.limits.window + 'h';
    $('o-break').textContent = s.breakRequiredNow ? 'now' : h.hm(s.breakDueIn);
    $('o-cycle').textContent = h.hm(s.cycleUsed) + ' / ' + h.hm(s.cycleLeft) + ' (' + s.limits.cycle + 'h)';
    $('o-gain').textContent = h.hm(s.cycleGainTomorrow);
    $('o-next').textContent = h.hm(n.hours) + ' (' + REASON[n.reason] + ')';
    var lines = s.violations.map(function (v) { return 'Violation: ' + v + '.'; }).concat(s.notes);
    msg.textContent = lines.join(' '); msg.className = 'msg' + (s.violations.length ? ' bad' : '');
  }
  document.querySelectorAll('input,select').forEach(function (el) { el.addEventListener('input', run); el.addEventListener('change', run); });
  run();
})();

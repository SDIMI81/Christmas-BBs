/*
 * Xmas BBs — boot.
 * Normally reads the live votes from the scorecard (src/scorecard.js).
 *   #demo        made-up votes, all complete (plays the ceremony)
 *   #incomplete  made-up votes, some missing (shows the locked screen)
 * If the votes can't be reached (offline, or a preview that blocks the database), the demo is shown instead.
 * window.XMAS_BBS_DATA, if defined, is used as-is (see README.md).
 */
(function () {
  'use strict';
  var R = window.XmasResults, C = window.XmasCeremony;
  var mode = location.hash === '#incomplete' ? 'incomplete' : location.hash === '#demo' ? 'demo' : 'live';
  var liveFailed = false, poll = null, showing = null;

  function getData() {
    if (window.XMAS_BBS_DATA) return Promise.resolve(window.XMAS_BBS_DATA);
    if (mode !== 'live') return Promise.resolve(window.XmasDemo.generate({ complete: mode === 'demo' }));
    return window.XmasScorecard.load(8000).catch(function (e) {
      if (window.console) console.warn('Votes unreachable, showing demo data:', e && e.message);
      liveFailed = true;
      mode = 'demo';
      return window.XmasDemo.generate({ complete: true });
    });
  }

  function demoBar(data) {
    var bar = document.getElementById('demo-bar');
    if (!data.demo) { bar.hidden = true; return; }
    bar.hidden = false;
    bar.innerHTML = '<span></span>' +
      '<button type="button" data-m="demo">Votes complete</button>' +
      '<button type="button" data-m="incomplete">Votes incomplete</button>';
    bar.querySelector('span').textContent = liveFailed ? 'Demo data (live votes unreachable here)' : 'Demo data';
    Array.prototype.forEach.call(bar.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-m') === mode));
      b.addEventListener('click', function () {
        mode = b.getAttribute('data-m');
        try { history.replaceState(null, '', '#' + mode); } catch (e) {}
        boot();
      });
    });
  }

  function boot() {
    clearTimeout(poll);
    C.reset();
    C.showLoading();
    getData().then(function (data) {
      demoBar(data);
      var gate = R.checkCompletion(data);
      if (!gate.complete) {
        C.showLocked(gate, data);
        showing = 'locked';
        if (mode === 'live') poll = setTimeout(recheck, 30000);
        return;
      }
      showing = 'show';
      C.load(data, R.computeResults(data));
      C.showStart();
    });
  }

  // While locked, keep checking the live votes; open the moment the last juror finishes.
  function recheck() {
    window.XmasScorecard.load(8000).then(function (data) {
      if (showing !== 'locked') return;
      var gate = R.checkCompletion(data);
      if (gate.complete) boot();
      else { C.showLocked(gate, data); poll = setTimeout(recheck, 30000); }
    }, function () { poll = setTimeout(recheck, 30000); });
  }

  window.XmasMusic.setup();
  boot();
})();

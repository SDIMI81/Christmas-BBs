/*
 * Xmas BBs — reads the live votes from the Christmas Scorecard's database.
 * The settings below must match the "Settings" block at the top of the scorecard's index.html.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./demo-data.js'));
  else root.XmasScorecard = factory(root.XmasDemo);
})(typeof self !== 'undefined' ? self : this, function (Demo) {
  'use strict';

  // ---- Settings (same as the scorecard) ----
  var DB_URL = 'https://christmas-bbs-default-rtdb.europe-west1.firebasedatabase.app';
  var PATHS = { bb: 'scores', bt: 'bt' };   // votes/<initials>/<path>/d1 ... d25
  // The voters and the 25 days come from demo-data.js (Demo.VOTERS, Demo.DAYS), which mirrors the scorecard.
  // -------------------------------------------

  // Turn the database's votes object into the ceremony's data shape.
  function fromVotes(raw) {
    var data = Demo.base();
    raw = raw || {};
    data.participants.forEach(function (p) {
      var mine = raw[p.id] || {};
      data.scores[p.id] = {};
      data.ladies.forEach(function (l) {
        var row = {};
        data.categories.forEach(function (c) {
          var bucket = mine[PATHS[c.id]];
          var v = bucket ? bucket['d' + l.day] : undefined;
          if (typeof v === 'number' && isFinite(v) && v >= 0 && v <= 10) row[c.id] = v;
        });
        data.scores[p.id][l.id] = row;
      });
    });
    data.scorecardUrl = '../';
    data.unlockNote = 'No need to refresh: this page checks the votes every 30 seconds and opens by itself.';
    return data;
  }

  function load(timeoutMs) {
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, timeoutMs || 8000) : null;
    return fetch(DB_URL.replace(/\/+$/, '') + '/votes.json', { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (raw) { clearTimeout(timer); return fromVotes(raw); },
        function (e) { clearTimeout(timer); throw e; });
  }

  return { load: load, fromVotes: fromVotes, DB_URL: DB_URL, PATHS: PATHS };
});

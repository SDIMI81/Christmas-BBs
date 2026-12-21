/*
 * Xmas BBs — demo data, shaped exactly like the Christmas Scorecard:
 * two calendars (BB and BT) with 25 doors each, 13 jurors by initials,
 * scores 0-10 in steps of 0.1, and exactly one 10 per calendar from every juror.
 * Everything is made up and seeded, so every run gives the same results.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.XmasDemo = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Same initials as the scorecard (they are the keys in its database), with the jurors' names.
  var VOTERS = ['KK', 'SD', 'LB', 'AP', 'GZ', 'RC', 'CG', 'SE', 'CA', 'NA', 'CP', 'PM', 'GP'];
  var NAMES = {
    KK: 'Kyriakos', SD: 'Stavros', LB: 'Luis', AP: 'Alexis', GZ: 'Grigory', RC: 'Renos', CG: 'Charalampos',
    SE: 'Socrates', CA: 'Christos', NA: 'Nikos', CP: 'Constantinos', PM: 'Pieros', GP: 'Giorgos'
  };
  var DAYS = 25;

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function gauss(r) { return (r() + r() + r() + r() - 2) / 0.577; }

  function base() {
    var ladies = [];
    for (var d = 1; d <= DAYS; d++) ladies.push({ id: 'd' + d, name: 'December ' + d, short: 'Dec ' + d, mono: String(d), day: d });
    return {
      title: 'Xmas BBs',
      edition: '2026',
      separateEntries: true,          // BB day 5 and BT day 5 are different entries
      entryNoun: 'days',
      rules: { min: 0, max: 10, integer: false, minTens: 1, maxTens: 1 },   // every juror gives exactly one 10 per calendar
      categories: [
        { id: 'bb', short: 'BB', label: 'Best BBs', trophy: 'The Golden Bells', fruit: 'bells', calendar: 'Boobies calendar' },
        { id: 'bt', short: 'BT', label: 'Best BTs', trophy: 'The Golden Peach', fruit: 'peach', calendar: 'Booties calendar' }
      ],
      overall: false,
      ladies: ladies,
      participants: VOTERS.map(function (n) { return { id: n, initials: n, name: NAMES[n] || n }; }),
      scores: {}
    };
  }

  function generate(opts) {
    opts = opts || {};
    var r = rng(opts.seed || 2026);
    var data = base();
    data.demo = true;
    data.unlockNote = 'Expected in the week starting Monday 28 December.';

    var quality = {};
    data.ladies.forEach(function (l) { quality[l.id] = { bb: gauss(r), bt: gauss(r) }; });

    data.participants.forEach(function (p, pi) {
      var bias = gauss(r) * 0.7, noise = 0.5 + r() * 0.8;
      var step = [1, 0.5, 0.1][pi % 3];          // some vote in whole numbers, some in halves, some in tenths
      var pref = { bb: [], bt: [] };
      data.scores[p.id] = {};
      data.ladies.forEach(function (l) {
        data.scores[p.id][l.id] = {};
        data.categories.forEach(function (c) {
          var latent = quality[l.id][c.id] * 1.2 + gauss(r) * noise;
          pref[c.id].push([latent, l.id]);
          var v = Math.round((6.6 + bias + latent) / step) * step;
          v = Math.max(0, Math.min(10 - step, v));
          data.scores[p.id][l.id][c.id] = Math.round(v * 10) / 10;
        });
      });
      data.categories.forEach(function (c) {
        pref[c.id].sort(function (a, b) { return b[0] - a[0]; });
        data.scores[p.id][pref[c.id][0][1]][c.id] = 10;
      });
    });

    if (opts.complete === false) {
      // SD has 6 scores missing, CG hasn't given his BT 10, PM gave two BB 10s and is missing 2 scores.
      data.ladies.slice(19).forEach(function (l, i) { delete data.scores.SD[l.id][i % 2 ? 'bt' : 'bb']; });
      Object.keys(data.scores.CG).forEach(function (lid) { if (data.scores.CG[lid].bt === 10) data.scores.CG[lid].bt = 9.5; });
      var extra = data.ladies.filter(function (l) { return data.scores.PM[l.id].bb !== 10; })[4];
      data.scores.PM[extra.id].bb = 10;
      delete data.scores.PM.d24.bt; delete data.scores.PM.d25.bt;
    }
    return data;
  }

  return { generate: generate, base: base, VOTERS: VOTERS, NAMES: NAMES, DAYS: DAYS };
});

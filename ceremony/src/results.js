/*
 * Xmas BBs — results engine.
 * Pure functions, no DOM. Works in the browser (window.XmasResults) and in Node (require).
 *
 *   checkCompletion(data) -> is every juror finished? (all scores in, exactly one 10 per category)
 *   computeResults(data)  -> rankings per category, overall, jury podium, special awards, stats
 *
 * Data shape is documented in README.md.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.XmasResults = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // minTens / maxTens: how many top scores (10s) each juror must give per category. maxTens null = no limit.
  var DEFAULT_RULES = { min: 1, max: 10, integer: true, minTens: 1, maxTens: 1 };

  function rulesOf(data) {
    var r = {};
    Object.keys(DEFAULT_RULES).forEach(function (k) { r[k] = DEFAULT_RULES[k]; });
    if (data.rules) Object.keys(data.rules).forEach(function (k) { r[k] = data.rules[k]; });
    if (data.rules && data.rules.tensPerCategory != null) { r.minTens = r.maxTens = data.rules.tensPerCategory; }
    return r;
  }

  function scoreOf(data, pid, lid, cid) {
    var byJuror = data.scores && data.scores[pid];
    var s = byJuror && byJuror[lid];
    return s == null ? null : s[cid];
  }

  function isValid(v, r) {
    return typeof v === 'number' && isFinite(v) && (!r.integer || Math.floor(v) === v) && v >= r.min && v <= r.max;
  }

  function shortName(c) { return c.short || c.label || c.id; }

  /* ---------------- completion gate ---------------- */

  function checkCompletion(data) {
    var r = rulesOf(data);
    var total = data.ladies.length * data.categories.length;
    var jurors = data.participants.map(function (p) {
      var filled = 0, tens = {}, issues = [];
      data.categories.forEach(function (c) { tens[c.id] = 0; });
      data.ladies.forEach(function (l) {
        data.categories.forEach(function (c) {
          var v = scoreOf(data, p.id, l.id, c.id);
          if (isValid(v, r)) {
            filled++;
            if (v === r.max) tens[c.id]++;
          }
        });
      });
      var missing = total - filled;
      if (missing > 0) issues.push(missing + (missing === 1 ? ' score missing' : ' scores missing'));
      data.categories.forEach(function (c) {
        var n = tens[c.id];
        if (n < r.minTens) issues.push('no ' + r.max + ' given in ' + shortName(c) + ' yet');
        else if (r.maxTens != null && n > r.maxTens) issues.push(n + ' tens in ' + shortName(c) + ', must keep only ' + r.maxTens);
      });
      return { id: p.id, name: p.name, initials: p.initials, total: total, filled: filled, missing: missing, tens: tens, issues: issues, done: issues.length === 0 };
    });
    var doneCount = jurors.filter(function (j) { return j.done; }).length;
    return {
      complete: jurors.length > 0 && data.ladies.length > 0 && doneCount === jurors.length,
      doneCount: doneCount,
      total: jurors.length,
      jurors: jurors
    };
  }

  /* ---------------- rankings ---------------- */

  // Highest average wins (same order as the total once everyone has voted).
  // Ties: more personal 10s, then more 9+ scores, then earlier day, then name.
  function compareRows(a, b) {
    return (b.avg - a.avg) ||
      (b.tens - a.tens) ||
      (b.nines - a.nines) ||
      ((a.lady.day || 0) - (b.lady.day || 0)) ||
      String(a.lady.name).localeCompare(String(b.lady.name));
  }

  function rankCategory(data, c, r) {
    var rows = data.ladies.map(function (l) {
      var total = 0, tens = 0, nines = 0, tenFrom = [], count = 0;
      data.participants.forEach(function (p) {
        var v = scoreOf(data, p.id, l.id, c.id);
        if (!isValid(v, r)) return;
        total += v; count++;
        if (v === r.max) { tens++; tenFrom.push(p.name); }
        if (v >= r.max - 1 && v < r.max) nines++;
      });
      return { lady: l, total: total, tens: tens, nines: nines, tenFrom: tenFrom, avg: count ? total / count : 0 };
    });
    rows.sort(compareRows);
    rows.forEach(function (row, i) { row.rank = i + 1; });
    return rows;
  }

  function rankOverall(data, cats) {
    var byId = {};
    data.ladies.forEach(function (l) {
      byId[l.id] = { lady: l, total: 0, avg: 0, tens: 0, nines: 0, tenFrom: [], parts: {} };
    });
    cats.forEach(function (cat) {
      cat.rows.forEach(function (row) {
        var o = byId[row.lady.id];
        o.total += row.total; o.avg += row.avg; o.tens += row.tens; o.nines += row.nines;
        o.parts[cat.category.id] = row.total;
        row.tenFrom.forEach(function (n) { o.tenFrom.push(n); });
      });
    });
    var rows = Object.keys(byId).map(function (k) { return byId[k]; });
    rows.sort(compareRows);
    rows.forEach(function (row, i) { row.rank = i + 1; });
    return rows;
  }

  function pearson(x, y) {
    var n = x.length;
    if (n < 2) return 0;
    var mx = 0, my = 0, i;
    for (i = 0; i < n; i++) { mx += x[i]; my += y[i]; }
    mx /= n; my /= n;
    var sxy = 0, sxx = 0, syy = 0;
    for (i = 0; i < n; i++) {
      var dx = x[i] - mx, dy = y[i] - my;
      sxy += dx * dy; sxx += dx * dx; syy += dy * dy;
    }
    if (sxx === 0 || syy === 0) return 0;
    return sxy / Math.sqrt(sxx * syy);
  }

  /* ---------------- everything ---------------- */

  function computeResults(data) {
    var r = rulesOf(data);
    var cats = data.categories.map(function (c) { return { category: c, rows: rankCategory(data, c, r) }; });
    var ov = data.overall === false || data.separateEntries ? null : (data.overall || {});
    var overall = ov ? {
      label: ov.label || 'Overall',
      trophy: ov.trophy || 'The Crown',
      rows: rankOverall(data, cats)
    } : null;

    var rankIn = {};
    cats.forEach(function (cat) {
      rankIn[cat.category.id] = {};
      cat.rows.forEach(function (row) { rankIn[cat.category.id][row.lady.id] = row.rank; });
    });
    var ladyById = {};
    data.ladies.forEach(function (l) { ladyById[l.id] = l; });

    // Jury: "Golden Eye" = correlation between a juror's scores and everybody else's average.
    var jury = data.participants.map(function (p) {
      var mine = [], others = [], sum = 0, n = 0, tens = {};
      data.categories.forEach(function (c) { tens[c.id] = []; });
      data.ladies.forEach(function (l) {
        data.categories.forEach(function (c) {
          var v = scoreOf(data, p.id, l.id, c.id);
          if (!isValid(v, r)) return;
          sum += v; n++;
          if (v === r.max) tens[c.id].push(l);
          var os = 0, on = 0;
          data.participants.forEach(function (q) {
            if (q.id === p.id) return;
            var w = scoreOf(data, q.id, l.id, c.id);
            if (isValid(w, r)) { os += w; on++; }
          });
          if (on) { mine.push(v); others.push(os / on); }
        });
      });
      var rho = pearson(mine, others);
      return { participant: p, r: rho, match: Math.round(Math.max(0, rho) * 100), avg: n ? sum / n : 0, tens: tens };
    });
    jury.sort(function (a, b) {
      return (b.r - a.r) || String(a.participant.name).localeCompare(String(b.participant.name));
    });
    jury.forEach(function (j, i) { j.rank = i + 1; });

    var awards = specialAwards(data, cats, jury, rankIn);
    if (cats.length === 2) awards.push(duelAward(data, cats, rulesOf(data)));

    var tensGiven = 0, allByCat = {};
    cats.forEach(function (cat) {
      var sum = 0, n = 0;
      cat.rows.forEach(function (row) { tensGiven += row.tens; sum += row.total; n += row.avg ? row.total / row.avg : 0; });
      allByCat[cat.category.id] = n ? sum / n : 0;
    });

    return {
      edition: data.edition,
      title: data.title,
      cats: cats,
      overall: overall,
      jury: jury,
      awards: awards,
      categoryAverages: allByCat,
      stats: {
        ladies: data.separateEntries ? data.ladies.length * data.categories.length : data.ladies.length,
        jurors: data.participants.length,
        scores: data.ladies.length * data.participants.length * data.categories.length,
        tens: tensGiven
      }
    };
  }

  function namesOf(list) { return list.map(function (j) { return j.participant.name; }); }

  function specialAwards(data, cats, jury, rankIn) {
    var out = [];
    if (!jury.length) return out;

    // The Oracle: their personal 10 went to a category winner.
    var winners = {};
    cats.forEach(function (cat) { if (cat.rows[0]) winners[cat.category.id] = cat.rows[0].lady.id; });
    var hits = jury.map(function (j) {
      var h = 0;
      cats.forEach(function (cat) {
        if (j.tens[cat.category.id].some(function (t) { return t.id === winners[cat.category.id]; })) h++;
      });
      return h;
    });
    var best = Math.max.apply(null, hits);
    var oracles = jury.filter(function (j, i) { return best > 0 && hits[i] === best; });
    out.push({
      id: 'oracle',
      title: 'The Oracle',
      winners: namesOf(oracles),
      line: best === 0 ? 'Nobody saw the winners coming' :
        best === cats.length && cats.length > 1 ? 'Gave a 10 to both champions before anyone knew' :
        'Gave a 10 to a champion before anyone knew'
    });

    var round2 = function (x) { return Math.round(x * 100) / 100; };
    var avgs = jury.map(function (j) { return round2(j.avg); });
    var hi = Math.max.apply(null, avgs), lo = Math.min.apply(null, avgs);
    out.push({
      id: 'generous',
      title: 'Most enthusiastic',
      winners: namesOf(jury.filter(function (j, i) { return avgs[i] === hi; })),
      line: 'Handed out ' + hi.toFixed(2) + ' on average'
    });
    out.push({
      id: 'grinch',
      title: 'Most grumpy',
      winners: namesOf(jury.filter(function (j, i) { return avgs[i] === lo; })),
      line: 'Averaged a frosty ' + lo.toFixed(2)
    });

    // Lone Wolf: the personal 10 that finished lowest in its category.
    var wolf = null;
    jury.forEach(function (j) {
      cats.forEach(function (cat) {
        j.tens[cat.category.id].forEach(function (t) {
          var rk = rankIn[cat.category.id][t.id];
          if (!wolf || rk > wolf.rank) wolf = { j: j, rank: rk, lady: t, cat: cat.category };
        });
      });
    });
    if (wolf && wolf.rank > 1) {
      out.push({
        id: 'lonewolf',
        title: 'The Lone Wolf',
        winners: [wolf.j.participant.name],
        line: 'Their 10 for ' + shortName(wolf.cat) + ' ' + wolf.lady.name + ' finished #' + wolf.rank
      });
    }
    return out;
  }

  // BB against BT: the average of every score in one category against the other
  function duelAward(data, cats) {
    var avg = function (cat) {
      var s = 0, n = 0;
      cat.rows.forEach(function (row) { s += row.total; n += row.avg ? row.total / row.avg : 0; });
      return n ? s / n : 0;
    };
    var a = avg(cats[0]), b = avg(cats[1]);
    var na = shortName(cats[0].category), nb = shortName(cats[1].category);
    var tie = Math.abs(a - b) < 0.005;
    return {
      id: 'duel',
      title: na + ' against ' + nb,
      winners: tie ? ['Dead heat'] : [a > b ? na : nb],
      line: na + ' ' + a.toFixed(2) + ' against ' + nb + ' ' + b.toFixed(2)
    };
  }

  return {
    checkCompletion: checkCompletion,
    computeResults: computeResults,
    _pearson: pearson
  };
});

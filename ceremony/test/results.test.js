// Run with: npm test
const test = require('node:test');
const assert = require('node:assert');
const R = require('../src/results.js');
const Demo = require('../src/demo-data.js');
const Scorecard = require('../src/scorecard.js');

function tiny() {
  // 2 jurors, 3 entries, 1 category, integer 1-10 with exactly one 10 (hand-checked)
  return {
    categories: [{ id: 'bb', short: 'BB', label: 'Best BBs' }],
    ladies: [{ id: 'a', name: 'Ann', day: 1 }, { id: 'b', name: 'Bea', day: 2 }, { id: 'c', name: 'Cat', day: 3 }],
    participants: [{ id: 'x', name: 'Xan' }, { id: 'y', name: 'Yul' }],
    rules: { min: 1, max: 10, integer: true, minTens: 1, maxTens: 1 },
    scores: {
      x: { a: { bb: 10 }, b: { bb: 7 }, c: { bb: 3 } },
      y: { a: { bb: 6 }, b: { bb: 10 }, c: { bb: 4 } }
    }
  };
}

test('complete demo (scorecard-shaped) unlocks the ceremony', () => {
  const d = Demo.generate();
  assert.strictEqual(d.participants.length, 13);
  assert.deepStrictEqual(d.participants[0], { id: 'KK', initials: 'KK', name: 'Kyriakos' });
  const g = R.checkCompletion(d);
  assert.strictEqual(g.complete, true, JSON.stringify(g.jurors.filter(j => !j.done)));
});

test('incomplete demo stays locked and says why', () => {
  const g = R.checkCompletion(Demo.generate({ complete: false }));
  assert.strictEqual(g.complete, false);
  assert.strictEqual(g.doneCount, 10);
  assert.strictEqual(g.jurors.find(j => j.id === 'SD').missing, 6);
  assert.match(g.jurors.find(j => j.id === 'CG').issues.join(), /no 10 given in BT/);
  const pm = g.jurors.find(j => j.id === 'PM').issues.join();
  assert.match(pm, /2 scores missing/); assert.match(pm, /2 tens in BB, must keep only 1/);
});

test('scorecard rules: decimals and 0 are valid; a second 10 or a 10.5 locks it', () => {
  const d = Demo.generate();
  const notTen = Object.keys(d.scores.KK).filter(k => d.scores.KK[k].bb !== 10);
  d.scores.KK[notTen[0]].bb = 0; d.scores.KK[notTen[1]].bb = 7.3;
  assert.strictEqual(R.checkCompletion(d).complete, true);
  d.scores.KK[notTen[2]].bb = 10;
  assert.strictEqual(R.checkCompletion(d).complete, false, 'two 10s');
  d.scores.KK[notTen[2]].bb = 10.5;
  assert.strictEqual(R.checkCompletion(d).complete, false, '10.5');
});

test('integer rules: a missing score, a missing 10, a double 10 or a decimal each lock it', () => {
  let d = tiny(); delete d.scores.y.c;
  assert.strictEqual(R.checkCompletion(d).complete, false);
  d = tiny(); d.scores.x.a.bb = 9;
  assert.strictEqual(R.checkCompletion(d).complete, false);
  d = tiny(); d.scores.x.b.bb = 10;
  assert.strictEqual(R.checkCompletion(d).complete, false);
  d = tiny(); d.scores.x.b.bb = 7.5;
  assert.strictEqual(R.checkCompletion(d).complete, false);
  assert.strictEqual(R.checkCompletion(tiny()).complete, true);
});

test('ranking by average, ties broken by number of 10s then day', () => {
  const rows = R.computeResults(tiny()).cats[0].rows;
  assert.deepStrictEqual(rows.map(r => r.lady.name), ['Bea', 'Ann', 'Cat']);
  assert.deepStrictEqual(rows.map(r => r.avg), [8.5, 8, 3.5]);
  const d = tiny(); d.scores.y.b.bb = 6; d.scores.y.a.bb = 10; d.scores.x.a.bb = 6; d.scores.x.b.bb = 10;
  const r2 = R.computeResults(d).cats[0].rows;   // Ann 8 and Bea 8, one 10 each -> earlier day first
  assert.strictEqual(r2[0].avg, r2[1].avg);
  assert.strictEqual(r2[0].lady.name, 'Ann');
});

test('separate calendars: no combined award, 50 entries, duel award', () => {
  const res = R.computeResults(Demo.generate());
  assert.strictEqual(res.overall, null);
  assert.strictEqual(res.stats.ladies, 50);
  assert.strictEqual(res.stats.jurors, 13);
  assert.strictEqual(res.stats.scores, 650);
  const ids = res.awards.map(a => a.id);
  ['oracle', 'generous', 'grinch', 'duel'].forEach(id => assert.ok(ids.includes(id), id));
  assert.strictEqual(res.awards.find(a => a.id === 'generous').title, 'Most enthusiastic');
  assert.strictEqual(res.awards.find(a => a.id === 'grinch').title, 'Most grumpy');
  res.jury.forEach(j => assert.ok(j.tens.bb.length === 1 && j.tens.bt.length === 1));
  assert.ok(res.jury.every(j => /^[A-Z][a-z]+$/.test(j.participant.name)), 'full names');
});

test('reads the scorecard database format', () => {
  const raw = { KK: { scores: { d1: 7.5, d2: 10, d26: 4, d3: 11 }, bt: { d1: 6 } }, ZZ: { scores: { d1: 9 } } };
  const d = Scorecard.fromVotes(raw);
  assert.strictEqual(d.scores.KK.d1.bb, 7.5);
  assert.strictEqual(d.scores.KK.d2.bb, 10);
  assert.strictEqual(d.scores.KK.d1.bt, 6);
  assert.strictEqual(d.scores.KK.d3.bb, undefined, 'out-of-range score dropped');
  assert.ok(!d.scores.ZZ, 'unknown voter ignored');
  assert.strictEqual(d.scores.SD.d1.bb, undefined);
  assert.strictEqual(R.checkCompletion(d).complete, false);
});

test('pearson sanity', () => {
  assert.strictEqual(Math.round(R._pearson([1, 2, 3], [2, 4, 6]) * 100), 100);
  assert.strictEqual(Math.round(R._pearson([1, 2, 3], [3, 2, 1]) * 100), -100);
});

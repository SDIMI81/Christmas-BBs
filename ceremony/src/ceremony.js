/*
 * Xmas BBs — the awards ceremony show.
 * Needs: XmasArt, XmasAudio, XmasFX (and results from XmasResults).
 *
 * Every animation runs on one show clock, so pause / skip / chapter jumps are exact.
 */
window.XmasCeremony = (function () {
  'use strict';
  var ART = window.XmasArt, A = window.XmasAudio, FX = window.XmasFX, M = window.XmasMusic;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /* ================= show clock ================= */

  var SKIP = { skip: true };
  var clock = { t: 0, speed: 1, paused: false };
  var token = 0, tasks = new Set(), lastNow = performance.now();

  function frame(now) {
    var dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    dt = clock.paused ? 0 : dt * clock.speed;
    clock.t += dt;
    tasks.forEach(function (task) { task(dt); });
    FX.step(dt);
    requestAnimationFrame(frame);
  }

  function handled(p) { p.catch(function () {}); return p; }

  function wait(sec) {
    var tok = token, end = clock.t + sec;
    return handled(new Promise(function (res, rej) {
      var task = function () {
        if (tok !== token) { tasks.delete(task); rej(SKIP); }
        else if (clock.t >= end) { tasks.delete(task); res(); }
      };
      tasks.add(task);
    }));
  }

  function tween(sec, fn, ease) {
    ease = ease || E.outCubic;
    var tok = token, start = clock.t;
    fn(ease(0), 0);
    return handled(new Promise(function (res, rej) {
      var task = function () {
        if (tok !== token) { tasks.delete(task); rej(SKIP); return; }
        var p = sec <= 0 ? 1 : Math.min(1, (clock.t - start) / sec);
        fn(ease(p), p);
        if (p >= 1) { tasks.delete(task); res(); }
      };
      tasks.add(task);
    }));
  }

  // runs every frame until the scene changes
  function every(fn) {
    var tok = token, start = clock.t;
    var task = function (dt) {
      if (tok !== token) { tasks.delete(task); return; }
      fn(clock.t - start, dt);
    };
    tasks.add(task);
  }

  function later(sec, fn) { wait(sec).then(fn, function () {}); }

  var E = {
    linear: function (p) { return p; },
    outCubic: function (p) { return 1 - Math.pow(1 - p, 3); },
    inOutCubic: function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; },
    outQuint: function (p) { return 1 - Math.pow(1 - p, 5); },
    outBack: function (p) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); },
    // long slow-down with a small overshoot: the "will it, won't it" stop
    outBackSoft: function (p) { var c1 = 0.55, c3 = c1 + 1, q = 1 - Math.pow(1 - p, 2.2); return 1 + c3 * Math.pow(q - 1, 3) + c1 * Math.pow(q - 1, 2); },
    outBounce: function (p) {
      var n = 7.5625, d = 2.75;
      if (p < 1 / d) return n * p * p;
      if (p < 2 / d) return n * (p -= 1.5 / d) * p + 0.75;
      if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + 0.9375;
      return n * (p -= 2.625 / d) * p + 0.984375;
    }
  };

  /* ================= stage & layout ================= */

  var LAYOUTS = {
    land: {
      W: 1600, H: 900, titleY: 30, titleSize: 64, subY: 112, subSize: 28,
      reel: { x: 250, y: 168, w: 1100, h: 292, cw: 200, ch: 262, gap: 22 },
      base: 884, stepW: 260, stepFont: 16, podiumScale: 0.84,
      steps: { 1: { cx: 800, h: 220 }, 2: { cx: 520, h: 160 }, 3: { cx: 1080, h: 112 } },
      ann: { y: 186, k: 26, n: 92, s: 26 },
      trophies: [{ x: 300, y: 196, w: 170 }, { x: 1300, y: 196, w: 170 }],
      stats: { y: 300, w: 320 },
      awards: { dir: 'row', y: 196, h: 430, gap: 20 },
      figW: 210, finY: 250
    },
    port: {
      W: 900, H: 1600, titleY: 70, titleSize: 62, subY: 158, subSize: 32,
      reel: { x: 20, y: 250, w: 860, h: 360, cw: 240, ch: 314, gap: 24 },
      base: 1560, stepW: 272, stepFont: 20, podiumScale: 0.9,
      steps: { 1: { cx: 450, h: 300 }, 2: { cx: 164, h: 220 }, 3: { cx: 736, h: 160 } },
      ann: { y: 560, k: 30, n: 104, s: 30 },
      trophies: [{ x: 450, y: 296, w: 190 }],
      stats: { y: 420, w: 400 },
      awards: { dir: 'col', y: 250, x: 40, w: 820, gap: 18 },
      figW: 250, finY: 420
    }
  };

  var stage = $('#stage');
  var L = null, orient = null, scale = 1, offX = 0, offY = 0;

  function layout() {
    var w = window.innerWidth, h = window.innerHeight;
    // keep the stage below the curtain's top border (valance + fringe, as sized in styles.css)
    var top = Math.min(64, Math.max(34, h * 0.065)) + 16, bottom = 6, ah = h - top - bottom;
    var o = ah > w * 1.05 ? 'port' : 'land';
    L = LAYOUTS[o];
    scale = Math.min(w / L.W, ah / L.H);
    offX = (w - L.W * scale) / 2; offY = top + (ah - L.H * scale) / 2;
    stage.style.width = L.W + 'px'; stage.style.height = L.H + 'px';
    stage.style.transform = 'translate(' + offX + 'px,' + offY + 'px) scale(' + scale + ')';
    document.body.setAttribute('data-orient', o);
    var changed = orient !== null && orient !== o;
    orient = o;
    FX.resize();
    return changed;
  }

  function el(tag, cls, html, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    (parent || stage).appendChild(e);
    return e;
  }
  function px(e, o) {
    Object.keys(o).forEach(function (k) { e.style[k] = typeof o[k] === 'number' ? o[k] + 'px' : o[k]; });
    return e;
  }
  function stageRect(e) {
    var r = e.getBoundingClientRect();
    return { x: (r.left - offX) / scale, y: (r.top - offY) / scale, w: r.width / scale, h: r.height / scale };
  }
  function scr(x, y) { return [offX + x * scale, offY + y * scale]; }
  // shrink a one-line text until it fits maxW stage pixels (names and titles can be long)
  function fit(e, maxW, minPx) {
    var span = e.firstElementChild || e;
    var size = parseFloat(e.style.fontSize) || parseFloat(getComputedStyle(e).fontSize);
    for (var g = 0; g < 40 && span.offsetWidth > maxW && size > (minPx || 18); g++) {
      size *= 0.94; e.style.fontSize = size + 'px';
    }
  }
  function textSpan(e, text) { e.innerHTML = '<span></span>'; e.firstChild.textContent = text; return e; }
  function centerOf(e) { var r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  var lerp = function (a, b, p) { return a + (b - a) * p; };
  var ORD = { 1: '1st', 2: '2nd', 3: '3rd' };
  var WORD = { 1: 'first', 2: 'second', 3: 'third' };
  var MEDAL = { 1: '#f5c542', 2: '#d9dee4', 3: '#d08a4a' };
  var SWEATERS = ['#c8102e', '#1f7a4a', '#1d4fa0', '#7a2a8a', '#0f6a75', '#b2461a'];
  var AVATAR = [['#ff7a8c', '#b3122e'], ['#5fd39a', '#11683f'], ['#ffd86b', '#b07a00'], ['#c98bff', '#6a2c9a'], ['#6fd6e0', '#0f6a75'], ['#ffa36b', '#b2461a']];

  function hash(s) { var h = 7; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function initials(n) {
    n = String(n).trim();
    if (/^[A-Z]{2,3}$/.test(n)) return n;            // already initials, like the scorecard's jurors
    return n.split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase();
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ================= building blocks ================= */

  function title(text, sub) {
    var t = textSpan(el('div', 'ttl'), text);
    px(t, { top: L.titleY, fontSize: L.titleSize });
    fit(t, L.W - 90, 30);
    var s = el('div', 'sub'); s.textContent = sub || '';
    px(s, { top: L.subY, fontSize: L.subSize });
    t.style.opacity = 0; s.style.opacity = 0;
    return { t: t, s: s, set: function (v) { s.textContent = v; } };
  }
  function titleIn(T) {
    A.whoosh();
    return tween(0.75, function (e) {
      T.t.style.opacity = Math.min(1, e * 1.5);
      T.t.style.transform = 'scale(' + lerp(1.7, 1, e) + ')';
      T.s.style.opacity = e;
    }, E.outBack);
  }

  function sizeCard(c) { px(c, { width: L.reel.cw, height: L.reel.ch, fontSize: L.reel.cw / 10 }); }

  function ladyCard(lady, sub) {
    var c = document.createElement('div');
    c.className = 'card';
    sizeCard(c);
    var col = AVATAR[hash(lady.name) % AVATAR.length];
    var ph = lady.photo
      ? '<img class="photo" src="' + esc(lady.photo) + '" alt="">'
      : '<div class="av' + (lady.mono ? ' num' : '') + '" style="background:radial-gradient(circle at 35% 30%,' + col[0] + ',' + col[1] + ')">' +
        (lady.mono ? '<small>Dec</small>' : '') + '<span>' + esc(lady.mono || initials(lady.name)) + '</span></div>';
    var line = sub != null ? sub : (lady.day ? 'Day ' + lady.day : '');
    c.innerHTML = '<div class="ph">' + ph + '<img class="hat" src="' + ART.hatURI + '" alt=""></div>' +
      '<div class="nm' + ((lady.short || lady.name).length > 8 ? ' long' : '') + '">' + esc(lady.short || lady.name) + '</div><div class="dy">' + esc(line) + '</div><div class="pts"></div>';
    return c;
  }
  function avgText(row) { return row.avg.toFixed(2) + ' avg'; }
  function tensText(n) { return n + ' personal ' + (n === 1 ? 'ten' : 'tens'); }

  function plateCard(p) {
    var c = document.createElement('div');
    c.className = 'card plate';
    sizeCard(c);
    c.innerHTML = '<div class="ph"><div class="av mono"><span>' + esc(p.initials || initials(p.name)) + '</span></div><img class="hat" src="' + ART.hatURI + '" alt=""></div>' +
      '<div class="nm' + (String(p.name).length > 8 ? ' long' : '') + '">' + esc(p.name) + '</div><div class="dy">Juror</div><div class="pts"></div>';
    return c;
  }

  function setPts(card, text) {
    var p = card.querySelector('.pts');
    p.textContent = text;
    p.classList.add('show');
  }

  function podium() {
    var steps = {};
    [2, 1, 3].forEach(function (pl) {
      var s = L.steps[pl], top = L.base - s.h;
      var d = el('div', 'step p' + pl, '<div class="np"></div><div class="num">' + pl + '</div>');
      px(d, { left: s.cx - L.stepW / 2, top: top, width: L.stepW, height: s.h, fontSize: L.stepFont });
      d.style.transform = 'scaleY(0)';
      steps[pl] = { el: d, cx: s.cx, top: top, np: d.querySelector('.np') };
    });
    px(el('div', 'boards'), { left: 0, top: L.base, width: L.W, height: L.H - L.base });
    return steps;
  }

  function podiumUp(steps) {
    return Promise.all([2, 1, 3].map(function (pl, i) {
      return wait(i * 0.15).then(function () {
        return tween(0.7, function (e) { steps[pl].el.style.transform = 'scaleY(' + e + ')'; }, E.outBack);
      });
    }));
  }

  // A horizontal slot-machine reel that comes to rest on `winner`
  function reel(items, winner, makeCard, place) {
    var R0 = L.reel, pitch = R0.cw + R0.gap, iw = R0.w - 10, ih = R0.h - 10;
    var box = el('div', 'reel');
    px(box, { left: R0.x, top: R0.y, width: R0.w, height: R0.h });
    box.style.opacity = 0;
    var strip = el('div', 'strip', null, box);
    px(strip, { top: (ih - R0.ch) / 2, gap: R0.gap });
    var target = place === 1 ? 60 : place === 2 ? 44 : 36;
    var pool = items.slice(), seq = [];
    while (seq.length < target + 6) seq = seq.concat(shuffle(pool.slice()));
    seq = seq.slice(0, target + 6);
    seq[target] = winner;
    var other = pool.filter(function (x) { return x !== winner; });
    if (other.length) {
      [-2, -1, 1, 2].forEach(function (k, i) { if (seq[target + k] === winner) seq[target + k] = other[i % other.length]; });
    }
    var cards = seq.map(function (it) { var c = makeCard(it); strip.appendChild(c); return c; });
    el('div', 'shade', null, box); el('div', 'marker t', null, box); el('div', 'marker b', null, box);
    var xFor = function (i) { return iw / 2 - (i * pitch + R0.cw / 2); };
    var r = { box: box, strip: strip, win: cards[target], x0: xFor(2), x1: xFor(target), pitch: pitch, iw: iw };
    strip.style.transform = 'translateX(' + r.x0 + 'px)';
    return r;
  }

  function spin(r, dur, ease) {
    var last = null;
    return tween(dur, function (e) {
      var x = lerp(r.x0, r.x1, e);
      r.strip.style.transform = 'translateX(' + x + 'px)';
      var idx = Math.round((r.iw / 2 - L.reel.cw / 2 - x) / r.pitch);
      if (idx !== last) { if (last !== null) A.tick(); last = idx; }
    }, ease);
  }

  // Lift a card out of the reel and fly it onto the podium
  function flyTo(src, make, tx, ty, ts, dur) {
    var r = stageRect(src);
    var f = make();
    stage.appendChild(f);
    f.classList.add('flying');
    px(f, { position: 'absolute', left: 0, top: 0 });
    f.style.transformOrigin = '0 0';
    src.style.visibility = 'hidden';
    var s0 = r.w / L.reel.cw;
    A.whoosh();
    return tween(dur, function (e, p) {
      var x = lerp(r.x, tx, e), y = lerp(r.y, ty, e) - Math.sin(Math.PI * p) * 130, s = lerp(s0, ts, e);
      f.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')';
    }, E.inOutCubic).then(function () { f.classList.remove('flying'); return f; });
  }

  function outro() {
    return tween(0.6, function (e) { stage.style.opacity = 1 - e; }).then(function () {
      stage.innerHTML = ''; stage.style.opacity = 1;
    });
  }

  function kindsFor(fruit) { return fruit === 'both' ? S.fruits : [fruit]; }

  function celebrate(fruit, st, rockets) {
    var kinds = kindsFor(fruit), W = window.innerWidth, H = window.innerHeight;
    rockets = rockets || 9;
    for (var i = 0; i < rockets; i++) {
      later(i * 0.55 + Math.random() * 0.3, function () { FX.firework(W * (0.12 + Math.random() * 0.76), H * (0.1 + Math.random() * 0.28)); });
    }
    later(1.6, function () { FX.cannon('l', kinds, 12); FX.cannon('r', kinds, 12); });
    later(3.3, function () { FX.cannon('l', kinds, 8); FX.cannon('r', kinds, 8); });
    later(4.4, function () { FX.rain(kinds, 22); });
    if (st) {
      var a = scr(st.cx - L.stepW / 2 + 12, st.top), b = scr(st.cx + L.stepW / 2 - 12, st.top);
      every(function (t) {
        if (t < 3.4) { FX.champagne(a[0], a[1], -1, 3); FX.champagne(b[0], b[1], 1, 3); }
      });
    }
  }

  /* ================= scenes ================= */

  var S = { data: null, res: null, scenes: [], fruits: ['bells', 'peach'] };
  var FRUITS = ['bells', 'peach', 'melons'];

  function introScene() {
    setCurtain(1);
    var ov = $('#overlay');
    ov.className = 'show intro';
    ov.innerHTML = '<div class="intro-t"><div class="k">Ladies and gentlemen, welcome to</div><div class="big"></div><div class="yr"></div><div class="k2">The awards ceremony</div></div>';
    $('.big', ov).textContent = S.data.title || 'Xmas BBs';
    $('.yr', ov).textContent = S.data.edition || '';
    var box = ov.firstChild;
    box.style.opacity = 0;
    A.drumroll(2.7);
    var T, nums;
    return tween(1.1, function (e) { box.style.opacity = Math.min(1, e); box.style.transform = 'scale(' + lerp(0.7, 1, e) + ')'; }, E.outBack)
      .then(function () { return wait(1.6); })
      .then(function () {
        A.crash(true);
        var W = window.innerWidth, H = window.innerHeight;
        FX.firework(W * 0.28, H * 0.24); FX.firework(W * 0.72, H * 0.2);
        return Promise.all([
          tween(1.9, function (e) { setCurtain(1 - e); }, E.inOutCubic),
          tween(0.8, function (e) { box.style.opacity = 1 - e; box.style.transform = 'scale(' + lerp(1, 1.25, e) + ')'; })
        ]);
      })
      .then(function () {
        ov.className = ''; ov.innerHTML = '';
        T = title(((S.data.title || 'Xmas BBs') + ' ' + (S.data.edition || '')).trim(), 'The numbers behind the trophies');
        return titleIn(T);
      })
      .then(function () {
        var st = S.res.stats;
        var items = [[st.ladies, 'ladies'], [st.jurors, 'jurors'], [st.scores, 'scores given'], [st.tens, 'personal 10s']];
        var wrap = el('div', 'stats');
        px(wrap, { top: L.stats.y, left: 30, width: L.W - 60 });
        nums = items.map(function (it) {
          var d = el('div', 'stat', '<b>0</b><span></span>', wrap);
          px(d, { width: L.stats.w });
          $('span', d).textContent = it[1];
          d.style.opacity = 0;
          return { b: $('b', d), v: it[0], d: d };
        });
        return tween(2.4, function (e) {
          nums.forEach(function (n, i) {
            var q = Math.max(0, Math.min(1, e * 1.6 - i * 0.2));
            n.d.style.opacity = Math.min(1, q * 4);
            n.d.style.transform = 'translateY(' + (1 - Math.min(1, q * 4)) * 30 + 'px)';
            n.b.textContent = Math.round(n.v * E.outCubic(q));
          });
        }, E.linear);
      })
      .then(function () { A.ding(); return wait(1.3); })
      .then(function () { T.set('Let the show begin!'); FX.sparkle.apply(null, scr(L.W / 2, L.subY + 20).concat([60])); return wait(1.7); })
      .then(outro);
  }

  function categoryScene(kind) {
    return async function () {
      var res = S.res, rows, label, trophyName, fruit, sub = null;
      if (kind === 'overall') {
        rows = res.overall.rows; label = res.overall.label; trophyName = res.overall.trophy; fruit = 'both';
      } else {
        var c = res.cats.filter(function (x) { return x.category.id === kind; })[0];
        rows = c.rows; label = c.category.label || c.category.id; trophyName = c.category.trophy || 'Winner';
        fruit = FRUITS.indexOf(c.category.fruit) >= 0 ? c.category.fruit : 'both';
        sub = c.category.calendar || null;
      }
      var T = title(label, trophyName);
      await titleIn(T);
      var steps = podium();
      await podiumUp(steps);
      var revealed = [], placed = {};
      var places = [3, 2, 1].filter(function (p) { return rows.length >= p; });
      for (var i = 0; i < places.length; i++) {
        placed[places[i]] = await revealLady(rows, places[i], steps, revealed, T, fruit, sub);
      }
      await celebrateLady(rows[0], placed[1], steps, { trophy: trophyName, fruit: fruit, kind: kind, T: T });
      await outro();
    };
  }

  async function revealLady(rows, place, steps, revealed, T, fruit, sub) {
    var make = function (l) { return ladyCard(l, sub); };
    var winner = rows[place - 1];
    T.set(place === 1 ? 'And the winner is…' : 'In ' + WORD[place] + ' place…');
    var pool = rows.filter(function (r) { return revealed.indexOf(r) < 0; }).map(function (r) { return r.lady; });
    var r = reel(pool, winner.lady, make, place);
    await tween(0.35, function (e) { r.box.style.opacity = e; });
    var dur = place === 1 ? 6.4 : place === 2 ? 4.4 : 3.6;
    M.duck(true);
    A.drumroll(dur);
    await spin(r, dur, place === 1 ? E.outBackSoft : E.outQuint);
    if (place === 1) A.crash(true); else A.ding();
    M.duck(false);
    r.win.classList.add('win');
    var pts = avgText(winner);
    setPts(r.win, pts);
    var c = centerOf(r.win);
    FX.confetti(c[0], c[1], place === 1 ? 150 : 70);
    await wait(place === 1 ? 1.1 : 1.3);
    var st = steps[place], ps = L.podiumScale;
    var tx = st.cx - L.reel.cw * ps / 2, ty = st.top - L.reel.ch * ps - 4;
    var fade = tween(0.5, function (e) { r.box.style.opacity = 1 - e; });
    var f = await flyTo(r.win, function () { var k = make(winner.lady); k.classList.add('win'); setPts(k, pts); return k; }, tx, ty, ps, 0.95);
    await fade;
    r.box.remove();
    A.thump();
    FX.sparkle.apply(null, scr(st.cx, st.top).concat([45]));
    if (place > 1) { FX.cannon('l', kindsFor(fruit), 4); FX.cannon('r', kindsFor(fruit), 4); }
    revealed.push(winner);
    T.set(ORD[place] + ' place · ' + winner.lady.name);
    await wait(place === 1 ? 0.3 : 1.2);
    return f;
  }

  async function celebrateLady(row, card, steps, o) {
    o.T.set(o.trophy);
    var ann = el('div', 'ann');
    px(ann, { top: L.ann.y });
    ann.innerHTML = '<div class="k"></div><div class="n"></div><div class="s"></div>';
    px($('.k', ann), { fontSize: L.ann.k }); px($('.n', ann), { fontSize: L.ann.n }); px($('.s', ann), { fontSize: L.ann.s });
    $('.k', ann).textContent = o.kind === 'overall' ? 'Your champion' : 'And the trophy goes to';
    textSpan($('.n', ann), row.lady.name);
    fit($('.n', ann), L.trophies.length > 1 ? L.trophies[1].x - L.trophies[0].x - L.trophies[0].w - 40 : L.W - 60, 40);
    $('.s', ann).textContent = row.avg.toFixed(2) + ' average · ' + tensText(row.tens);
    ann.style.opacity = 0;
    var cups = L.trophies.map(function (t) {
      var d = el('div', 'trophy', ART.trophy(o.fruit));
      px(d, { left: t.x - t.w / 2, top: t.y, width: t.w });
      d.style.transform = 'scale(0)';
      return d;
    });
    if (o.kind === 'overall' && card) {
      var ph = stageRect($('.ph', card)), hat = $('.hat', card);
      if (hat) hat.style.visibility = 'hidden';
      var crown = el('img', 'crown-on');
      crown.src = ART.crownURI;
      px(crown, { left: ph.x + ph.w * 0.1, top: ph.y - ph.w * 0.5, width: ph.w * 0.8 });
      crown.style.opacity = 0;
      later(0.6, function () {
        tween(0.7, function (e) { crown.style.opacity = e; crown.style.transform = 'translateY(' + (1 - e) * -160 + 'px)'; }, E.outBounce);
      });
    }
    if (!M.active()) A.fanfare();
    celebrate(o.fruit, steps[1]);
    steps[1].el.classList.add('glow');
    await tween(0.8, function (e) {
      ann.style.opacity = Math.min(1, e * 1.4);
      ann.style.transform = 'scale(' + lerp(0.6, 1, e) + ')';
      cups.forEach(function (d) { d.style.transform = 'scale(' + e + ') rotate(' + (1 - e) * -25 + 'deg)'; });
    }, E.outBack);
    every(function (t) { cups.forEach(function (d, i) { d.style.transform = 'rotate(' + Math.sin(t * 2.2 + i * 2) * 5 + 'deg)'; }); });
    await wait(6.6);
  }

  async function juryScene() {
    var jury = S.res.jury;
    var T = title('The Golden Eye', 'For the jurors whose scores matched the final verdict');
    await titleIn(T);
    var steps = podium();
    await podiumUp(steps);
    var revealed = [], figs = [];
    var places = [3, 2, 1].filter(function (p) { return jury.length >= p; });
    for (var i = 0; i < places.length; i++) {
      var pl = places[i], j = jury[pl - 1];
      T.set(pl === 1 ? 'And the sharpest eye belongs to…' : 'In ' + WORD[pl] + ' place…');
      var pool = jury.filter(function (x) { return revealed.indexOf(x) < 0; }).map(function (x) { return x.participant; });
      var r = reel(pool, j.participant, plateCard, pl);
      await tween(0.35, function (e) { r.box.style.opacity = e; });
      var dur = pl === 1 ? 5.4 : 3.6;
      M.duck(true);
      A.drumroll(dur);
      await spin(r, dur, pl === 1 ? E.outBackSoft : E.outQuint);
      if (pl === 1) A.crash(true); else A.ding();
      M.duck(false);
      r.win.classList.add('win');
      setPts(r.win, j.match + '% match');
      var c = centerOf(r.win);
      FX.confetti(c[0], c[1], 70);
      await wait(1.2);
      await tween(0.4, function (e) { r.box.style.opacity = 1 - e; });
      r.box.remove();

      var st = steps[pl], fw = L.figW, fh = fw * 1.3;
      var f = el('div', 'figure', ART.figure({ sweater: SWEATERS[hash(j.participant.name) % SWEATERS.length], medal: MEDAL[pl], left: S.fruits[0], right: S.fruits[1] || S.fruits[0] }));
      px(f, { left: st.cx - fw / 2, top: st.top - fh * 0.9, width: fw, height: fh });
      st.np.innerHTML = '<b></b><small></small>';
      $('b', st.np).textContent = j.participant.name;
      $('small', st.np).textContent = j.match + '% match';
      A.whoosh();
      await tween(0.8, function (e) { f.style.transform = 'translateY(' + lerp(-L.H, 0, e) + 'px)'; }, E.outBounce);
      A.thump();
      st.np.classList.add('show');
      FX.sparkle.apply(null, scr(st.cx, st.top).concat([50]));
      FX.cannon('l', S.fruits, 3); FX.cannon('r', S.fruits, 3);
      revealed.push(j); figs.push(f);
      T.set(ORD[pl] + ' place · ' + j.participant.name);
      await wait(pl === 1 ? 0.3 : 1.1);
    }
    T.set(jury[0].participant.name + ' is the Golden Eye · ' + jury[0].match + '% in tune with the jury');
    if (!M.active()) A.fanfare();
    celebrate('both', steps[1]);
    steps[1].el.classList.add('glow');
    figs.forEach(function (f, i) {
      every(function (t) { f.style.transform = 'translateY(' + (-Math.abs(Math.sin(t * 4.5 + i * 1.3)) * 22) + 'px) rotate(' + Math.sin(t * 4.5 + i) * 3 + 'deg)'; });
    });
    await wait(6.6);
    await outro();
  }

  async function specialScene() {
    var aw = S.res.awards;
    var T = title('Special awards', 'Because every juror deserves a moment on stage');
    await titleIn(T);
    var g = L.awards, n = aw.length;
    var cards = aw.map(function (a, i) {
      var d = el('div', 'award ' + g.dir);
      if (g.dir === 'row') {             // side by side, one row
        var w = Math.min(330, (L.W - 200 - (n - 1) * g.gap) / n), x0 = (L.W - (n * w + (n - 1) * g.gap)) / 2;
        px(d, { left: x0 + i * (w + g.gap), top: g.y, width: w, height: g.h, fontSize: w / 11 });
      } else {                           // stacked, icon on the left
        var h = Math.min(260, (L.H - g.y - 110 - (n - 1) * g.gap) / n);
        px(d, { left: g.x, top: g.y + i * (h + g.gap), width: g.w, height: h, fontSize: Math.min(38, h / 6.6) });
      }
      var icon = ART.icons[a.id] ? '<img class="ic" src="' + ART.uri(ART.icons[a.id]) + '" alt="">' : '';
      d.innerHTML = icon + '<div class="at"></div><div class="aw"></div><div class="al"></div>';
      $('.at', d).textContent = a.title;
      $('.aw', d).textContent = a.winners.length ? a.winners.join(' & ') : '—';
      $('.al', d).textContent = a.line;
      d.style.opacity = 0;
      return d;
    });
    for (var i = 0; i < cards.length; i++) {
      (function (d) {
        A.ding();
        tween(0.75, function (e) {
          d.style.opacity = Math.min(1, e * 2);
          d.style.transform = 'perspective(900px) rotateY(' + (1 - e) * 90 + 'deg) scale(' + lerp(0.7, 1, e) + ')';
        }, E.outBack);
        later(0.35, function () { var c = centerOf(d); FX.confetti(c[0], c[1], 60, false); });
      })(cards[i]);
      await wait(2.3);
    }
    T.set('Congratulations to all of them');
    FX.cannon('l', S.fruits, 8); FX.cannon('r', S.fruits, 8);
    await wait(3);
    await outro();
  }

  async function finaleScene() {
    var nextYear = /^\d{4}$/.test(String(S.data.edition)) ? 'a happy ' + (Number(S.data.edition) + 1) : 'a happy new year';
    var T = title('Congratulations!', 'To every winner, and to every juror who scored all ' + S.res.stats.ladies + ' ladies');
    if (S.data.separateEntries) T.set('To every winner, and to every juror who scored all ' + S.data.ladies.length + ' days, twice');
    await titleIn(T);
    var m = el('div', 'fin');
    px(m, { top: L.finY });
    m.innerHTML = '<div class="a"></div><div class="b"></div>';
    textSpan($('.a', m), 'Merry Christmas');
    textSpan($('.b', m), 'and ' + nextYear + '!');
    fit($('.a', m), L.W - 140, 40); fit($('.b', m), L.W - 140, 30);
    m.style.opacity = 0;
    if (!M.active()) A.fanfare();
    var W = window.innerWidth, H = window.innerHeight;
    for (var i = 0; i < 18; i++) {
      later(i * 0.4 + Math.random() * 0.3, function () { FX.firework(W * (0.1 + Math.random() * 0.8), H * (0.08 + Math.random() * 0.35)); });
    }
    later(0.2, function () { FX.cannon('l', S.fruits, 14); FX.cannon('r', S.fruits, 14); });
    later(2.5, function () { FX.rain(S.fruits, 36); });
    later(4.5, function () { FX.cannon('l', S.fruits, 12); FX.cannon('r', S.fruits, 12); });
    await tween(1, function (e) { m.style.opacity = e; m.style.transform = 'scale(' + lerp(0.5, 1, e) + ')'; }, E.outBack);
    every(function (t) { m.style.transform = 'scale(' + (1 + Math.sin(t * 3) * 0.03) + ')'; });
    await wait(7);
  }

  function creditsHTML() {
    var d = S.data, res = S.res;
    var row = function (a, b, extra) {
      return '<div class="row"><span class="a">' + esc(a) + '</span><span class="b">' + esc(b) + (extra ? ' <i>' + esc(extra) + '</i>' : '') + '</span></div>';
    };
    var ladyRows = function (rows) {
      return rows.map(function (r) {
        return row('#' + r.rank, r.lady.name, (r.lady.day && !d.separateEntries ? 'Day\u00a0' + r.lady.day + ' · ' : '') + r.avg.toFixed(2) + '\u00a0avg' + (r.tens ? ' · ' + r.tens + '×\u00a010' : ''));
      }).join('');
    };
    var sec = function (h, sub, body) {
      return '<section><h3>' + esc(h) + '</h3>' + (sub ? '<div class="cs">' + esc(sub) + '</div>' : '') + body + '</section>';
    };
    var html = '<div class="open"><div class="ct">' + esc(((d.title || 'Xmas BBs') + ' ' + (d.edition || '')).trim()) + '</div><div class="cs">Final results</div></div>';
    res.cats.forEach(function (c) { html += sec(c.category.label, [c.category.calendar, c.category.trophy].filter(Boolean).join(' · '), ladyRows(c.rows)); });
    if (res.overall) html += sec(res.overall.label, 'Overall · all categories added up', ladyRows(res.overall.rows));
    html += sec('The jury', 'Golden Eye standings', res.jury.map(function (j) {
      return row('#' + j.rank, j.participant.name, j.match + '%\u00a0match · gave\u00a0' + j.avg.toFixed(2) + '\u00a0on\u00a0average');
    }).join(''));
    html += sec('Personal 10s', 'Every juror’s own winners', res.jury.slice().sort(function (a, b) {
      return String(a.participant.name).localeCompare(String(b.participant.name));
    }).map(function (j) {
      return row(j.participant.name, res.cats.map(function (c) {
        var ls = j.tens[c.category.id] || [];
        return (c.category.short || c.category.id) + '\u00a0·\u00a0' + (ls.length ? ls.map(function (l) { return (l.short || l.name).replace(/ /g, '\u00a0'); }).join(', ') : '—');
      }).join('   '));
    }).join(''));
    html += sec('Special awards', '', res.awards.map(function (a) {
      return row(a.title, a.winners.length ? a.winners.join(' & ') : '—');
    }).join(''));
    html += sec('Crew', '', [
      ['Directed by', 'Santa Claus'], ['Scores audited by', 'Rudolph'], ['Bell ringing', 'The Elves’ Union'],
      ['Peach polishing', 'Mrs Claus'], ['Fireworks', 'North Pole Fire Brigade'], ['Catering', 'Mulled wine & mince pies']
    ].concat(M.TRACKS.opening.credit ? [['Opening song', M.TRACKS.opening.credit]] : [])
      .concat(M.TRACKS.closing.credit ? [['Closing song', M.TRACKS.closing.credit]] : [])
      .map(function (x) { return row(x[0], x[1]); }).join(''));
    html += '<p class="disc">No bells or peaches were harmed in the making of this ceremony.</p>';
    html += '<div class="the-end"><div class="ct">The end</div><div class="cs">See you next Christmas</div><div class="btns"><button type="button" data-act="replay">Watch again</button>' +
      (d.scorecardUrl ? '<a href="' + esc(d.scorecardUrl) + '" target="_blank" rel="noopener">Open the scorecard</a>' : '') + '</div></div>';
    return html;
  }

  async function creditsScene() {
    var cr = $('#credits');
    cr.innerHTML = '';
    cr.classList.add('on');
    await tween(1.2, function (e) { cr.style.opacity = e; });
    var roll = el('div', 'roll', creditsHTML(), cr);
    if (!M.active()) A.jingle();
    var vh = cr.clientHeight, end = $('.the-end', roll);
    var startY = vh * 0.92, endY = -(end.offsetTop + end.offsetHeight / 2 - vh / 2);
    var speed = Math.max(48, vh / 13);
    roll.style.transform = 'translateY(' + startY + 'px)';
    await tween((startY - endY) / speed, function (e) { roll.style.transform = 'translateY(' + lerp(startY, endY, e) + 'px)'; }, E.linear);
    later(4, function () { A.stopJingle(); });
    await wait(4.2);
  }

  /* ================= curtain, runner, controls ================= */

  function setCurtain(c) {
    $('#curtain .l').style.transform = 'translateX(' + (c - 1) * 100 + '%)';
    $('#curtain .r').style.transform = 'translateX(' + (1 - c) * 100 + '%)';
  }

  var runId = 0, current = 0, running = false, ended = false;

  function clearCredits() {
    var cr = $('#credits');
    cr.classList.remove('on'); cr.style.opacity = 0; cr.innerHTML = '';
  }

  function prep(sc) {
    stage.innerHTML = ''; stage.style.opacity = 1;
    if (sc.id !== 'credits') clearCredits();
    if (sc.id !== 'intro') setCurtain(0);
    hideOverlay();
  }

  async function run(from) {
    var my = ++runId;
    running = true; ended = false;
    document.body.classList.add('show-on');
    for (var i = from; i < S.scenes.length; i++) {
      if (my !== runId) return;
      current = i;
      updateHud();
      prep(S.scenes[i]);
      M.setLoop(true);
      if (A.isOn()) M.play(S.scenes[i].music || 'opening');
      try { await S.scenes[i].play(); } catch (e) { if (e !== SKIP) console.error(e); }
      if (my !== runId) return;
    }
    running = false; ended = true;
    M.setLoop(false);
    document.body.classList.remove('show-on');
    updateHud();
  }

  function jump(i) {
    if (!S.res) return;
    i = Math.max(0, Math.min(S.scenes.length - 1, i));
    token++;
    A.stopAll();
    if (clock.paused) setPaused(false);
    $('#hud').hidden = false;
    run(i);
  }

  function setPaused(p) {
    clock.paused = p;
    document.body.classList.toggle('paused', p);
    if (p) { A.pause(); M.pause(); } else { A.resume(); M.resume(); }
    updateHud();
  }

  function hud() { return $('#hud'); }

  function buildHud() {
    var h = hud();
    h.innerHTML = '<button type="button" data-a="prev" aria-label="Previous chapter" title="Previous chapter">' + ART.ui.prev + '</button>' +
      '<button type="button" data-a="play" aria-label="Pause" title="Pause (space)">' + ART.ui.pause + '</button>' +
      '<button type="button" data-a="next" aria-label="Next chapter" title="Next chapter">' + ART.ui.next + '</button>' +
      '<button type="button" data-a="sound" aria-label="Turn sound on" title="Music and sound (M)">' + ART.ui.soundOff + '</button>' +
      '<button type="button" data-a="menu" aria-label="Chapters" title="Chapters">' + ART.ui.list + '</button>' +
      '<div class="menu" hidden></div>';
    h.addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (!b) return;
      var a = b.getAttribute('data-a');
      if (a === 'prev') jump(current - 1);
      else if (a === 'next') { if (current < S.scenes.length - 1) jump(current + 1); }
      else if (a === 'play') { if (ended) jump(0); else setPaused(!clock.paused); }
      else if (a === 'sound') toggleSound();
      else if (a === 'menu') { var m = $('.menu', h); m.hidden = !m.hidden; }
      else if (a === 'go') { $('.menu', h).hidden = true; jump(Number(b.getAttribute('data-i'))); }
    });
    var idle;
    var wake = function () {
      document.body.classList.remove('idle');
      clearTimeout(idle);
      idle = setTimeout(function () { document.body.classList.add('idle'); }, 3500);
    };
    ['pointermove', 'pointerdown', 'keydown'].forEach(function (ev) { window.addEventListener(ev, wake); });
    wake();
    window.addEventListener('keydown', function (ev) {
      if (!S.res || !running && !ended) return;
      if (ev.key === ' ') { ev.preventDefault(); if (ended) jump(0); else setPaused(!clock.paused); }
      else if (ev.key === 'ArrowRight') jump(current + 1);
      else if (ev.key === 'ArrowLeft') jump(current - 1);
      else if (ev.key === 'm' || ev.key === 'M') toggleSound();
    });
    $('#credits').addEventListener('click', function (ev) {
      if (ev.target.closest('[data-act="replay"]')) jump(0);
    });
  }

  function toggleSound() {
    if (A.isOn()) { A.disable(); M.stop(); }
    else { A.enable(); if (S.scenes.length && (running || ended)) { M.play(S.scenes[current].music || 'opening'); checkSongs(); } }
    updateHud();
  }

  function updateHud() {
    var h = hud();
    if (!h.firstChild) return;
    var play = $('[data-a="play"]', h);
    play.innerHTML = clock.paused || ended ? ART.ui.play : ART.ui.pause;
    play.setAttribute('aria-label', ended ? 'Watch again' : clock.paused ? 'Play' : 'Pause');
    var snd = $('[data-a="sound"]', h);
    snd.innerHTML = A.isOn() ? ART.ui.soundOn : ART.ui.soundOff;
    snd.setAttribute('aria-label', A.isOn() ? 'Turn sound off' : 'Turn sound on');
    snd.classList.toggle('nudge', !A.isOn() && running);
    $('.menu', h).innerHTML = S.scenes.map(function (sc, i) {
      return '<button type="button" data-a="go" data-i="' + i + '"' + (i === current && (running || ended) ? ' class="cur"' : '') + '>' + esc(sc.name) + '</button>';
    }).join('');
  }

  /* ================= overlays: start & locked ================= */

  var countdown = null;
  function hideOverlay() {
    clearInterval(countdown);
    var ov = $('#overlay');
    ov.className = ''; ov.innerHTML = '';
  }

  function showStart() {
    setCurtain(1);
    var d = S.data, st = S.res.stats;
    var ov = $('#overlay');
    ov.className = 'show';
    ov.innerHTML = '<div class="panel start"><div class="kick">The votes are in</div><h1></h1>' +
      '<p></p><button type="button" class="go">Start the ceremony</button>' +
      '<div class="auto">Starts by itself in <b>12</b> s · press start for the music</div></div>';
    $('h1', ov).textContent = ((d.title || 'Xmas BBs') + ' ' + (d.edition || '')).trim();
    var cats = S.data.categories.map(function (c) { return c.short || c.label || c.id; }).join(' and ');
    $('p', ov).textContent = 'All ' + st.jurors + ' jurors have scored all ' + S.data.ladies.length + ' ' + (S.data.entryNoun || 'ladies') +
      ' in ' + cats + ' and handed out their personal 10s. The trophies are polished.';
    var left = 12;
    countdown = setInterval(function () {
      left--;
      var b = $('.auto b', ov);
      if (b) b.textContent = left;
      if (left <= 0) begin(false);
    }, 1000);
    $('.go', ov).addEventListener('click', function () { begin(true); });
  }

  // Tell the viewer when the songs can't play here (Claude's preview, a blocked network, or an embed-blocked video)
  var toastTimer = null, songsChecked = false;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 7000);
  }
  function checkSongs() {
    if (songsChecked) return;
    songsChecked = true;
    var tries = 0;
    (function look() {
      var st = M.status();
      if (st === 'playing') return;
      if (st === 'unavailable' || ++tries > 3) {
        toast('The songs can’t play on this page, so you’re hearing the stand-in music. On the scorecard’s own site they play from YouTube.');
        return;
      }
      setTimeout(look, 2500);
    })();
  }

  function begin(withSound) {
    clearInterval(countdown);
    if (withSound) { A.enable(); M.play('opening'); checkSongs(); }   // inside the click, so the browser allows sound
    jump(0);
  }

  function showLoading() {
    setCurtain(1);
    var ov = $('#overlay');
    ov.className = 'show';
    ov.innerHTML = '<div class="panel loading"><div class="kick">One moment</div><h1>Counting the votes…</h1></div>';
  }

  function showLocked(gate, data) {
    setCurtain(1);
    $('#hud').hidden = true;
    var ov = $('#overlay');
    ov.className = 'show';
    var catNames = data.categories.map(function (c) { return c.short || c.label || c.id; }).join(' and ');
    var pct = gate.total ? Math.round(gate.doneCount / gate.total * 100) : 0;
    var list = gate.jurors.slice().sort(function (a, b) { return (a.done - b.done) || String(a.name).localeCompare(String(b.name)); });
    ov.innerHTML = '<div class="panel locked"><img class="lk" src="' + ART.uri(ART.lock.replace(' class="lock"', '')) + '" alt="">' +
      '<h1>The ceremony is locked</h1><p class="why"></p>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div><div class="cnt"></div><ul class="jl"></ul><p class="note"></p></div>';
    var oneTen = !data.rules || data.rules.maxTens === 1 || data.rules.tensPerCategory === 1 || data.rules.maxTens === undefined;
    $('.why', ov).textContent = 'It opens the moment every juror has scored all ' + data.ladies.length + ' ' + (data.entryNoun || 'ladies') + ' in ' + catNames +
      ' and given ' + (oneTen ? 'exactly one 10' : 'at least one 10') + ' in each.';
    $('.cnt', ov).textContent = gate.doneCount + ' of ' + gate.total + ' jurors ready';
    var ul = $('.jl', ov);
    list.forEach(function (j) {
      var li = document.createElement('li');
      li.className = j.done ? 'ok' : 'wait';
      li.innerHTML = '<b></b><span></span>';
      $('b', li).textContent = j.name + (j.initials && j.initials !== j.name ? ' (' + j.initials + ')' : '');
      $('span', li).textContent = j.done ? 'Ready' : j.issues.join(' · ');
      ul.appendChild(li);
    });
    $('.note', ov).textContent = data.unlockNote || '';
  }

  /* ================= public API ================= */

  function load(data, res) {
    S.data = data; S.res = res;
    var fr = data.categories.map(function (c) { return c.fruit; }).filter(function (f) { return FRUITS.indexOf(f) >= 0; });
    S.fruits = fr.length ? fr : ['bells', 'peach'];
    // music: the opening song plays through the ladies' trophies, the closing song from the jurors' awards to the end
    var scenes = [{ id: 'intro', name: 'Opening', play: introScene, music: 'opening' }];
    res.cats.forEach(function (c) { scenes.push({ id: c.category.id, name: c.category.label || c.category.id, play: categoryScene(c.category.id), music: 'opening' }); });
    if (res.overall) scenes.push({ id: 'overall', name: res.overall.label, play: categoryScene('overall'), music: 'opening' });
    if (res.jury.length) scenes.push({ id: 'jury', name: 'The Golden Eye', play: juryScene, music: 'closing' });
    if (res.awards.length) scenes.push({ id: 'special', name: 'Special awards', play: specialScene, music: 'closing' });
    scenes.push({ id: 'finale', name: 'Finale', play: finaleScene, music: 'closing' });
    scenes.push({ id: 'credits', name: 'Final results', play: creditsScene, music: 'closing' });
    S.scenes = scenes;
    current = 0; ended = false;
    updateHud();
  }

  function reset() {
    token++; runId++;
    running = false; ended = false;
    A.stopAll(); FX.clear(); M.stop();
    if (clock.paused) setPaused(false);
    stage.innerHTML = ''; stage.style.opacity = 1;
    clearCredits(); hideOverlay(); setCurtain(1);
    document.body.classList.remove('show-on');
    $('#hud').hidden = true;
    S.data = null; S.res = null; S.scenes = [];
  }

  layout();
  window.addEventListener('resize', function () {
    var changed = layout();
    if (changed && running) jump(current);
  });
  FX.onBurst = function () { A.pop(); };
  buildHud();
  requestAnimationFrame(frame);

  return {
    load: load, reset: reset, showStart: showStart, showLocked: showLocked, showLoading: showLoading, jump: jump,
    // for testing / screenshots
    debug: {
      clock: clock,
      scenes: function () { return S.scenes.map(function (s) { return s.id; }); },
      state: function () { return { current: current, running: running, ended: ended, t: clock.t }; },
      setPaused: setPaused
    }
  };
})();

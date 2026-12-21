/* Xmas BBs — canvas effects: snow, fireworks, flying fruit, confetti, champagne. Screen coordinates. */
window.XmasFX = (function () {
  'use strict';
  var back = document.getElementById('fx-back'), front = document.getElementById('fx');
  var bx = back.getContext('2d'), fx = front.getContext('2d');
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var K = reduced ? 0.3 : 1;
  var W = 0, H = 0, U = 1, AREA = 1;
  var snow = [], P = [], sprites = {};
  var PAL = [['#ffd84a', '#fff3b0'], ['#ff4d6d', '#ffc2cf'], ['#3ddc84', '#d0ffe0'], ['#7ab8ff', '#dcecff'],
    ['#ffffff', '#ffe9b8'], ['#ff9f1c', '#ffd6a0'], ['#d77bff', '#f3d6ff']];
  var CONF = ['#ffcf3f', '#ff3355', '#2fd47a', '#ffffff', '#5aa9ff', '#ff8a3d'];
  var api = { onBurst: null };
  var rand = function (a, b) { return a + Math.random() * (b - a); };

  function sprite(name, src, w, h) {
    var img = new Image();
    img.onload = function () {
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      sprites[name] = c;
    };
    img.src = src;
  }

  function resize() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    U = Math.max(0.45, Math.min(W, H) / 900);
    AREA = Math.max(0.45, Math.min(1, W * H / (1440 * 900)));
    [back, front].forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
    bx.setTransform(dpr, 0, 0, dpr, 0, 0); fx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(Math.min(170, W * H / 8000) * K);
    snow.length = 0;
    for (var i = 0; i < n; i++) {
      snow.push({ x: rand(0, W), y: rand(0, H), r: rand(0.8, 3.1), v: rand(18, 55), ph: rand(0, 6.28), a: rand(0.3, 0.8) });
    }
  }

  function add(p) { if (P.length < 2600) { p.t = 0; P.push(p); } }

  function step(dt) {
    var i, p, s;
    bx.clearRect(0, 0, W, H);
    bx.fillStyle = '#fff';
    for (i = 0; i < snow.length; i++) {
      s = snow[i];
      s.y += s.v * dt; s.ph += dt * 0.8;
      if (s.y > H + 4) { s.y = -4; s.x = rand(0, W); }
      bx.globalAlpha = s.a;
      bx.beginPath(); bx.arc(s.x + Math.sin(s.ph) * 12, s.y, s.r, 0, 6.2832); bx.fill();
    }
    bx.globalAlpha = 1;

    for (i = P.length - 1; i >= 0; i--) {
      p = P[i];
      p.t += dt;
      if (p.k === 'rocket') {
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (dt > 0) add({ k: 's', x: p.x, y: p.y, vx: rand(-15, 15) * U, vy: 30 * U, life: 0.45, c: '#ffcf7a', r: 1.6, g: 30 * U, drag: 0.92 });
        if (p.vy >= -25 * U) { explode(p.x, p.y, p.pal); P[i] = P[P.length - 1]; P.pop(); continue; }
      } else {
        p.vy += (p.g || 0) * dt;
        if (p.drag) { var d = Math.pow(p.drag, dt * 60); p.vx *= d; p.vy *= d; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.vr) p.rot += p.vr * dt;
      }
      if (p.t >= p.life || p.y > H + 160 || p.x < -260 || p.x > W + 260) { P[i] = P[P.length - 1]; P.pop(); }
    }

    fx.clearRect(0, 0, W, H);
    fx.globalCompositeOperation = 'lighter';
    for (i = 0; i < P.length; i++) {
      p = P[i];
      if (p.k !== 's' && p.k !== 'rocket') continue;
      var a = p.k === 'rocket' ? 1 : Math.max(0, 1 - p.t / p.life);
      if (p.tw) a *= 0.45 + 0.55 * Math.abs(Math.sin(p.t * 22 + p.x));
      fx.globalAlpha = a;
      fx.fillStyle = p.c;
      fx.beginPath(); fx.arc(p.x, p.y, p.r * U, 0, 6.2832); fx.fill();
    }
    fx.globalCompositeOperation = 'source-over';
    for (i = 0; i < P.length; i++) {
      p = P[i];
      if (p.k === 'f') {
        var sp = sprites[p.n];
        if (!sp) continue;
        fx.globalAlpha = Math.max(0, Math.min(1, (p.life - p.t) / 0.5));
        var w = p.size, h = w * sp.height / sp.width;
        fx.save(); fx.translate(p.x, p.y); fx.rotate(p.rot); fx.drawImage(sp, -w / 2, -h / 2, w, h); fx.restore();
      } else if (p.k === 'c') {
        fx.globalAlpha = Math.max(0, Math.min(1, (p.life - p.t) / 0.6));
        var sy = Math.cos(p.t * p.fl);
        fx.save(); fx.translate(p.x, p.y); fx.rotate(p.rot);
        fx.fillStyle = p.c; fx.fillRect(-p.w / 2, -p.h / 2 * sy, p.w, p.h * sy);
        fx.restore();
      }
    }
    fx.globalAlpha = 1;
  }

  function explode(x, y, pal) {
    pal = pal || PAL[Math.floor(Math.random() * PAL.length)];
    var n = Math.round(rand(80, 130) * K), sp = rand(150, 270) * U, ring = Math.random() < 0.35;
    for (var i = 0; i < n; i++) {
      var ang = Math.random() * 6.2832;
      var v = ring ? sp * rand(0.9, 1) : sp * Math.sqrt(Math.random());
      add({ k: 's', x: x, y: y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, life: rand(1.1, 1.9),
        c: Math.random() < 0.7 ? pal[0] : pal[1], r: rand(1.5, 3), g: 90 * U, drag: 0.975, tw: Math.random() < 0.3 });
    }
    add({ k: 's', x: x, y: y, vx: 0, vy: 0, life: 0.2, c: '#fff6d8', r: 26, g: 0 });
    if (api.onBurst) api.onBurst();
  }

  // Rocket from below the screen, bursting near (tx, ty)
  function firework(tx, ty, pal) {
    var g = 380 * U, x0 = tx + rand(-0.06, 0.06) * W, y0 = H + 10;
    var vy = -Math.sqrt(2 * g * Math.max(60, y0 - ty)), tt = -vy / g;
    add({ k: 'rocket', x: x0, y: y0, vx: (tx - x0) / tt, vy: vy, g: g, life: 12, c: '#fff', r: 2.4, pal: pal });
  }

  function fruit(n, x, y, vx, vy, g, life) {
    var base = Math.min(W, H);
    add({ k: 'f', n: n, x: x, y: y, vx: vx, vy: vy, g: g, life: life, rot: rand(0, 6.28), vr: rand(-4.5, 4.5),
      size: base * rand(0.075, 0.13) * (n === 'peach' ? 1 : 1.25) });
  }

  // Fruit fired from a bottom corner, arcing across the stage
  function cannon(side, kinds, n) {
    n = Math.max(2, Math.round(n * K * AREA));
    var g = 950 * H / 900, dir = side === 'l' ? 1 : -1;
    for (var i = 0; i < n; i++) {
      var x = side === 'l' ? rand(-20, W * 0.06) : rand(W * 0.94, W + 20);
      var vy = -Math.sqrt(2 * g * H * rand(0.55, 0.95));
      fruit(kinds[i % kinds.length], x, H + 30, dir * W * rand(0.1, 0.42), vy, g, 4.5);
    }
  }

  // Fruit falling from the sky
  function rain(kinds, n) {
    n = Math.max(4, Math.round(n * K * AREA));
    var g = 180 * H / 900;
    for (var i = 0; i < n; i++) {
      fruit(kinds[i % kinds.length], rand(0, W), -rand(40, H * 0.9), rand(-40, 40), rand(60, 200), g, 9);
    }
  }

  function confetti(x, y, n, up) {
    n = Math.round(n * K);
    for (var i = 0; i < n; i++) {
      var ang = up === false ? rand(0, 6.28) : rand(-2.6, -0.55), v = rand(220, 620) * U;
      add({ k: 'c', x: x, y: y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, g: 420 * U, drag: 0.94,
        life: rand(2.4, 3.6), rot: rand(0, 6.28), vr: rand(-8, 8), fl: rand(6, 14),
        w: rand(7, 11) * U, h: rand(11, 18) * U, c: CONF[i % CONF.length] });
    }
  }

  function sparkle(x, y, n) {
    n = Math.round(n * K);
    for (var i = 0; i < n; i++) {
      var ang = rand(0, 6.28), v = rand(30, 160) * U;
      add({ k: 's', x: x + rand(-40, 40) * U, y: y + rand(-10, 10) * U, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 40 * U,
        life: rand(0.6, 1.3), c: Math.random() < 0.6 ? '#ffe27a' : '#ffffff', r: rand(1.2, 2.6), g: 40 * U, drag: 0.95, tw: true });
    }
  }

  // F1-style champagne spray from a point, dir = -1 (left) or 1 (right)
  function champagne(x, y, dir, n) {
    for (var i = 0; i < (n || 5); i++) {
      var ang = -Math.PI / 2 + dir * rand(0.25, 0.95), v = rand(380, 640) * U;
      add({ k: 's', x: x, y: y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, life: rand(1.0, 1.6),
        c: Math.random() < 0.5 ? '#fff8d8' : '#ffe27a', r: rand(1.6, 3.4), g: 800 * U, drag: 0.985 });
    }
  }

  function clear() { P.length = 0; }

  sprite('peach', window.XmasArt.fruitURI.peach, 160, 160);
  sprite('melons', window.XmasArt.fruitURI.melons, 210, 140);
  sprite('bells', window.XmasArt.fruitURI.bells, 198, 140);
  resize();

  api.resize = resize; api.step = step; api.firework = firework; api.burst = explode; api.cannon = cannon;
  api.rain = rain; api.confetti = confetti; api.sparkle = sparkle; api.champagne = champagne; api.clear = clear;
  api.count = function () { return P.length; };
  return api;
})();

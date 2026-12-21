/* Xmas BBs — synthesized sound effects (Web Audio, no files). Off until the viewer turns it on. */
window.XmasAudio = (function () {
  'use strict';
  var ctx = null, out = null, on = false, noiseBuf = null;
  var live = new Set(), jingleNodes = new Set(), jingleTimer = null;

  function init() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    out = ctx.createGain(); out.gain.value = 0.5;
    var comp = ctx.createDynamicsCompressor();
    out.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  function ok() { return on && ctx; }
  function enable() {
    if (!init()) return false;
    on = true;
    if (ctx.state === 'suspended') ctx.resume().catch(function () {});
    return true;
  }
  function disable() { on = false; stopAll(); }
  function isOn() { return on; }
  function pause() { if (ctx && ctx.state === 'running') ctx.suspend().catch(function () {}); }
  function resume() { if (ctx && on && ctx.state === 'suspended') ctx.resume().catch(function () {}); }

  function keep(n, set) {
    set = set || live;
    set.add(n);
    n.onended = function () { set.delete(n); };
    return n;
  }
  function stopSet(set) { set.forEach(function (n) { try { n.stop(); } catch (e) {} }); set.clear(); }
  function stopAll() { stopSet(live); stopJingle(); }

  function noise() { var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return keep(s); }
  function env(g, t, attack, peak, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  function drumroll(dur) {
    if (!ok()) return;
    var t = ctx.currentTime, s = noise();
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.6;
    var trem = ctx.createGain(); trem.gain.value = 0.5;
    var lfo = keep(ctx.createOscillator()); lfo.type = 'sine';
    lfo.frequency.setValueAtTime(14, t); lfo.frequency.linearRampToValueAtTime(24, t + dur);
    var depth = ctx.createGain(); depth.gain.value = 0.5;
    lfo.connect(depth); depth.connect(trem.gain);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.03, t);
    g.gain.exponentialRampToValueAtTime(0.3, t + dur);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.06);
    s.connect(bp); bp.connect(trem); trem.connect(g); g.connect(out);
    s.start(t); s.stop(t + dur + 0.08); lfo.start(t); lfo.stop(t + dur + 0.08);
  }

  function crash(big) {
    if (!ok()) return;
    var t = ctx.currentTime, s = noise();
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 4500;
    var g = ctx.createGain(); env(g, t, 0.004, big ? 0.55 : 0.3, big ? 2.2 : 1.1);
    s.connect(hp); hp.connect(g); g.connect(out); s.start(t); s.stop(t + 2.4);
    var o = keep(ctx.createOscillator());
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.4);
    var og = ctx.createGain(); env(og, t, 0.004, 0.7, 0.45);
    o.connect(og); og.connect(out); o.start(t); o.stop(t + 0.5);
  }

  function thump() {
    if (!ok()) return;
    var t = ctx.currentTime, o = keep(ctx.createOscillator());
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.2);
    var g = ctx.createGain(); env(g, t, 0.003, 0.5, 0.22);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3);
  }

  function tick() {
    if (!ok()) return;
    var t = ctx.currentTime, o = keep(ctx.createOscillator());
    o.type = 'square'; o.frequency.value = 2300;
    var g = ctx.createGain(); env(g, t, 0.001, 0.045, 0.025);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.04);
  }

  function whoosh() {
    if (!ok()) return;
    var t = ctx.currentTime, s = noise();
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(350, t); bp.frequency.exponentialRampToValueAtTime(3200, t + 0.45);
    var g = ctx.createGain(); env(g, t, 0.12, 0.22, 0.4);
    s.connect(bp); bp.connect(g); g.connect(out); s.start(t); s.stop(t + 0.6);
  }

  function ding() {
    if (!ok()) return;
    var t = ctx.currentTime;
    [1318.5, 1975.5, 2637].forEach(function (f, i) {
      var o = keep(ctx.createOscillator()); o.type = 'sine'; o.frequency.value = f;
      var g = ctx.createGain(); env(g, t, 0.004, 0.2 / (i + 1), 1.3);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 1.4);
    });
  }

  function pop() {
    if (!ok()) return;
    var t = ctx.currentTime, s = noise();
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    var g = ctx.createGain(); env(g, t, 0.002, 0.45, 0.35);
    s.connect(lp); lp.connect(g); g.connect(out); s.start(t); s.stop(t + 0.45);
    for (var i = 0; i < 7; i++) {
      var tt = t + 0.12 + Math.random() * 0.55, c = noise();
      var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000;
      var cg = ctx.createGain(); env(cg, tt, 0.001, 0.12, 0.03);
      c.connect(hp); hp.connect(cg); cg.connect(out); c.start(tt); c.stop(tt + 0.06);
    }
  }

  function note(f, t, d, type, vol, set) {
    var o = keep(ctx.createOscillator(), set); o.type = type; o.frequency.value = f;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.setValueAtTime(vol, t + Math.max(0.03, d - 0.08));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.02);
  }

  function fanfare() {
    if (!ok()) return;
    var t = ctx.currentTime + 0.02;
    var G4 = 392, C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5;
    [[G4, 0, 0.14], [G4, 0.16, 0.14], [G4, 0.32, 0.14], [C5, 0.48, 0.5], [E5, 1.0, 0.18], [G5, 1.2, 0.18]].forEach(function (n) {
      note(n[0], t + n[1], n[2], 'sawtooth', 0.09); note(n[0] / 2, t + n[1], n[2], 'square', 0.035);
    });
    [C5, E5, G5, C6].forEach(function (f) { note(f, t + 1.42, 1.7, 'sawtooth', 0.07); });
    note(C5 / 4, t + 1.42, 1.7, 'triangle', 0.18);
  }

  // Jingle Bells chorus (traditional, 1857) for the end credits.
  var C = 523.25, D = 587.33, E = 659.25, F = 698.46, G = 783.99;
  var MELODY = [
    [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 4],
    [F, 1], [F, 1], [F, 1.5], [F, 0.5], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5], [E, 1], [D, 1], [D, 1], [E, 1], [D, 2], [G, 2],
    [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 4],
    [F, 1], [F, 1], [F, 1], [F, 1], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5], [G, 1], [G, 1], [F, 1], [D, 1], [C, 4]
  ];
  var BASS = [130.81, 130.81, 130.81, 130.81, 174.61, 130.81, 146.83, 196, 130.81, 130.81, 130.81, 130.81, 174.61, 130.81, 196, 130.81];

  function jingle() {
    if (!ok()) return;
    stopJingle();
    var beat = 0.27, total = 64 * beat, t0 = ctx.currentTime + 0.15;
    var schedule = function () {
      if (!ok()) return;
      if (ctx.state === 'running') {
        var t = t0;
        MELODY.forEach(function (n) {
          note(n[0], t, n[1] * beat * 0.92, 'square', 0.05, jingleNodes);
          note(n[0] * 2, t, Math.min(0.12, n[1] * beat * 0.5), 'sine', 0.025, jingleNodes);
          t += n[1] * beat;
        });
        BASS.forEach(function (f, i) {
          note(f / 2, t0 + i * 4 * beat, beat * 0.9, 'triangle', 0.14, jingleNodes);
          note(f / 2 * 1.5, t0 + (i * 4 + 2) * beat, beat * 0.9, 'triangle', 0.1, jingleNodes);
        });
        t0 += total;
      }
      jingleTimer = setTimeout(schedule, Math.max(500, (t0 - ctx.currentTime - 1.5) * 1000));
    };
    schedule();
  }
  function stopJingle() {
    clearTimeout(jingleTimer); jingleTimer = null;
    stopSet(jingleNodes);
  }

  return {
    enable: enable, disable: disable, isOn: isOn, pause: pause, resume: resume, stopAll: stopAll,
    drumroll: drumroll, crash: crash, thump: thump, tick: tick, whoosh: whoosh, ding: ding, pop: pop,
    fanfare: fanfare, jingle: jingle, stopJingle: stopJingle
  };
})();

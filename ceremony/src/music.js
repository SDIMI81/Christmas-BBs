/*
 * Xmas BBs — the ceremony's songs, played with YouTube's player (the same way the scorecard plays its music).
 * Browsers only allow sound after a click, so the songs start with "Start the ceremony" or the sound button.
 * If YouTube can't play here (blocked, offline, or the video owner forbids embedding), the show falls back
 * to its own synthesized fanfare and Jingle Bells.
 */
window.XmasMusic = (function () {
  'use strict';

  // ---- Settings ----
  var TRACKS = {
    opening: { id: '_qDML_BCju8', credit: '' },                     // the opening and the BB / BT trophies
    closing: { id: 'd5GkgVhFeZY', credit: 'Written by one of us' }  // from the jurors' awards to the end credits
  };
  var VOLUME = 75, DUCKED = 22;    // ducked = quieter while the drums roll
  // -------------------

  var player = null, ready = false, failed = false, started = false;
  var want = null, loaded = null, cued = TRACKS.opening.id;
  var on = false, paused = false, ducked = false, loop = true;
  var vol = 0, fade = null;

  function setup() {
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () { if (prev) prev(); create(); };
    var s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = function () { failed = true; };
    document.head.appendChild(s);
  }

  function create() {
    try {
      player = new window.YT.Player('yt', {
        width: 200, height: 113, videoId: cued, host: 'https://www.youtube-nocookie.com',
        playerVars: { autoplay: 0, controls: 0, disablekb: 1, playsinline: 1, rel: 0 },
        events: {
          onReady: function () { ready = true; player.setVolume(0); if (on && want) apply(); },
          onStateChange: function (e) {
            if (e.data === 0 && on && !paused && loop) { player.seekTo(0); player.playVideo(); }
          },
          onError: function () { failed = true; }
        }
      });
    } catch (e) { failed = true; }
  }

  function level() { return ducked ? DUCKED : VOLUME; }

  function fadeTo(target, ms, done) {
    clearInterval(fade);
    var steps = Math.max(1, Math.round((ms || 900) / 50)), from = vol, i = 0;
    fade = setInterval(function () {
      i++;
      vol = Math.round(from + (target - from) * (i / steps));
      try { player.setVolume(vol); } catch (e) {}
      if (i >= steps) { clearInterval(fade); if (done) done(); }
    }, 50);
  }

  function apply() {
    if (!ready || failed || !on || !want) return;
    var id = TRACKS[want].id;
    try {
      player.unMute();
      if (!started) {                       // first play: must happen inside the click
        started = true; loaded = id; vol = 0; player.setVolume(0);
        if (id === cued) player.playVideo(); else player.loadVideoById(id);
        fadeTo(level(), 1500);
      } else if (loaded !== id) {            // change of song: fade out, swap, fade in
        fadeTo(0, 1200, function () {
          loaded = id; player.loadVideoById(id);
          fadeTo(level(), 1800);
        });
      } else {
        if (player.getPlayerState() !== 1) player.playVideo();
        fadeTo(level(), 700);
      }
    } catch (e) { failed = true; }
  }

  function play(key) { if (!TRACKS[key]) return; want = key; on = true; paused = false; apply(); }
  function stop() {
    on = false;
    if (!ready || failed) return;
    fadeTo(0, 500, function () { try { player.pauseVideo(); } catch (e) {} });
  }
  function pause() { paused = true; if (ready && !failed && on) try { player.pauseVideo(); } catch (e) {} }
  function resume() { paused = false; if (ready && !failed && on) try { player.playVideo(); } catch (e) {} }
  function duck(d) { ducked = d; if (on && ready && !failed && started) fadeTo(level(), d ? 400 : 900); }
  function setLoop(v) { loop = v; }
  // true when the songs are actually in charge of the music
  function active() { return on && ready && !failed; }

  // 'playing', 'waiting' (player still loading) or 'unavailable' (blocked, or the video can't be embedded)
  function status() { return failed ? 'unavailable' : !ready ? 'waiting' : 'playing'; }

  return { setup: setup, play: play, stop: stop, pause: pause, resume: resume, duck: duck, setLoop: setLoop, active: active, status: status, TRACKS: TRACKS };
})();

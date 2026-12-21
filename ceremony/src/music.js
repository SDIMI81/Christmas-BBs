/*
 * Xmas BBs — the ceremony's two songs.
 * Each song plays from an audio file in the music/ folder if one is set (no ads, no YouTube),
 * otherwise from YouTube, the same way the scorecard plays its music (YouTube may show an ad first).
 * Browsers only allow sound after a click, so the songs start with "Start the ceremony" or the sound button.
 * If a song can't play at all, the show falls back to its own synthesized fanfare and Jingle Bells.
 */
window.XmasMusic = (function () {
  'use strict';

  // ---- Settings ----
  // file: path to an .mp3 next to the ceremony page, e.g. 'music/closing.mp3'. Leave '' to use YouTube.
  var TRACKS = {
    opening: { file: '', youtube: '_qDML_BCju8' },   // opening + BB / BT trophies
    closing: { file: '', youtube: 'd5GkgVhFeZY' }    // jurors' awards to the end
  };
  // shown in the end credits under "Music"
  var CREDITS = ['We Are The Champions · Queen', 'Eye of the Tiger · Survivor'];
  var VOLUME = 75, DUCKED = 22;    // ducked = quieter while the drums roll
  // -------------------

  var on = false, paused = false, ducked = false, loop = true;
  var want = null, current = null, vol = 0, fade = null;

  /* ---- audio files ---- */
  var audios = {}, fileFailed = {}, unlocked = false;
  function audioFor(key) {
    if (!audios[key]) {
      var a = new Audio(TRACKS[key].file);
      a.preload = 'auto'; a.loop = true; a.volume = 0;
      a.addEventListener('error', function () { fileFailed[key] = true; });
      audios[key] = a;
    }
    return audios[key];
  }
  // iPhones only let an audio element play later if it was started once during a tap
  function unlockFiles() {
    if (unlocked) return;
    unlocked = true;
    Object.keys(TRACKS).forEach(function (k) {
      if (!TRACKS[k].file || k === want) return;
      var a = audioFor(k);
      var p = a.play();
      if (p && p.then) p.then(function () { if (current !== k) a.pause(); }, function () {});
    });
  }

  /* ---- YouTube ---- */
  var player = null, ytReady = false, ytFailed = false, ytStarted = false, ytLoaded = null, ytCued = null;
  function needsYouTube() { return Object.keys(TRACKS).some(function (k) { return !TRACKS[k].file && TRACKS[k].youtube; }); }
  function setup() {
    if (!needsYouTube()) return;
    var first = Object.keys(TRACKS).filter(function (k) { return !TRACKS[k].file && TRACKS[k].youtube; })[0];
    ytCued = TRACKS[first].youtube;
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () { if (prev) prev(); createPlayer(); };
    var s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = function () { ytFailed = true; };
    document.head.appendChild(s);
  }
  function createPlayer() {
    try {
      player = new window.YT.Player('yt', {
        width: 200, height: 113, videoId: ytCued, host: 'https://www.youtube-nocookie.com',
        playerVars: { autoplay: 0, controls: 0, disablekb: 1, playsinline: 1, rel: 0 },
        events: {
          onReady: function () { ytReady = true; player.setVolume(0); if (on && want && !TRACKS[want].file) start(want); },
          onStateChange: function (e) {
            if (e.data === 0 && on && !paused && loop && current && !TRACKS[current].file) { player.seekTo(0); player.playVideo(); }
          },
          onError: function () { ytFailed = true; }
        }
      });
    } catch (e) { ytFailed = true; }
  }

  /* ---- one interface over both kinds ---- */
  function ok(key) { return TRACKS[key].file ? !fileFailed[key] : (ytReady && !ytFailed); }
  function setVol(key, v) {
    try {
      if (TRACKS[key].file) audioFor(key).volume = Math.max(0, Math.min(1, v / 100));
      else if (ytReady) player.setVolume(v);
    } catch (e) {}
  }
  function halt(key) {
    try {
      if (TRACKS[key].file) audioFor(key).pause();
      else if (ytReady) player.pauseVideo();
    } catch (e) {}
  }
  function start(key) {
    current = key;
    try {
      if (TRACKS[key].file) {
        var a = audioFor(key);
        a.loop = loop;
        var p = a.play();
        if (p && p.catch) p.catch(function () { fileFailed[key] = true; });
      } else if (ytReady && !ytFailed) {
        var id = TRACKS[key].youtube;
        player.unMute();
        if (ytLoaded !== id) {
          if (!ytStarted && id === ytCued) player.playVideo(); else player.loadVideoById(id);
          ytLoaded = id;
        } else if (player.getPlayerState() !== 1) player.playVideo();
        ytStarted = true;
      }
    } catch (e) { if (TRACKS[key].file) fileFailed[key] = true; else ytFailed = true; }
  }
  function isPlaying(key) {
    try {
      if (TRACKS[key].file) return !audioFor(key).paused;
      return ytReady && player.getPlayerState() === 1;
    } catch (e) { return false; }
  }

  function level() { return ducked ? DUCKED : VOLUME; }
  function fadeTo(target, ms, done) {
    clearInterval(fade);
    var key = current, steps = Math.max(1, Math.round((ms || 900) / 50)), from = vol, i = 0;
    fade = setInterval(function () {
      i++;
      vol = Math.round(from + (target - from) * (i / steps));
      if (key) setVol(key, vol);
      if (i >= steps) { clearInterval(fade); if (done) done(); }
    }, 50);
  }

  function apply() {
    if (!on || !want) return;
    if (current && current !== want) {           // change of song: fade out, swap, fade in
      var old = current;
      fadeTo(0, 1200, function () {
        halt(old);
        vol = 0; setVol(want, 0); start(want);
        fadeTo(level(), 1800);
      });
    } else {
      if (!current) { vol = 0; setVol(want, 0); }
      if (!isPlaying(want)) start(want);
      fadeTo(level(), current ? 700 : 1500);
    }
  }

  function play(key) {
    if (!TRACKS[key]) return;
    want = key; on = true; paused = false;
    apply();          // first call happens inside the click, so the browser allows sound
    unlockFiles();
  }
  function stop() {
    on = false;
    if (!current) return;
    var key = current;
    fadeTo(0, 500, function () { halt(key); });
  }
  function pause() { paused = true; if (on && current) halt(current); }
  function resume() { paused = false; if (on && current) start(current); }
  function duck(d) { ducked = d; if (on && current) fadeTo(level(), d ? 400 : 900); }
  function setLoop(v) {
    loop = v;
    Object.keys(audios).forEach(function (k) { audios[k].loop = v; });
  }
  // true when the songs are actually in charge of the music
  function active() { return on && !!want && ok(want); }
  // 'playing', 'waiting' (YouTube still loading) or 'unavailable'
  function status() {
    if (!want) return 'waiting';
    if (TRACKS[want].file) return fileFailed[want] ? 'unavailable' : 'playing';
    return ytFailed ? 'unavailable' : !ytReady ? 'waiting' : 'playing';
  }

  return { setup: setup, play: play, stop: stop, pause: pause, resume: resume, duck: duck, setLoop: setLoop, active: active, status: status, TRACKS: TRACKS, CREDITS: CREDITS };
})();

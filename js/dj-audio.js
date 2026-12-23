'use strict';
(function () {
  var Context = window.AudioContext || window.webkitAudioContext;
  var Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  var context = null;
  var decoder = null;
  var buffers = new Map();
  var pending = new Map();
  var clips = new Map();
  var active = new Set();
  var fallbackVoices = new Set();
  var warming = false;

  function key(src) { return new URL(src, location.href).href; }
  function unlock() {
    if (!Context) return null;
    try {
      if (!context) context = new Context({ latencyHint: 'interactive' });
      if (context.state === 'suspended' || context.state === 'interrupted') context.resume().catch(function () {});
      return context;
    } catch (e) { return null; }
  }
  function getDecoder() {
    if (!decoder && Offline) decoder = new Offline(2, 1, 44100);
    return decoder || context;
  }
  function audioFor(src) {
    if (!clips.has(src)) {
      var audio = new Audio(src);
      audio.preload = 'auto';
      clips.set(src, audio);
    }
    return clips.get(src);
  }
  function leadingOffset(buffer) {
    // Remove only leading near-silence from one-shot pads. Keep a 3 ms lead-in
    // to preserve the attack; original files and long musical tracks are intact.
    var channels = [];
    for (var c = 0; c < buffer.numberOfChannels; c++) channels.push(buffer.getChannelData(c));
    var limit = Math.min(buffer.length, Math.floor(buffer.sampleRate * 0.5));
    for (var i = 0; i < limit; i++) {
      for (var ch = 0; ch < channels.length; ch++) {
        if (Math.abs(channels[ch][i]) > 0.00316) return Math.max(0, i / buffer.sampleRate - 0.003);
      }
    }
    return 0;
  }
  function prepare(src, track) {
    src = key(src);
    if (track) { audioFor(src); return Promise.resolve(null); }
    if (buffers.has(src)) return Promise.resolve(buffers.get(src));
    if (pending.has(src)) return pending.get(src);
    var decode = getDecoder();
    if (!decode) { audioFor(src); return Promise.resolve(null); }
    var promise = fetch(src).then(function (response) {
      if (!response.ok) throw new Error('DJ sample unavailable');
      return response.arrayBuffer();
    }).then(function (bytes) {
      return new Promise(function (resolve, reject) { decode.decodeAudioData(bytes, resolve, reject); });
    }).then(function (buffer) {
      var entry = { buffer: buffer, offset: leadingOffset(buffer) };
      buffers.set(src, entry); pending.delete(src); return entry;
    }).catch(function () { pending.delete(src); audioFor(src); return null; });
    pending.set(src, promise);
    return promise;
  }
  function fallback(src, track) {
    var base = audioFor(src);
    var voice = track ? base : base.cloneNode();
    if (track) { voice.pause(); try { voice.currentTime = 0; } catch (e) {} }
    else {
      fallbackVoices.add(voice);
      voice.addEventListener('ended', function () { fallbackVoices.delete(voice); });
    }
    var result = voice.play();
    if (result && result.catch) result.catch(function () { fallbackVoices.delete(voice); });
  }
  function play(src, track) {
    if (!src) return;
    src = key(src);
    var ctx = unlock();
    var entry = buffers.get(src);
    // Long tracks stream through a reused media element rather than reserving
    // tens of megabytes of PCM. Prepared pads play directly from decoded RAM.
    if (track || !ctx || !entry) {
      fallback(src, track);
      if (!track) prepare(src, false);
      return;
    }
    // A bounded voice count prevents a held key or frantic tapping from
    // accumulating hundreds of concurrent sources.
    if (active.size >= 32) { var oldest = active.values().next().value; try { oldest.stop(); } catch (e) {} active.delete(oldest); }
    var voice = ctx.createBufferSource();
    voice.buffer = entry.buffer;
    voice.connect(ctx.destination);
    voice.onended = function () { active.delete(voice); voice.disconnect(); };
    active.add(voice);
    voice.start(0, entry.offset);
  }
  function stop() {
    active.forEach(function (voice) { try { voice.stop(); } catch (e) {} });
    active.clear();
    fallbackVoices.forEach(function (audio) { audio.pause(); try { audio.currentTime = 0; } catch (e) {} });
    fallbackVoices.clear();
    clips.forEach(function (audio) { audio.pause(); try { audio.currentTime = 0; } catch (e) {} });
  }
  function sources() {
    var list = new Map();
    for (var i = 1; i <= 6; i++) list.set('/Project-Cult-Website/music/dj/cult' + i + '.mp3', false);
    document.querySelectorAll('.pascalpop__dj-right-btn[data-sound]').forEach(function (button) {
      list.set(button.getAttribute('data-sound'), button.getAttribute('data-pad-action') === 'track');
    });
    return Array.from(list, function (item) { return { src: item[0], track: item[1] }; });
  }
  function warm(includeTracks) {
    var list = sources();
    if (includeTracks) list.filter(function (item) { return item.track; }).forEach(function (item) { prepare(item.src, true); });
    if (warming) return;
    warming = true;
    var shorts = list.filter(function (item) { return !item.track; });
    var index = 0;
    function worker() {
      if (index >= shorts.length) return Promise.resolve();
      var item = shorts[index++];
      return prepare(item.src, false).then(worker);
    }
    Promise.all([worker(), worker()]).then(function () { warming = false; });
  }
  function init() {
    var connection = navigator.connection;
    if (!(connection && (connection.saveData || /(^|-)2g$/.test(connection.effectiveType)))) {
      var loader = new Promise(function (done) {
        if (!document.querySelector('.loader-container')) done();
        else document.addEventListener('cult:loader-finished', done, { once: true });
      });
      Promise.all([window.CultVisualsReady || Promise.resolve(true), loader]).then(function (results) {
        if (!results[0]) return;
        function backgroundWarm() {
          warm(false);
          if (window.CultBackgroundAudio && CultBackgroundAudio.warm) CultBackgroundAudio.warm();
        }
        if (window.requestIdleCallback) requestIdleCallback(backgroundWarm, { timeout: 3000 });
        else setTimeout(backgroundWarm, 1200);
      });
    }
    var popup = document.querySelector('.pascalpop__wrapper');
    if (popup) {
      var wasOpen = false;
      new MutationObserver(function () {
        var open = popup.classList.contains('is-open');
        if (open && !wasOpen) warm(true);
        if (!open && wasOpen) stop();
        wasOpen = open;
      }).observe(popup, { attributes: true, attributeFilter: ['class'] });
    }
    // Unlock on the actual gesture that opens the popup/chooses the DJ branch.
    document.addEventListener('pointerdown', function (event) {
      if (event.isTrusted && event.target.closest('.header__inner-el.el6,.pascalpop__wrapper')) unlock();
    }, { passive: true });
    window.addEventListener('pagehide', function () { stop(); if (context) context.suspend().catch(function () {}); });
  }
  window.CultDJ = { play: play, stop: stop, warm: warm, unlock: unlock };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

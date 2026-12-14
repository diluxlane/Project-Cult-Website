'use strict';
(function () {
  if (window.CultAudioRedirecting) return;
  var host = null;
  try { if (window.parent !== window) host = window.parent.CultPageHost; } catch (e) {}
  if (host) {
    var join = function () { host.bindPage(window); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', join);
    else join();
    return;
  }
  var KEY = 'cult-background-audio-v1';
  var saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  // A pagehide ticket resumes this tab's navigation/reload, not a newly opened
  // tab that happens to inherit a copy of sessionStorage from its opener.
  var wanted = saved.on === true && saved.resume === true;
  var resumeAt = Math.max(0, Number(saved.time) || 0);
  var positioned = false;
  var leaving = false;
  var staleRestore = false;
  var blocked = false;
  var playPending = false;
  var playGeneration = 0;
  var lastSave = 0;
  var controls = [];
  var connectedDocument = null;
  var audio = document.createElement('audio');
  audio.id = 'cult-background-audio';
  audio.hidden = true;
  audio.loop = true;
  audio.preload = wanted ? 'auto' : 'none';
  audio.setAttribute('playsinline', '');
  audio.src = '/music/Kanye West - On Sight.mp3';

  function save(resume) {
    if (staleRestore) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify({
        on: wanted, time: positioned ? audio.currentTime : resumeAt,
        resume: !!resume, savedAt: Date.now()
      }));
    } catch (e) {}
  }
  function update() {
    controls.forEach(function (control) {
      control.textContent = blocked && wanted ? '[play]' : wanted ? '[on]' : '[off]';
      control.setAttribute('aria-pressed', String(wanted && !blocked));
      control.setAttribute('aria-label', blocked && wanted ? 'Resume music' : wanted ? 'Pause music' : 'Play music');
    });
  }
  function position() {
    if (positioned || audio.readyState < 1) return;
    try {
      audio.currentTime = Number.isFinite(audio.duration) && audio.duration > 0 ? resumeAt % audio.duration : resumeAt;
      positioned = true;
    } catch (e) {}
  }
  function play() {
    if (!wanted || leaving || playPending) return;
    position();
    audio.preload = 'auto';
    // Call play() synchronously inside a user gesture when one is available.
    playPending = true;
    var generation = ++playGeneration;
    var promise = audio.play();
    if (promise && promise.then) promise.then(function () {
      if (generation !== playGeneration) return;
      playPending = false;
      if (!wanted || leaving) { audio.pause(); return; }
      blocked = false; update(); save(false);
    }, function () {
      if (generation !== playGeneration) return;
      playPending = false;
      if (wanted && !leaving) { blocked = true; update(); }
    });
    else { playPending = false; blocked = false; update(); }
  }
  function toggle() {
    if (wanted && !blocked) {
      wanted = false; blocked = false;
      playGeneration++; playPending = false;
      audio.pause(); update(); save(false);
    } else {
      wanted = true; blocked = false;
      update(); save(false); play();
    }
  }
  audio.addEventListener('loadedmetadata', function () { position(); });
  audio.addEventListener('timeupdate', function () {
    if (!leaving && performance.now() - lastSave > 1000) { lastSave = performance.now(); save(false); }
  });
  audio.addEventListener('error', function () { if (wanted) { blocked = true; update(); } });
  window.addEventListener('pagehide', function () { save(true); leaving = true; });
  window.addEventListener('pageshow', function (event) {
    if (event.persisted && window.CultPageHost) {
      leaving = false;
      if (wanted) play();
      return;
    }
    // The existing pageshow handlers reload bfcache restores. Do not overwrite
    // the latest page's resume position with this old document's position.
    if (event.persisted) { staleRestore = true; leaving = true; audio.pause(); }
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && !leaving) save(false); });

  function retryOnGesture(event) {
    if (!event.isTrusted || !wanted || !blocked || leaving) return;
    var target = event.target;
    if (target && target.closest && target.closest('[data-cult-sound]')) return;
    play();
  }
  function connect(doc) {
    if (doc === connectedDocument) return;
    if (connectedDocument) {
      ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (type) {
        connectedDocument.removeEventListener(type, retryOnGesture);
      });
    }
    connectedDocument = doc;
    ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (type) {
      doc.addEventListener(type, retryOnGesture, { passive: true });
    });
    controls = Array.from(doc.querySelectorAll('[data-cult-sound]'));
    controls.forEach(function (control) {
      control.setAttribute('role', 'button');
      control.addEventListener('click', function (event) { event.preventDefault(); toggle(); });
      control.addEventListener('keydown', function (event) {
        if (event.key === ' ') { event.preventDefault(); toggle(); }
      });
    });
    doc.querySelectorAll('[data-home-reload]').forEach(function (link) {
      link.addEventListener('click', function (event) {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        doc.defaultView.location.reload();
      });
    });
    update();
  }
  window.CultBackgroundAudio = { connect: connect, warm: function () { audio.preload = 'auto'; } };
  function init() {
    document.body.appendChild(audio);
    connect(document);
    update(); save(false);
    if (wanted) play();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

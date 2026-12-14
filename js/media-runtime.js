'use strict';
(function () {
  var manifest = window.CULT_MEDIA || { sources: {}, images: [] };
  var testVideo = document.createElement('video');
  var supportsWebm = !!testVideo.canPlayType('video/webm; codecs="vp9"');
  var videos = [];
  var refreshFrame = 0;
  var warmStarted = false;
  var finishVisuals;
  window.CultVisualsReady = new Promise(function (resolve) { finishVisuals = resolve; });
  var modeSelectors = '.lead__video,.footer-vid,.leadpop__video,.policy__ye-video,.error__bg';

  // Banded sources: phones get the small encode, tablets the mid one, large
  // screens the original. Falls back to the original when a band is missing.
  function viewportBand() {
    var w = window.innerWidth || document.documentElement.clientWidth || 1024;
    if (w <= 768) return 'mobile';
    if (w <= 1280) return 'mid';
    return '';
  }
  function bandSource(entry, band) {
    if (!band) return '';
    return supportsWebm ? (entry[band + 'Webm'] || '') : (entry[band + 'Mp4'] || '');
  }
  function resolve(url) {
    if (!url) return '';
    var entry = manifest.sources[url];
    if (!entry) return url;
    var banded = bandSource(entry, viewportBand());
    if (banded) return banded;
    // Native WebKit palette renders the regular-size H.264 mask, avoiding
    // enlarged VP9 textures on phone GPUs and broken SVG video filters.
    if (entry.asciiKey && window.CultNativePalette?.enabled) return entry.mp4;
    if (entry.asciiKey && window.CultAsciiCodecs) return CultAsciiCodecs.resolve(entry);
    return (!supportsWebm && entry.mp4) || entry.preferred || url;
  }
  function desiredSource(video) {
    var url = video.getAttribute('data-src') || video.getAttribute('src') || '';
    if (video.matches(modeSelectors)) {
      url = document.body.classList.contains('crazy-mode') ? url.replace('-Black', '-Green') : url.replace('-Green', '-Black');
    }
    return resolve(url);
  }
  function displayed(element) {
    if (!element || document.hidden) return false;
    for (var node = element; node && node !== document.body; node = node.parentElement) {
      var style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
    }
    return true;
  }
  function allowed(video) {
    if (video.getAttribute('data-video-only-crazy') === 'true' && !document.body.classList.contains('crazy-mode')) return false;
    return displayed(video);
  }
  function load(video, url, preload) {
    if (url) video.setAttribute('data-src', url);
    var raw = video.getAttribute('data-src') || video.getAttribute('src') || '';
    if (video.matches(modeSelectors)) {
      raw = document.body.classList.contains('crazy-mode') ? raw.replace('-Black', '-Green') : raw.replace('-Green', '-Black');
    }
    var posterEntry = manifest.sources[raw];
    if (posterEntry && posterEntry.poster && video.getAttribute('poster') !== posterEntry.poster) {
      video.setAttribute('poster', posterEntry.poster);
    }
    var src = desiredSource(video);
    if (!src) return;
    // Cross-origin video masks must remain readable by WebKit's GPU palette.
    // Set this before src/load(), including project changes before init.
    if (video.crossOrigin !== 'anonymous') video.crossOrigin = 'anonymous';
    video.preload = video._cultPrewarmed ? 'auto' : preload || 'auto';
    // A single load() per source change. Changing tabs/modes/visibility must
    // not keep throwing away buffers and re-starting the same download.
    if (video.getAttribute('src') !== src) {
      video.setAttribute('src', src);
      video.load();
    }
  }
  function play(video) {
    if (!video.paused || video._cultPlayPending) return;
    if (video.ended && video.getAttribute('data-video-no-loop') === 'true') return;
    video._cultPlayPending = true;
    var promise = video.play();
    if (promise && promise.then) {
      promise.then(function () { video._cultPlayPending = false; }, function () { video._cultPlayPending = false; });
    } else video._cultPlayPending = false;
  }
  function refresh() {
    refreshFrame = 0;
    videos.forEach(function (video) {
      if (!allowed(video)) { if (!video.paused) video.pause(); return; }
      var rect = video.getBoundingClientRect();
      var horizontal = rect.right > 0 && rect.left < innerWidth && rect.width > 0 && rect.height > 0;
      var inView = horizontal && rect.bottom > 0 && rect.top < innerHeight;
      var nearby = horizontal && rect.bottom > -600 && rect.top < innerHeight + 600;
      if (inView) {
        load(video, null, 'auto');
        var delay = Math.max(0, Number(video.getAttribute('data-video-delay-ms')) || 0);
        if (!video._cultVisibleSince) video._cultVisibleSince = performance.now();
        if (performance.now() - video._cultVisibleSince >= delay) play(video);
        else if (!video._cultDelayTimer) video._cultDelayTimer = setTimeout(function () { video._cultDelayTimer = 0; schedule(); }, delay);
      } else {
        video._cultVisibleSince = 0;
        if (!video.paused) video.pause();
        if (nearby && !navigator.connection?.saveData) load(video, null, 'metadata');
      }
    });
  }
  function schedule() {
    if (!refreshFrame) refreshFrame = requestAnimationFrame(refresh);
  }
  function setSource(video, url) {
    video.setAttribute('data-src', url);
    if (allowed(video) && video.getAttribute('src')) load(video, null, video.preload || 'metadata');
    schedule();
  }

  function warmDuringLoader() {
    if (warmStarted) return;
    warmStarted = true;
    if (!document.querySelector('.loader-container')) { finishVisuals(true); return; }
    var connection = navigator.connection;
    if (connection && (connection.saveData || /(^|-)2g$/.test(connection.effectiveType))) { finishVisuals(false); return; }

    function imageQueue(urls) {
      var index = 0;
      function worker() {
        if (index >= urls.length) return Promise.resolve();
        return new Promise(function (done) {
          var image = new Image(), timer = setTimeout(done, 15000);
          image.decoding = 'async'; image.fetchPriority = 'low';
          image.onload = image.onerror = function () { clearTimeout(timer); done(); };
          image.src = urls[index++];
        }).then(worker);
      }
      return Promise.all([worker(), worker(), worker()]);
    }
    function prime(video) {
      if (!video) return Promise.resolve(true);
      // Fill the actual on-page player's buffer, including hidden Crazy objects.
      // Offscreen playback remains paused; mode changes share the same ASCII mask.
      video._cultPrewarmed = true;
      return new Promise(function (done) {
        var settled = false;
        function finish(ok) {
          if (settled) return;
          settled = true; clearTimeout(timer);
          ['loadeddata','canplaythrough','progress'].forEach(function (name) { video.removeEventListener(name, check); });
          done(ok);
        }
        function check() {
          if (video.readyState >= 4) finish(true);
          else if (video.readyState >= 2 && video.buffered.length && video.buffered.end(0) >= Math.min(video.duration || 6, 6)) finish(true);
        }
        var timer = setTimeout(function () { finish(false); }, 20000);
        ['loadeddata','canplaythrough','progress'].forEach(function (name) { video.addEventListener(name, check); });
        load(video, null, 'auto'); check();
      });
    }
    // Planet starts immediately, with the first-screen object next. No audio
    // competes with these requests, and 404/project-page videos are not fetched.
    var principal = ['.motto__video','.main__alt-video','.award__vid','.services__video-alt','.lead__video'];
    var mediaReady = Promise.all(principal.map(function (selector) { return prime(document.querySelector(selector)); }));
    var pageImages = Array.from(new Set(Array.from(document.querySelectorAll('.wrapper img[src]'), function (img) { return img.getAttribute('src'); })));
    var imagesReady = imageQueue(pageImages);
    Promise.all([mediaReady, imagesReady, document.fonts ? document.fonts.ready : Promise.resolve()]).then(function (results) {
      var complete = results[0].every(Boolean);
      finishVisuals(complete);
      if (!complete) return;
      // Secondary visual assets become warm after the landing's principal media.
      imageQueue(manifest.images || []);
      document.querySelectorAll('.footer-vid,.leadpop__video,.pascalpop__wrong-vid').forEach(function (video) { prime(video); });
      document.dispatchEvent(new CustomEvent('cult:visuals-ready'));
    });
  }
  function init() {
    videos = Array.from(document.querySelectorAll('video'));
    videos.forEach(function (video) {
      video.muted = true; video.defaultMuted = true;
      video.setAttribute('muted', ''); video.setAttribute('playsinline', ''); video.setAttribute('webkit-playsinline', '');
      if (video.getAttribute('data-video-no-loop') === 'true') video.loop = false;
      video.addEventListener('loadeddata', schedule);
      video.addEventListener('error', function () {
        var raw = video.getAttribute('data-src') || '';
        var entry = manifest.sources[raw];
        if (entry && entry.asciiKey && window.CultAsciiCodecs) CultAsciiCodecs.fallback(entry);
        if (entry && entry.mp4 && video.getAttribute('src') !== entry.mp4) { video.setAttribute('src', entry.mp4); video.load(); schedule(); }
      });
    });
    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(schedule, { rootMargin: '600px', threshold: [0, 0.01, 0.5] });
      videos.forEach(function (video) { observer.observe(video); });
    }
    var mutationTimer;
    var mutations = new MutationObserver(function () {
      if (!mutationTimer) mutationTimer = setTimeout(function () { mutationTimer = 0; schedule(); }, 80);
    });
    var observed = new Set();
    videos.forEach(function (video) {
      for (var node = video; node; node = node.parentElement) {
        if (!observed.has(node)) {
          observed.add(node);
          mutations.observe(node, { attributes: true, attributeFilter: ['class', 'style', 'data-src', 'hidden'] });
        }
        if (node === document.body) break;
      }
    });
    document.addEventListener('transitionend', schedule);
    document.addEventListener('animationend', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('pageshow', schedule);
    document.addEventListener('visibilitychange', schedule);
    document.addEventListener('pointerdown', function () { refresh(); }, { passive: true });
    window.addEventListener('load', schedule);
    refresh(); warmDuringLoader();
  }
  window.CultMedia = { resolve: resolve, load: load, setSource: setSource, refresh: schedule };
  function boot() {
    if (window.CultAsciiCodecs) CultAsciiCodecs.ready.then(init, init);
    else init();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

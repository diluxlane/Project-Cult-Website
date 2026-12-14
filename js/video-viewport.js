'use strict';

(function () {
  // Media loading/playback is coordinated once by media-runtime.js.
  // Keep the original viewport-height behavior without resetting buffers.
  if (window.CultMedia) {
    function updateHeight() { document.documentElement.style.setProperty('--app-vh', innerHeight * 0.01 + 'px'); }
    updateHeight();
    window.addEventListener('resize', updateHeight, { passive: true });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', updateHeight, { passive: true });
    return;
  }
  var viewportRaf = null;
  var iosUnlockBound = false;
  var iosBootDone = false;

  function applyRealViewportHeight() {
    var h = window.innerHeight || document.documentElement.clientHeight || 0;
    if (!h) return;
    // Фиксируем реальную высоту viewport в CSS, чтобы не зависеть от quirks vh/dvh.
    document.documentElement.style.setProperty('--app-vh', h * 0.01 + 'px');
  }

  function scheduleViewportUpdate() {
    if (viewportRaf !== null) return;
    viewportRaf = requestAnimationFrame(function () {
      viewportRaf = null;
      applyRealViewportHeight();
    });
  }

  function isIpadPortraitSafari() {
    var root = document.documentElement;
    return !!(
      root &&
      root.classList.contains('cult-ipad-portrait') &&
      root.classList.contains('safari-no-text-noise')
    );
  }

  function isAppleMobileLikeDevice() {
    var ua = navigator.userAgent || '';
    var touchMac =
      navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1;
    return /iPhone|iPad|iPod/.test(ua) || touchMac;
  }

  function getIosMajorVersion() {
    var ua = navigator.userAgent || '';
    var m = ua.match(/(?:CPU (?:iPhone )?OS|iPhone OS)\s+(\d+)[._]?/i);
    if (!m) return 0;
    var v = parseInt(m[1], 10);
    return isNaN(v) ? 0 : v;
  }

  function getSafariVersionMajor() {
    var ua = navigator.userAgent || '';
    var m = ua.match(/Version\/(\d+)/i);
    if (!m) return 0;
    var v = parseInt(m[1], 10);
    return isNaN(v) ? 0 : v;
  }

  function isSafariEngine() {
    var ua = navigator.userAgent || '';
    if (/CriOS|FxiOS|EdgiOS|OPiOS|OPT\//.test(ua)) return false;
    return /Safari\//.test(ua) || /AppleWebKit\//.test(ua);
  }

  function isAppleMobileSafari() {
    return isAppleMobileLikeDevice() && isSafariEngine();
  }

  function isLegacyIosSafari() {
    if (!isAppleMobileSafari()) return false;
    var ua = navigator.userAgent || '';
    var touchMac =
      navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1;
    var iosMajor = getIosMajorVersion();
    if (iosMajor > 0) {
      return iosMajor <= 16;
    }
    if (touchMac) {
      var safariMajor = getSafariVersionMajor();
      return safariMajor > 0 && safariMajor <= 16;
    }
    return false;
  }

  function isElementInViewport(el) {
    if (!el || typeof el.getBoundingClientRect !== 'function') return false;
    var rect = el.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight;
  }

  function isCrazyOnlyVideo(video) {
    return !!(video && video.getAttribute && video.getAttribute('data-video-only-crazy') === 'true');
  }

  /** false — не добавлять loop (например футер: один проигрыш без зацикливания). */
  function wantsVideoLoop(video) {
    if (!video || !video.getAttribute) return true;
    var v = video.getAttribute('data-video-no-loop');
    return !(v === 'true' || v === '');
  }

  function forcePlayIosVisibleVideos() {
    if (!isLegacyIosSafari()) return;
    var videos = document.querySelectorAll('video');
    videos.forEach(function (video) {
      if (isCrazyOnlyVideo(video) && (!document.body || !document.body.classList.contains('crazy-mode'))) {
        return;
      }
      video.muted = true;
      video.defaultMuted = true;
      video.setAttribute('muted', '');
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      video.setAttribute('autoplay', '');
      if (wantsVideoLoop(video)) {
        video.setAttribute('loop', video.getAttribute('loop') !== null ? '' : '');
      } else {
        try {
          video.removeAttribute('loop');
        } catch (e) {}
      }
      try {
        if (typeof video.load === 'function') {
          video.load();
        }
      } catch (e) {}
      var attemptPlay = function () {
        video.play().catch(function () {});
      };
      attemptPlay();
      setTimeout(attemptPlay, 120);
      setTimeout(attemptPlay, 420);
      video.play().catch(function () {
        setTimeout(function () {
          video.play().catch(function () {});
        }, 120);
        setTimeout(function () {
          video.play().catch(function () {});
        }, 420);
      });
    });
  }

  function bootIosSafariAutoplay() {
    if (!isLegacyIosSafari() || iosBootDone) return;
    iosBootDone = true;
    var videos = document.querySelectorAll('video');
    videos.forEach(function (video) {
      if (isCrazyOnlyVideo(video) && (!document.body || !document.body.classList.contains('crazy-mode'))) {
        return;
      }
      video.muted = true;
      video.defaultMuted = true;
      video.setAttribute('muted', '');
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      video.setAttribute('autoplay', '');
      if (!video.hasAttribute('loop') && wantsVideoLoop(video)) {
        video.setAttribute('loop', '');
      }
      if (!wantsVideoLoop(video)) {
        try {
          video.removeAttribute('loop');
        } catch (e) {}
      }
      video.preload = 'auto';
      video.setAttribute('preload', 'auto');
      try {
        if (typeof video.load === 'function') {
          video.load();
        }
      } catch (e) {}
    });
    forcePlayIosVisibleVideos();
    setTimeout(forcePlayIosVisibleVideos, 250);
    setTimeout(forcePlayIosVisibleVideos, 800);
  }

  function bindIosAutoplayUnlock() {
    if (iosUnlockBound || !isLegacyIosSafari()) return;
    iosUnlockBound = true;

    function unlock() {
      forcePlayIosVisibleVideos();
      setTimeout(forcePlayIosVisibleVideos, 250);
      document.removeEventListener('touchstart', unlock, true);
      document.removeEventListener('click', unlock, true);
      document.removeEventListener('pointerdown', unlock, true);
    }

    document.addEventListener('touchstart', unlock, true);
    document.addEventListener('click', unlock, true);
    document.addEventListener('pointerdown', unlock, true);
  }

  function tryPlay(video, inView) {
    if (!inView) return;
    video.play().catch(function () {});
  }

  function bindVideo(video) {
    if (!video || video.nodeName !== 'VIDEO') return;
    if (isCrazyOnlyVideo(video) && (!document.body || !document.body.classList.contains('crazy-mode'))) {
      try {
        video.pause();
        video.preload = 'none';
        video.setAttribute('preload', 'none');
      } catch (e) {}
      return;
    }
    var delayMs = parseInt(video.getAttribute('data-video-delay-ms') || '0', 10);
    if (isNaN(delayMs) || delayMs < 0) delayMs = 0;
    var delayedStartTimer = null;

    if (isLegacyIosSafari()) {
      // На iOS Safari не привязываем видео к viewport, чтобы избежать нестабильного autoplay/pause.
      video.muted = true;
      video.defaultMuted = true;
      video.setAttribute('muted', '');
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      if (!video.hasAttribute('loop') && wantsVideoLoop(video)) {
        video.setAttribute('loop', '');
      }
      if (!wantsVideoLoop(video)) {
        try {
          video.removeAttribute('loop');
        } catch (e) {}
      }
      video.setAttribute('autoplay', '');
      video.preload = 'auto';
      video.setAttribute('preload', 'auto');
      try {
        if (typeof video.load === 'function') {
          video.load();
        }
      } catch (e) {}
      tryPlay(video, true);
      return;
    }

    if (video.getAttribute('data-video-viewport') === 'off') {
      if (delayMs > 0) {
        video.pause();
        video.preload = 'none';
        video.setAttribute('preload', 'none');
        setTimeout(function () {
          try {
            video.preload = 'auto';
            video.setAttribute('preload', 'auto');
            if (typeof video.load === 'function') video.load();
          } catch (e) {}
          tryPlay(video, true);
        }, delayMs);
        return;
      }
      // Без задержки: всегда грузим сразу (viewport отключён — как motto / work).
      try {
        video.preload = 'auto';
        video.setAttribute('preload', 'auto');
        if (typeof video.load === 'function') {
          video.load();
        }
      } catch (e) {}
      tryPlay(video, true);
      return;
    }

    video.preload = 'none';
    video.setAttribute('preload', 'none');

    var inView = false;
    var delayElapsed = delayMs <= 0;

    function clearDelayedStart() {
      if (delayedStartTimer !== null) {
        clearTimeout(delayedStartTimer);
        delayedStartTimer = null;
      }
    }

    function requestPlayInView() {
      if (!inView) return;
      if (delayMs <= 0) {
        delayElapsed = true;
        tryPlay(video, true);
        return;
      }
      if (delayElapsed) {
        tryPlay(video, true);
        return;
      }
      clearDelayedStart();
      delayedStartTimer = setTimeout(function () {
        delayedStartTimer = null;
        delayElapsed = true;
        if (!inView) return;
        tryPlay(video, true);
      }, delayMs);
    }

    function applyVisibility(entry) {
      inView = !!(entry && entry.isIntersecting);
      if (inView) {
        requestPlayInView();
      } else {
        clearDelayedStart();
        delayElapsed = delayMs <= 0;
        video.pause();
      }
    }

    video.addEventListener('loadeddata', function () {
      requestPlayInView();
    });

    if (typeof IntersectionObserver === 'undefined') {
      tryPlay(video, true);
      return;
    }

    var obs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.target !== video) return;
          applyVisibility(entry);
        });
      },
      {
        root: null,
        rootMargin: '80px 0px',
        threshold: [0, 0.15, 0.35]
      }
    );
    obs.observe(video);
  }

  function init() {
    applyRealViewportHeight();
    bootIosSafariAutoplay();
    bindIosAutoplayUnlock();
    var videos = document.querySelectorAll('video');
    if (!videos.length) return;
    videos.forEach(bindVideo);
    forcePlayIosVisibleVideos();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  window.addEventListener('resize', scheduleViewportUpdate, { passive: true });
  window.addEventListener('orientationchange', function () {
    setTimeout(applyRealViewportHeight, 120);
    setTimeout(forcePlayIosVisibleVideos, 220);
  });
  window.addEventListener('pageshow', forcePlayIosVisibleVideos);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      forcePlayIosVisibleVideos();
    }
  });
  if (window.visualViewport && typeof window.visualViewport.addEventListener === 'function') {
    window.visualViewport.addEventListener('resize', scheduleViewportUpdate, { passive: true });
  }
})();

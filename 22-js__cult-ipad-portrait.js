'use strict';

(function () {
  var stRefreshTimer = null;
  var lastLayoutState = null;
  var lastWidth = window.innerWidth;

  function scheduleScrollTriggerRefresh() {
    if (
      typeof window.ScrollTrigger === 'undefined' ||
      typeof window.ScrollTrigger.refresh !== 'function'
    ) {
      return;
    }
    if (stRefreshTimer !== null) {
      clearTimeout(stRefreshTimer);
    }
    stRefreshTimer = setTimeout(function () {
      stRefreshTimer = null;
      try {
        window.ScrollTrigger.refresh();
      } catch (e) {}
    }, 120);
  }

  function hasTouch() {
    return (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
  }

  function isIpadLike() {
    var ua = navigator.userAgent || '';
    var touchMac =
      navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1;
    return /iPad/.test(ua) || touchMac;
  }

  function update(forceRefresh) {
    var w = window.innerWidth;
    var h = window.innerHeight;
    var portrait = h >= w;
    var inRange = w >= 768 && w <= 1366;
    var shouldUseIpadPortraitLayout =
      hasTouch() && isIpadLike() && portrait && inRange;

    if (lastLayoutState !== shouldUseIpadPortraitLayout) {
      document.documentElement.classList.toggle(
        'cult-ipad-portrait',
        shouldUseIpadPortraitLayout
      );
      lastLayoutState = shouldUseIpadPortraitLayout;
      scheduleScrollTriggerRefresh();
      return;
    }

    if (forceRefresh) {
      scheduleScrollTriggerRefresh();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      update(true);
    });
  } else {
    update(true);
  }

  window.addEventListener('resize', function () {
    var currentWidth = window.innerWidth;
    // В мобильных браузерах высота viewport меняется при скролле из-за адресной строки.
    // Не делаем refresh на такие события, чтобы не ловить фризы.
    if (Math.abs(currentWidth - lastWidth) < 2) return;
    lastWidth = currentWidth;
    update(false);
  });

  window.addEventListener('orientationchange', function () {
    setTimeout(function () {
      lastWidth = window.innerWidth;
      update(true);
    }, 120);
  });
})();

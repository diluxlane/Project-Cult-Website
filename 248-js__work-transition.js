'use strict';

(function () {
  var STAGE_ONE_SCALE = 0.2;
  var STAGE_ONE_DURATION = 0.28;
  var STAGE_PAUSE_DURATION = 0.14;
  var STAGE_TWO_DURATION = 0.58;
  var TRANSITION_DURATION_MS = Math.round((STAGE_ONE_DURATION + STAGE_PAUSE_DURATION + STAGE_TWO_DURATION) * 1000) + 120;
  var isTransitionRunning = false;
  var didEnsureBackEntry = false;
  var pageHost = null;
  try { if (window.parent !== window) pageHost = window.parent.CultPageHost; } catch (e) {}

  function isIosSafari() {
    var ua = navigator.userAgent || '';
    if (!/iPhone|iPad|iPod/.test(ua)) return false;
    if (/CriOS|FxiOS|EdgiOS|OPiOS|OPT\//.test(ua)) return false;
    return /Safari\//.test(ua);
  }

  function isInternalWorkPageLink(anchor) {
    if (!anchor || anchor.tagName !== 'A') return false;
    var raw = (anchor.getAttribute('href') || '').trim();
    if (!raw || raw.charAt(0) === '#') return false;
    try {
      var resolved = new URL(raw, window.location.href);
      if (resolved.origin !== window.location.origin) return false;
      var path = resolved.pathname.replace(/\/+$/, '');
      var file = path.split('/').pop() || '';
      return /^(work|work\.html)$/i.test(file);
    } catch (e) {
      return false;
    }
  }

  var overlay = document.querySelector('.work__transition');
  var cards = document.querySelectorAll('.work__right-card');
  if (!overlay) return;

  function resetOverlayAndState() {
    isTransitionRunning = false;
    try {
      overlay.classList.remove('work__transition--active');
      overlay.style.transition = 'transform 1s ease';
      overlay.style.transform = 'translate(-50%, -50%) scale(0)';
      overlay.style.pointerEvents = 'none';
    } catch (e) {
      /* ignore */
    }
  }

  function goToWork(targetHref) {
    if (isTransitionRunning) return;
    isTransitionRunning = true;

    var dest = (typeof targetHref === 'string' && targetHref.trim())
      ? targetHref.trim()
      : '/work';

    // iOS Safari: если навигация происходит после timeout (анимация), браузер иногда НЕ добавляет запись в history,
    // и кнопка Back становится серой. Один раз явно создаём history-entry перед переходом.
    if (!pageHost && !didEnsureBackEntry && isIosSafari()) {
      didEnsureBackEntry = true;
      try {
        if (typeof history !== 'undefined' && typeof history.pushState === 'function') {
          history.pushState({ cult: 'home' }, '', window.location.href);
        }
      } catch (e) {
        /* ignore */
      }
    }

    overlay.classList.add('work__transition--active');
    overlay.style.transition = 'none';
    overlay.style.transform = 'translate(-50%, -50%) scale(0)';
    // Принудительный reflow, чтобы стартовая точка точно применилась перед этапами.
    void overlay.offsetWidth;

    overlay.style.transition = 'transform ' + STAGE_ONE_DURATION + 's ease-out';
    overlay.style.transform = 'translate(-50%, -50%) scale(' + STAGE_ONE_SCALE + ')';

    setTimeout(function () {
      overlay.style.transition = 'transform ' + STAGE_TWO_DURATION + 's cubic-bezier(0.22, 1, 0.36, 1)';
      overlay.style.transform = 'translate(-50%, -50%) scale(1)';
    }, Math.round((STAGE_ONE_DURATION + STAGE_PAUSE_DURATION) * 1000));

    setTimeout(function () {
      if (!pageHost || !pageHost.navigate(dest)) window.location.href = dest;
    }, TRANSITION_DURATION_MS);
  }

  cards.forEach(function (card) {
    card.addEventListener('click', function () {
      var p = card.getAttribute('data-work-project');
      var href = '/work';
      if (p != null && String(p).trim() !== '') {
        href = '/work?project=' + encodeURIComponent(String(p).trim());
      }
      goToWork(href);
    });
  });

  // Safari bfcache: when returning, this script can be restored without re-run,
  // leaving `isTransitionRunning=true` and blocking card clicks.
  window.addEventListener('pageshow', function () {
    resetOverlayAndState();
  });

  document.addEventListener(
    'click',
    function (e) {
      if (e.defaultPrevented) return;
      if (e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a');
      if (!a || !isInternalWorkPageLink(a)) return;
      e.preventDefault();
      goToWork(a.getAttribute('href') || '/work');
    },
    true
  );
})();

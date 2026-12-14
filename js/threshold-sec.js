'use strict';
(function () {
  function reveal() {
    var blur = document.querySelector('#threshold-main feGaussianBlur');
    var title = document.querySelector('.workpage__title-wrapper h2, .policy__title-wrapper h2, .playg__title-wrapper h2');
    if (!blur || !title) return;
    var light = matchMedia('(max-width: 1024px), (prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('safari-no-text-noise');
    if (light) { blur.setAttribute('stdDeviation', '1'); return; }
    // Keep the deliberate two-second pause before the internal title reveal.
    // The independent seven-second home preloader is unchanged.
    var initial = 50;
    blur.setAttribute('stdDeviation', initial);
    setTimeout(function () {
    var start = performance.now();
    function frame(now) {
      var p = Math.min(1, (now - start) / 650);
      blur.setAttribute('stdDeviation', String(1 + (initial - 1) * Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    }, 2000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', reveal);
  else reveal();
})();

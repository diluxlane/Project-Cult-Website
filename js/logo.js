/* Keep the new logo crisp, with a backdrop blend confined to its small box. */
(function () {
  'use strict';
  function ready() {
    var root = document.documentElement, img = document.querySelector('.header__logo');
    var link = img && img.closest('a');
    if (!link || !CSS.supports('mix-blend-mode', 'difference')) return;
    var slot = null, frame = 0;
    var loader = document.querySelector('.loader-container');
    var loaderDone = !loader || parseFloat(getComputedStyle(loader).opacity) <= .01;
    var popups = Array.from(document.querySelectorAll('.popup'));
    function place() {
      frame = 0;
      if (!slot) return;
      var r = slot.getBoundingClientRect();
      var covered = popups.some(function (p) { return p.classList.contains('is-open'); }) ||
        (!loaderDone && loader && parseFloat(getComputedStyle(loader).opacity) > .01);
      link.style.left = r.left + 'px'; link.style.top = r.top + 'px';
      link.classList.toggle('cult-logo-covered', covered || r.bottom <= 0 || r.top >= innerHeight);
    }
    function schedule() { if (slot && !frame) frame = requestAnimationFrame(place); }
    function refresh() { cancelAnimationFrame(frame); place(); }
    function loaderFinished() { loaderDone = true; refresh(); }
    function sync() {
      // Desktop already has the blend on its menu layer. Only the small logo
      // leaves the mobile header; all other mobile content/effects stay intact.
      var needsOwnLayer = !root.classList.contains('cult-desktop-refinements');
      if (needsOwnLayer && !slot) {
        slot = document.createElement('span'); slot.className = 'cult-logo-slot';
        slot.setAttribute('aria-hidden', 'true'); link.before(slot);
        link.classList.add('cult-logo-mobile'); document.body.appendChild(link); place();
      } else if (!needsOwnLayer && slot) {
        cancelAnimationFrame(frame); frame = 0;
        link.classList.remove('cult-logo-mobile','cult-logo-covered');
        link.style.removeProperty('left'); link.style.removeProperty('top');
        if (!link.getAttribute('style')) link.removeAttribute('style');
        slot.replaceWith(link); slot = null;
      }
    }
    new MutationObserver(sync).observe(root, {attributes:true,attributeFilter:['class']});
    var coverObserver = new MutationObserver(refresh);
    popups.forEach(function (p) { coverObserver.observe(p,{attributes:true,attributeFilter:['class']}); });
    if (loader) {
      coverObserver.observe(loader,{attributes:true,attributeFilter:['style']});
      loader.addEventListener('transitionend',refresh);
    }
    addEventListener('scroll',schedule,{passive:true}); addEventListener('resize',schedule,{passive:true});
    addEventListener('pageshow',refresh); document.addEventListener('cult:loader-finished',loaderFinished);
    if (window.visualViewport) visualViewport.addEventListener('resize',schedule,{passive:true});
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',ready);
  else ready();
})();

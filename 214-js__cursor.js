/* Catch custom controls that acquire cursor:pointer dynamically, too. */
(function () {
  'use strict';
  var hover = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  function onPointerOver(event) {
    if (!hover.matches || event.pointerType === 'touch') return;
    var el = event.target;
    if (!(el instanceof Element) || el.closest('input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]),textarea,[contenteditable="true"],:disabled,[aria-disabled="true"]')) return;
    if (getComputedStyle(el).cursor === 'pointer') el.setAttribute('data-cult-gta-hover', '');
  }
  function sync() {
    document.removeEventListener('pointerover', onPointerOver);
    if (hover.matches) document.addEventListener('pointerover', onPointerOver, {passive:true});
  }
  sync();
  if (hover.addEventListener) hover.addEventListener('change', sync);
})();

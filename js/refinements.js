/* Desktop-only refinements. Phones/tablets retain the main v6 DOM and effects. */
(function () {
  'use strict';
  function ready() {
    var root = document.documentElement;
    var desktop = matchMedia('(min-width: 1025px) and (hover: hover) and (pointer: fine)');
    var touchDevice = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
      (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
    var dispose = null;
    function activate() {
      var cleanups = [], disposed = false;
      root.classList.add('cult-desktop-refinements');
      document.querySelectorAll('.footer-vid').forEach(function (video) {
        var surface = document.createElement('div'); surface.className = 'cult-footer-art';
        video.before(surface); surface.appendChild(video);
        cleanups.push(function () { surface.replaceWith(video); });
      });
      document.querySelectorAll('.footer__svg-wrapper img').forEach(function (img) {
        var surface = document.createElement('span'); surface.className = 'cult-footer-symbol';
        // Absolute URL: CSS resolves a relative custom-property URL against the
        // stylesheet (/css/), which previously made every icon mask a 404.
        surface.style.setProperty('--cult-symbol', 'url("' + img.src + '")');
        img.before(surface); surface.appendChild(img);
        cleanups.push(function () { surface.replaceWith(img); });
      });

      var planet = document.querySelector('.motto__video');
      var planetBox = planet && planet.closest('.motto__container');
      var wide = document.querySelector('#motto-wrapper1 .motto__title-wrapper.el4');
      var deliver = document.querySelector('#motto-wrapper2 .motto__title-wrapper.el5');
      var slot, planetObserver;
      function placePlanet() {
        if (disposed || !slot) return;
        var box = planetBox.getBoundingClientRect();
        var a = wide.getBoundingClientRect(), b = deliver.getBoundingClientRect();
        var padding = getComputedStyle(planetBox);
        slot.style.height = (planetBox.clientWidth - parseFloat(padding.paddingLeft) - parseFloat(padding.paddingRight)) + 'px';
        var size = Math.min(box.width * .9584, Math.max(innerHeight * 1.5, box.width * .75));
        planetBox.style.setProperty('--cult-planet-size', size + 'px');
        planetBox.style.setProperty('--cult-planet-x', box.width * .95 + 'px');
        planetBox.style.setProperty('--cult-planet-y', ((a.top + a.bottom + b.top + b.bottom) / 4 - box.top) + 'px');
      }
      if (planetBox && wide && deliver) {
        slot = document.createElement('div'); slot.className = 'cult-planet-slot'; slot.setAttribute('aria-hidden', 'true');
        planet.before(slot); planetBox.classList.add('cult-planet-layout'); placePlanet();
        if (window.ResizeObserver) {
          planetObserver = new ResizeObserver(placePlanet);
          [wide, deliver, planetBox].forEach(function (e) { planetObserver.observe(e); });
        }
        cleanups.push(function () {
          if (planetObserver) planetObserver.disconnect(); slot.remove();
          planetBox.classList.remove('cult-planet-layout');
          ['--cult-planet-size','--cult-planet-x','--cult-planet-y'].forEach(function (name) { planetBox.style.removeProperty(name); });
          if (!planetBox.getAttribute('style')) planetBox.removeAttribute('style');
        });
      }

      var header = document.querySelector('.header__wrapper');
      var footer = document.querySelector('.container-footer');
      var mainSurface = document.querySelector('.wrapper > .container.crt-main:not(.container-footer)');
      var footerArt = document.querySelector('.cult-footer-art');
      function alignRasterJoin() {
        if (!mainSurface || !footer || !footerArt) return;
        var mainRect = mainSurface.getBoundingClientRect(), footerRect = footer.getBoundingClientRect();
        var scan = getComputedStyle(mainSurface, '::before'), grille = getComputedStyle(mainSurface, '::after');
        // The footer can overlap the preceding block. Paint its raster only
        // once and keep the original spacing and global pattern phase.
        mainSurface.style.setProperty('--cult-crt-bottom', Math.max(0, mainRect.bottom - footerRect.top) + 'px');
        footerArt.style.setProperty('--cult-crt-row-size', scan.backgroundSize);
        footerArt.style.setProperty('--cult-crt-column-size', grille.backgroundSize);
        footerArt.style.setProperty('--cult-crt-row-offset', -(footerRect.top - mainRect.top) + 'px');
      }
      var layers = [], frame = 0;
      var loader = document.querySelector('.loader-container');
      var loaderDone = !loader || parseFloat(getComputedStyle(loader).opacity) <= .01;
      var popups = Array.from(document.querySelectorAll('.popup'));
      var coverObserver;
      function syncMenu() {
        frame = 0;
        if (disposed) return;
        var covered = popups.some(function (p) { return p.classList.contains('is-open'); }) ||
          (!loaderDone && loader && parseFloat(getComputedStyle(loader).opacity) > .01);
        var dockTop = innerWidth * .0208;
        layers.forEach(function (pair) {
          pair.slot.style.height = pair.node.getBoundingClientRect().height + 'px';
          var r = pair.slot.getBoundingClientRect();
          // Follow the original sticky ascent, then stay on the upper text line.
          // Reversing the scroll naturally releases the menu from that line.
          var docked = !!(footer && pair.bottom && r.top <= dockTop);
          pair.node.style.left = r.left + 'px';
          pair.node.style.top = (docked ? dockTop : r.top) + 'px';
          pair.node.classList.toggle('cult-menu-docked', docked);
          pair.node.classList.toggle('cult-menu-covered', !!covered || getComputedStyle(pair.slot).display === 'none');
        });
      }
      function queueMenu() { if (!disposed && !frame) frame = requestAnimationFrame(syncMenu); }
      function loaderFinished() { loaderDone = true; syncMenu(); }
      if (header && CSS.supports('mix-blend-mode', 'difference')) {
        header.querySelectorAll('.header__container-top,.header__container-bot').forEach(function (node) {
          var marker = document.createElement('div'); marker.className = node.className + ' cult-menu-slot';
          marker.setAttribute('aria-hidden', 'true'); marker.style.height = node.getBoundingClientRect().height + 'px';
          var originalStyle = node.getAttribute('style');
          node.before(marker); node.classList.add('cult-menu-layer'); document.body.appendChild(node);
          layers.push({node:node, slot:marker, bottom:node.classList.contains('header__container-bot'), style:originalStyle});
        });
        syncMenu(); addEventListener('scroll', queueMenu, {passive:true});
        document.addEventListener('cult:loader-finished', loaderFinished);
        if (window.visualViewport) {
          visualViewport.addEventListener('resize', queueMenu, {passive:true});
          visualViewport.addEventListener('scroll', queueMenu, {passive:true});
        }
        coverObserver = new MutationObserver(syncMenu);
        popups.forEach(function (p) { coverObserver.observe(p, {attributes:true, attributeFilter:['class']}); });
        if (loader) coverObserver.observe(loader, {attributes:true, attributeFilter:['style']});
        cleanups.push(function () {
          cancelAnimationFrame(frame); removeEventListener('scroll', queueMenu);
          document.removeEventListener('cult:loader-finished', loaderFinished); coverObserver.disconnect();
          if (window.visualViewport) {
            visualViewport.removeEventListener('resize', queueMenu); visualViewport.removeEventListener('scroll', queueMenu);
          }
          layers.forEach(function (pair) {
            pair.node.classList.remove('cult-menu-layer','cult-menu-covered','cult-menu-docked');
            if (pair.style === null) pair.node.removeAttribute('style'); else pair.node.setAttribute('style', pair.style);
            pair.slot.replaceWith(pair.node);
          });
        });
      }
      function resize() { placePlanet(); alignRasterJoin(); queueMenu(); }
      addEventListener('resize', resize, {passive:true}); addEventListener('pageshow', resize);
      if (document.fonts) document.fonts.ready.then(resize);
      alignRasterJoin();
      if (mainSurface && footer && window.ResizeObserver) {
        var rasterObserver = new ResizeObserver(alignRasterJoin);
        rasterObserver.observe(mainSurface); rasterObserver.observe(footer);
        cleanups.push(function () { rasterObserver.disconnect(); });
      }
      cleanups.push(function () { if (mainSurface) mainSurface.style.removeProperty('--cult-crt-bottom'); });
      cleanups.push(function () { removeEventListener('resize', resize); removeEventListener('pageshow', resize); });
      return function () {
        disposed = true; cleanups.reverse().forEach(function (fn) { fn(); });
        root.classList.remove('cult-desktop-refinements');
      };
    }
    function sync() {
      var enabled = desktop.matches && !touchDevice && !root.classList.contains('cult-ipad-portrait');
      if (enabled && !dispose) dispose = activate();
      else if (!enabled && dispose) { dispose(); dispose = null; }
    }
    // No mobile heading observers, animated blur, added scan layers or menu portals.
    sync();
    if (desktop.addEventListener) desktop.addEventListener('change', sync);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();

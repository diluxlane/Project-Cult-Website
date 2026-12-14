(function () {
  'use strict';
  // The saint video is the composition reference. Recolour its current frame
  // without changing source, poster, aspect ratio, crop or playback position.
  if (document.querySelector('.motto__video')) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
    svg.style.cssText = 'position:absolute;pointer-events:none';
    svg.innerHTML = '<defs><filter id="cult-planet-green" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 1  0 0 0 0 0  1.8 0 0 0 0"/></filter></defs>';
    document.body.appendChild(svg);
  }
})();

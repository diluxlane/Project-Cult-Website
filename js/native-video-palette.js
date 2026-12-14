/* WebKit can skip SVG filters on hardware-decoded <video>. On Apple browsers,
   render the existing mask through one sRGB GPU pass, only while it is visible. */
(function () {
  'use strict';
  var ua = navigator.userAgent || '';
  var appleMobile = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  var safari = /AppleWebKit/.test(ua) && !/Chrome|Chromium|Edg|OPR|Android/.test(ua);
  var qa = new URLSearchParams(location.search);
  var enabled = appleMobile || safari || (qa.get('loadcheck') === '1' && qa.get('nativepalette') === '1');
  window.CultNativePalette = { enabled: enabled };
  if (!enabled) return;
  document.documentElement.classList.add('cult-native-palette');

  function init() {
    var pairs = [], crazy = document.body.classList.contains('crazy-mode');
    function attach(video) {
      var canvas = document.createElement('canvas'), fallback = new Image();
      canvas.className = 'cult-native-video-surface'; fallback.className = 'cult-native-video-surface';
      canvas.setAttribute('aria-hidden', 'true'); fallback.alt = ''; fallback.setAttribute('aria-hidden', 'true');
      video.after(canvas, fallback);
      var gl, program, texture, position, uvBox, color, buffer;
      var visible = false, failed = false, frame = 0, lastTime = -1, lastMode, lastBox = '', released = true;
      var poster = new Image(), posterReady = false;
      poster.decoding = 'async';
      poster.onload = function () { posterReady = true; if (visible) draw(true); };
      if (video.poster) poster.src = video.poster;

      function setFallback() {
        var entry = (window.CULT_MEDIA || {}).sources?.[video.getAttribute('data-src')];
        var src = entry && entry[crazy ? 'posterCrazy' : 'posterSaint'];
        if (failed && src && fallback.getAttribute('src') !== src) fallback.src = src;
        fallback.style.display = failed && visible && src ? 'block' : 'none';
      }
      function geometry() {
        var style = getComputedStyle(video);
        [canvas, fallback].forEach(function (el) {
          el.style.position = style.position === 'fixed' ? 'fixed' : 'absolute';
          el.style.left = video.offsetLeft + 'px'; el.style.top = video.offsetTop + 'px';
          el.style.width = video.clientWidth + 'px'; el.style.height = video.clientHeight + 'px';
          el.style.zIndex = style.zIndex; el.style.opacity = style.opacity;
          el.style.transform = style.transform; el.style.transformOrigin = style.transformOrigin;
          el.style.visibility = style.visibility; el.style.objectFit = style.objectFit;
          el.style.objectPosition = style.objectPosition;
          // Retain the agreed blur animation, but never copy the broken SVG palette.
          el.style.filter = style.filter.replace(/url\([^)]*\)/g, '').trim() || 'none';
          el.style.setProperty('-webkit-mask-image', style.getPropertyValue('mask-image'));
          el.style.setProperty('mask-image', style.getPropertyValue('mask-image'));
          el.style.setProperty('-webkit-mask-size', style.getPropertyValue('mask-size'));
          el.style.setProperty('mask-size', style.getPropertyValue('mask-size'));
          el.style.setProperty('-webkit-mask-repeat', style.getPropertyValue('mask-repeat'));
          el.style.setProperty('mask-repeat', style.getPropertyValue('mask-repeat'));
        });
        var rect = video.getBoundingClientRect();
        var box = video.clientWidth + ':' + video.clientHeight;
        if (box !== lastBox) { lastTime = -1; lastBox = box; }
        var showing = style.display !== 'none' && style.visibility !== 'hidden' && parseFloat(style.opacity) > 0;
        visible = showing && !document.hidden && rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth;
        canvas.style.display = visible && !failed ? 'block' : 'none';
        setFallback();
        if (!visible) { cancelFrame(); release(); }
        else { draw(false); queue(); }
      }
      function shader(type, code) {
        var s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Palette shader unavailable');
        return s;
      }
      function setup() {
        if (gl) return true;
        try {
          gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
          if (!gl) throw new Error('WebGL unavailable');
          if ('drawingBufferColorSpace' in gl) gl.drawingBufferColorSpace = 'srgb';
          program = gl.createProgram();
          var vs = shader(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 uv;void main(){gl_Position=vec4(p,0.,1.);uv=vec2(p.x*.5+.5,.5-p.y*.5);}');
          var fs = shader(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 uv;uniform sampler2D frame;uniform vec4 box;uniform vec3 ink;void main(){vec2 q=(uv-box.xy)/box.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.){gl_FragColor=vec4(0.);return;}float a=texture2D(frame,q).r;gl_FragColor=vec4(ink*a,a);}');
          gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
          gl.deleteShader(vs); gl.deleteShader(fs);
          if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Palette program unavailable');
          gl.useProgram(program);
          buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
          position = gl.getAttribLocation(program, 'p'); gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
          uvBox = gl.getUniformLocation(program, 'box'); color = gl.getUniformLocation(program, 'ink');
          texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          return true;
        } catch (error) { failed = true; canvas.style.display = 'none'; setFallback(); return false; }
      }
      function draw(force) {
        if (!visible || failed) return;
        var source = video.readyState >= 2 ? video : posterReady ? poster : null;
        if (!source || !setup()) return;
        if (!force && lastTime === video.currentTime && lastMode === crazy) return;
        var sw = source.videoWidth || source.naturalWidth, sh = source.videoHeight || source.naturalHeight;
        var w = video.clientWidth, h = video.clientHeight;
        if (!sw || !sh || !w || !h) return;
        var density = Math.min(devicePixelRatio || 1, 3);
        var cw = Math.max(1, Math.min(Math.ceil(w * density), sw)), ch = Math.max(1, Math.min(Math.ceil(h * density), sh));
        if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
        var style = getComputedStyle(video), cover = style.objectFit === 'cover';
        var scale = cover ? Math.max(w / sw, h / sh) : Math.min(w / sw, h / sh);
        var rw = sw * scale / w, rh = sh * scale / h;
        var objectPosition = style.objectPosition.split(' ');
        var px = parseFloat(objectPosition[0]) / 100, py = parseFloat(objectPosition[1]) / 100;
        if (!Number.isFinite(px)) px = .5; if (!Number.isFinite(py)) py = .5;
        try {
          gl.viewport(0, 0, cw, ch); gl.useProgram(program); gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.uniform4f(uvBox, (1-rw)*px, (1-rh)*py, rw, rh);
          gl.uniform3f(color, crazy ? 0 : 1, crazy ? 1 : 0, 0);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          released = false; lastTime = video.currentTime; lastMode = crazy;
          canvas.dataset.palette = crazy ? 'crazy' : 'saint'; canvas.dataset.ready = '1';
        } catch (error) { failed = true; canvas.style.display = 'none'; setFallback(); }
      }
      function queue() {
        if (frame || !visible || failed || video.paused) return;
        var next = function () { frame = 0; draw(false); queue(); };
        frame = video.requestVideoFrameCallback ? video.requestVideoFrameCallback(next) : requestAnimationFrame(next);
      }
      function cancelFrame() {
        if (!frame) return;
        if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frame); else cancelAnimationFrame(frame);
        frame = 0;
      }
      function release() {
        if (!gl || !texture || released) return;
        // Drop large offscreen texture/backing buffers without growing a pool
        // of contexts or decoding all background videos at the same time.
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        canvas.width = canvas.height = 1; lastTime = -1; released = true;
      }
      canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); failed = true; cancelFrame(); canvas.style.display = 'none'; setFallback(); });
      canvas.addEventListener('webglcontextrestored', function () { gl = null; failed = false; geometry(); });
      ['loadeddata','playing','seeked'].forEach(function (name) { video.addEventListener(name, function () { if (visible) { draw(true); queue(); } }); });
      video.addEventListener('pause', cancelFrame);
      new MutationObserver(geometry).observe(video, { attributes: true, attributeFilter: ['style','class'] });
      if (window.ResizeObserver) new ResizeObserver(geometry).observe(video);
      pairs.push({ video: video, update: geometry });
      geometry();
    }
    document.querySelectorAll('video[data-cult-ascii-mask]').forEach(attach);
    var pending = 0;
    function update() { pending = 0; crazy = document.body.classList.contains('crazy-mode'); pairs.forEach(function (p) { p.update(); }); }
    function schedule() { if (!pending) pending = requestAnimationFrame(update); }
    new MutationObserver(schedule).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    if (window.IntersectionObserver) {
      var observer = new IntersectionObserver(schedule, { threshold: [0, .01, 1] });
      pairs.forEach(function (p) { observer.observe(p.video); });
    }
    window.addEventListener('scroll', schedule, { passive: true }); window.addEventListener('resize', schedule, { passive: true });
    document.addEventListener('visibilitychange', schedule); document.addEventListener('cult:loader-finished', schedule);
    window.CultNativePalette.refresh = schedule;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

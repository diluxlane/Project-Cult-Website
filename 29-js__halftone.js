'use strict';
(function () {
  // Large cards use a single GPU pass. The CPU supplies the same dot grid;
  // the shader only shrinks/fades those circles. Canvas 2D remains the fallback.
  function createGPURenderer(onLost) {
    var canvas = document.createElement('canvas');
    var gl;
    try { gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true }); }
    catch (e) { return null; }
    if (!gl) return null;
    var program;
    try {
      function shader(type, text) {
        var s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Halftone shader unavailable');
        return s;
      }
      var vertex = shader(gl.VERTEX_SHADER, 'attribute vec2 position; void main(){ gl_Position=vec4(position,0.0,1.0); }');
      var fragment = shader(gl.FRAGMENT_SHADER, [
        'precision highp float;',
        'uniform vec2 size, pixels, grid;',
        'uniform vec4 imageBounds;',
        'uniform float cell, progress, crazy;',
        'uniform sampler2D mask;',
        'void main(){',
        ' vec2 p=vec2(gl_FragCoord.x, pixels.y-gl_FragCoord.y)*size/pixels;',
        ' if(p.x<imageBounds.x || p.y<imageBounds.y || p.x>=imageBounds.z || p.y>=imageBounds.w) discard;',
        ' vec2 index=floor(p/cell);',
        ' vec4 data=texture2D(mask,(index+0.5)/grid);',
        ' float delay=(data.g*65280.0+data.b*255.0)/65535.0;',
        ' float scale=1.0-clamp((progress-delay)/max(0.000015,1.0-delay),0.0,1.0);',
        ' vec2 center=min(size-1.0,floor(index*cell+cell*0.5));',
        ' float radius=cell*0.5*scale;',
        ' float aa=0.6*max(size.x/pixels.x,size.y/pixels.y);',
        ' float coverage=data.r*smoothstep(-aa,aa,radius-distance(p,center));',
        ' if(radius<=0.0) coverage=0.0;',
        ' vec3 red=vec3(1.0,26.0/255.0,0.0);',
        ' vec3 bg=mix(red,vec3(0.0),crazy), dot=mix(vec3(0.0),red,crazy);',
        ' float bgAlpha=(1.0-progress)*(1.0-coverage);',
        ' gl_FragColor=vec4(bg*bgAlpha+dot*coverage,bgAlpha+coverage);',
        '}'
      ].join('\n'));
      program = gl.createProgram(); gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program);
      gl.deleteShader(vertex); gl.deleteShader(fragment);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Halftone program unavailable');
      gl.useProgram(program);
      var buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
      var position = gl.getAttribLocation(program, 'position'); gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      var texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var u = {};
      ['size','pixels','grid','cell','progress','crazy','mask','imageBounds'].forEach(function (name) { u[name] = gl.getUniformLocation(program, name); });
      gl.uniform1i(u.mask, 0);
      canvas.addEventListener('webglcontextlost', function (event) { event.preventDefault(); onLost(); }, { once: true });
      return {
        canvas: canvas,
        update: function (w, h, pw, ph, cell, dots, bounds) {
          canvas.width = pw; canvas.height = ph;
          gl.viewport(0, 0, pw, ph);
          gl.uniform2f(u.size, w, h); gl.uniform2f(u.pixels, pw, ph); gl.uniform1f(u.cell, cell);
          gl.uniform4f(u.imageBounds, bounds.left, bounds.top, bounds.left + bounds.width, bounds.top + bounds.height);
          var cols = Math.ceil(w / cell), rows = Math.ceil(h / cell), bytes = new Uint8Array(cols * rows * 4);
          dots.forEach(function (dot) {
            var i = (dot.row * cols + dot.col) * 4;
            var delay = Math.min(65534, Math.floor(dot.delay * 65535));
            bytes[i] = 255; bytes[i+1] = delay >>> 8; bytes[i+2] = delay & 255; bytes[i+3] = 255;
          });
          gl.uniform2f(u.grid, cols, rows);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
        },
        draw: function (p, crazy) {
          gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
          if (p >= 1) return;
          gl.uniform1f(u.progress, p); gl.uniform1f(u.crazy, crazy ? 1 : 0);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      };
    } catch (e) {
      var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
      return null;
    }
  }

  var controllers = [];
  var crazy = document.body && document.body.classList.contains('crazy-mode');
  var nearObserver = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) { if (entry.isIntersecting) entry.target._cultHalftone.prepare(); });
  }, { rootMargin: '600px' }) : null;

  function apply(img) {
    if (img.dataset.halftoneApplied === '1') return;
    if (!img.complete || !img.naturalWidth) {
      img.addEventListener('load', function () { apply(img); }, { once: true });
      return;
    }
    img.dataset.halftoneApplied = '1';
    var container = document.createElement('div');
    container.className = 'halftone-container';
    img.parentNode.insertBefore(container, img);
    container.appendChild(img);
    var wrapper = document.createElement('div');
    wrapper.className = 'halftone-wrapper';
    var canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    wrapper.appendChild(canvas);
    container.appendChild(wrapper);
    var ctx = canvas.getContext('2d');
    var fallbackCanvas = canvas, gpu = null, gpuAttempted = false;
    if (!ctx) { wrapper.remove(); return; }
    var width = 0, height = 0, sizeKey = '', dots = [];
    var bounds = { left: 0, top: 0, width: 0, height: 0 };
    var pixels, sampleWidth, sampleHeight;
    var progress = 0, target = 0, frameId = 0, prepared = false;

    function build() {
      // CSS size and backing pixels are separate: Windows scaling/Retina must
      // not stretch a 1x bitmap. Bound the backing store to ~8 MB per card.
      var w = container.getBoundingClientRect().width;
      var h = container.getBoundingClientRect().height;
      if (!w || !h) return false;
      var style = getComputedStyle(img);
      var ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2097152 / (w * h)));
      var key = w.toFixed(2) + ':' + h.toFixed(2) + ':' + ratio.toFixed(3) + ':' + style.objectFit;
      if (sizeKey === key) return false;
      sizeKey = key; width = w; height = h;
      var pw = Math.max(1, Math.round(w * ratio)), ph = Math.max(1, Math.round(h * ratio));
      if (!gpuAttempted && w * (window.devicePixelRatio || 1) >= 1200) {
        gpuAttempted = true;
        gpu = createGPURenderer(function () {
          // Driver/context loss must never leave an empty or stuck card.
          canvas.replaceWith(fallbackCanvas); canvas = fallbackCanvas; gpu = null;
          sizeKey = ''; build(); draw(progress);
        });
        if (gpu) { canvas.replaceWith(gpu.canvas); canvas = gpu.canvas; }
      }
      if (!gpu) {
        canvas.width = pw; canvas.height = ph;
        ctx.setTransform(pw / w, 0, 0, ph / h, 0, 0);
      }
      if (!pixels) {
        var source = document.createElement('canvas');
        var reduction = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
        sampleWidth = source.width = Math.max(1, Math.round(img.naturalWidth * reduction));
        sampleHeight = source.height = Math.max(1, Math.round(img.naturalHeight * reduction));
        var sample = source.getContext('2d', { willReadFrequently: true });
        try {
          sample.drawImage(img, 0, 0, sampleWidth, sampleHeight);
          pixels = sample.getImageData(0, 0, sampleWidth, sampleHeight).data;
        } catch (e) { wrapper.hidden = true; return false; }
      }
      // Use the same centered crop as the image: cover in the taller mobile
      // frame, contain on desktop. Neither image nor mask is stretched.
      var fit = (style.objectFit === 'cover' ? Math.max : Math.min)(img.clientWidth / img.naturalWidth, img.clientHeight / img.naturalHeight);
      var iw = img.naturalWidth * fit, ih = img.naturalHeight * fit;
      var contentLeft = img.offsetLeft + (parseFloat(style.borderLeftWidth) || 0);
      var contentTop = img.offsetTop + (parseFloat(style.borderTopWidth) || 0);
      var left = contentLeft + (img.clientWidth - iw) / 2;
      var top = contentTop + (img.clientHeight - ih) / 2;
      // Letterbox space belongs to the card, not to the photograph. Painting
      // the canvas background there created solid red strips above/below it.
      // Cover is clipped to the image content box, just as CSS clips it.
      var clipLeft = Math.max(left, contentLeft), clipTop = Math.max(top, contentTop);
      bounds = { left: clipLeft, top: clipTop,
        width: Math.min(left + iw, contentLeft + img.clientWidth) - clipLeft,
        height: Math.min(top + ih, contentTop + img.clientHeight) - clipTop };
      var cell = Math.max(3, Math.round(Math.min(w, h) / 150));
      dots = [];
      for (var y = 0, row = 0; y < h; y += cell, row++) {
        for (var x = 0, col = 0; x < w; x += cell, col++) {
          var cx = Math.min(w - 1, Math.floor(x + cell / 2));
          var cy = Math.min(h - 1, Math.floor(y + cell / 2));
          var sx = Math.floor((cx - left) / iw * sampleWidth);
          var sy = Math.floor((cy - top) / ih * sampleHeight);
          if (sx < 0 || sy < 0 || sx >= sampleWidth || sy >= sampleHeight) continue;
          var index = (sy * sampleWidth + sx) * 4;
          var brightness = (0.299 * pixels[index] + 0.587 * pixels[index + 1] + 0.114 * pixels[index + 2]) / 255;
          if (pixels[index + 3] && brightness < 0.26) {
            // Stable randomness: resizing or a toolbar change does not flicker the pattern.
            var seed = Math.imul(col + 1, 374761393) ^ Math.imul(row + 1, 668265263);
            seed = Math.imul(seed ^ (seed >>> 13), 1274126177);
            dots.push({ col: col, row: row, x: cx, y: cy, radius: cell / 2, delay: ((seed ^ (seed >>> 16)) >>> 0) / 4294967296 });
          }
        }
      }
      if (gpu) gpu.update(w, h, pw, ph, cell, dots, bounds);
      return true;
    }
    function draw(p) {
      if (gpu) { gpu.draw(p, crazy); return; }
      ctx.clearRect(0, 0, width, height);
      if (p >= 1) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(bounds.left, bounds.top, bounds.width, bounds.height);
      ctx.clip();
      ctx.globalAlpha = 1 - p;
      ctx.fillStyle = crazy ? '#000000' : '#ff1a00';
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
      ctx.fillStyle = crazy ? '#ff1a00' : '#000000';
      // Non-overlapping circles share one path/fill instead of thousands of
      // separate draw submissions per frame. Keep the original shrink/fade effect.
      ctx.beginPath();
      for (var i = 0; i < dots.length; i++) {
        var dot = dots[i];
        var scale = 1 - Math.max(0, (p - dot.delay) / (1 - dot.delay));
        var r = dot.radius * scale;
        if (r <= 0) continue;
        ctx.moveTo(dot.x + r, dot.y);
        ctx.arc(dot.x, dot.y, r, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.restore();
    }
    function prepare() {
      if (!prepared) { prepared = true; build(); draw(progress); }
    }
    function animateTo(next) {
      prepare(); target = next;
      cancelAnimationFrame(frameId);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { progress = next; draw(progress); return; }
      var from = progress, start = performance.now();
      function frame(now) {
        var t = Math.min(1, (now - start) / 240);
        progress = from + (next - from) * t;
        draw(progress);
        frameId = t < 1 ? requestAnimationFrame(frame) : 0;
      }
      frameId = requestAnimationFrame(frame);
    }
    var control = {
      prepare: prepare,
      redraw: function () { if (prepared) draw(progress); },
      resize: function () { if (prepared && build()) draw(progress); },
      suspend: function () { cancelAnimationFrame(frameId); frameId = 0; progress = target; if (prepared) draw(progress); }
    };
    controllers.push(control);
    container._cultHalftone = control;
    if (nearObserver) nearObserver.observe(container); else prepare();
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(control.resize).observe(container);
    var hover = img.closest('.work__right-card-img-container');
    if (hover) {
      hover.addEventListener('mouseenter', function () {
        if (matchMedia('(hover: hover) and (pointer: fine)').matches) animateTo(1);
      });
      hover.addEventListener('mouseleave', function () { if (target) animateTo(0); });
    }
  }
  function init() {
    crazy = document.body.classList.contains('crazy-mode');
    document.querySelectorAll('img.js-halftone').forEach(apply);
    new MutationObserver(function () {
      var next = document.body.classList.contains('crazy-mode');
      if (next === crazy) return;
      crazy = next;
      controllers.forEach(function (control) { control.redraw(); });
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { controllers.forEach(function (control) { control.resize(); }); }, 120);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) controllers.forEach(function (control) { control.suspend(); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

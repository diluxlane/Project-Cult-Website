'use strict';

document.addEventListener('DOMContentLoaded', function () {

  /* ------------------------------------------------
  КОНТЕЙНЕРЫ
  ------------------------------------------------ */

  var container = document.querySelector('.workpage__btn-container');
  var wrapper = container ? container.querySelector('.workpage__btn-wrapper') : null;

  var containerMob = document.querySelector('.workpage__btn-container-mob');
  var wrapperMob = containerMob ? containerMob.querySelector('.workpage__btn-wrapper-mob') : null;

  if (!wrapper && !wrapperMob) return;

  /* ------------------------------------------------
  OFFSET SETTINGS
  ------------------------------------------------ */

  var centerOffsetVh = parseFloat(container?.dataset.centerOffsetVh || '0') || 0;
  var centerOffsetVw = parseFloat(containerMob?.dataset.centerOffsetVw || '0') || 0;

  /* ------------------------------------------------
  БАЗОВЫЕ КНОПКИ
  ------------------------------------------------ */

  var baseButtons = wrapper
    ? Array.from(wrapper.querySelectorAll('.workpage__btn'))
    : Array.from(wrapperMob.querySelectorAll('.workpage__btn'));

  if (!baseButtons.length) return;

  var baseCount = baseButtons.length;
  var repeatFactor = 8;
  var totalButtons = baseCount * repeatFactor;

  /* ------------------------------------------------
  СОЗДАНИЕ БЕСКОНЕЧНОЙ ЛЕНТЫ
  ------------------------------------------------ */

  var templates = baseButtons.map(function (btn) {
    return btn.cloneNode(true);
  });

  var projectLink = document.getElementById('workpage-project-link');

  function syncProjectLink(baseIndex) {
    if (!projectLink || !templates[baseIndex]) return;
    var url = (templates[baseIndex].getAttribute('data-project-url') || '').trim();
    if (!url || url === '#') {
      projectLink.setAttribute('href', '#');
      projectLink.removeAttribute('target');
    } else {
      projectLink.setAttribute('href', url);
      if (/^https?:\/\//i.test(url)) {
        projectLink.target = '_blank';
        projectLink.rel = 'noopener noreferrer';
      } else {
        projectLink.removeAttribute('target');
        projectLink.removeAttribute('rel');
      }
    }
  }

  function buildInfinite(wrapperElement) {

    if (!wrapperElement) return;

    wrapperElement.innerHTML = '';

    for (var i = 0; i < totalButtons; i++) {

      var baseIndex = i % baseCount;
      var clone = templates[baseIndex].cloneNode(true);

      clone.classList.add('workpage__btn-clone');
      clone.dataset.baseIndex = baseIndex;
      clone.dataset.globalIndex = i;

      wrapperElement.appendChild(clone);
    }
  }

  buildInfinite(wrapper);
  buildInfinite(wrapperMob);

  /* ------------------------------------------------
  ИНДЕКСЫ
  ------------------------------------------------ */

  var currentIndex = Math.floor(totalButtons / 2);
  var currentIndexMob = Math.floor(totalButtons / 2);

  var translateY = 0;
  var translateX = 0;

  function parseWorkProjectFromUrl() {
    try {
      var params = new URLSearchParams(window.location.search || '');
      var raw = params.get('project');
      if (raw == null || raw === '') {
        var h = (window.location.hash || '').replace(/^#/, '');
        if (/^project=/i.test(h)) raw = h.split('=')[1];
      }
      var n = parseInt(raw, 10);
      if (isNaN(n)) return null;
      return Math.min(Math.max(0, n), baseCount - 1);
    } catch (err) {
      return null;
    }
  }

  var initialProject = parseWorkProjectFromUrl();
  if (initialProject != null) {
    var mid0 = Math.floor(totalButtons / 2);
    var midBase = mid0 % baseCount;
    var delta = (initialProject - midBase + baseCount) % baseCount;
    var target = mid0 + delta;
    while (target >= totalButtons) target -= baseCount;
    while (target < 0) target += baseCount;
    currentIndex = target;
    currentIndexMob = target;
    translateY = 0;
    translateX = 0;
  }

  /* ------------------------------------------------
  VIDEO CONTAINERS
  ------------------------------------------------ */

  var vidContainers = Array.from(
    document.querySelectorAll('.workpage__vid-container, #workpage-vid-cont-mob')
  );

  /** Не грузим/не декодируем видео в скрытом дубле (desktop vs .mob) — на старом iOS Safari второй <video> ломает автоплей/буфер. */
  function isWorkVidContainerDisplayed(container) {
    if (!container) return false;
    var el = container;
    while (el && el !== document.body) {
      try {
        var st = window.getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden') return false;
      } catch (err) {
        return false;
      }
      el = el.parentElement;
    }
    return true;
  }

  function pauseWorkVideoInHiddenContainers() {
    vidContainers.forEach(function (container) {
      if (isWorkVidContainerDisplayed(container)) return;
      var video = container.querySelector('.workpage__vid');
      if (!video) return;
      try {
        video.pause();
      } catch (e) {}
      try {
        if (video.hasAttribute('src')) { video.removeAttribute('src'); video.load(); }
      } catch (e2) {}
      try {
        video.preload = 'none';
        video.setAttribute('preload', 'none');
      } catch (e3) {}
    });
  }

  function setupMobileFirstVideoSafeBoot() {
    var root = document.documentElement;
    if (!root || !root.classList.contains('cult-ipad-portrait')) return;
    var container = document.getElementById('workpage-vid-cont-mob');
    if (!container) return;
    var video = container.querySelector('.workpage__vid');
    if (!video) return;

    container.classList.add('is-video-booting');

    var revealed = false;
    function reveal() {
      if (revealed) return;
      revealed = true;
      container.classList.remove('is-video-booting');
      video.removeEventListener('loadeddata', reveal);
      video.removeEventListener('canplay', reveal);
    }

    video.addEventListener('loadeddata', reveal, { once: true });
    video.addEventListener('canplay', reveal, { once: true });
    setTimeout(reveal, 1200);
  }

  // Mapping постеров для видео под workpage.
  // baseIndex: 0..7 соответствует work-project-img1..img8
  // Правь пути под свои реальные файлы (.webp/.png).
  var VIDEO_POSTERS = [
    '/Project-Cult-Website/img/work/work-project-img4.webp',
    '/Project-Cult-Website/img/work/work-project-img1.webp',
    '/Project-Cult-Website/img/work/work-project-img3.webp',
    '/Project-Cult-Website/img/work/work-project-img2.webp',
    '/Project-Cult-Website/img/work/work-project-img8.webp',
    '/Project-Cult-Website/img/work/work-project-img5.webp',
    '/Project-Cult-Website/img/work/work-project-img6.webp',
    '/Project-Cult-Website/img/work/work-project-img7.webp'
  ];

  /* ------------------------------------------------
  GLITCH SETTINGS
  ------------------------------------------------ */

  var GLITCH_DURATION = 1500;
  var GLITCH_AMOUNT = 200;
  var GLITCH_ITERATIONS = 12;

  function drawGlitchFrame(ctx, source, canvas, intensity) {

    if (!canvas.width || !canvas.height) return;

    var w = canvas.width;
    var h = canvas.height;

    ctx.clearRect(0, 0, w, h);
    try {
      if (source && source.tagName === 'VIDEO' && source.readyState < 2) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);
      } else if (source) {
        ctx.drawImage(source, 0, 0, w, h);
      } else {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);
      }
    } catch (err) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
    }

    var slices = Math.max(4, Math.round(GLITCH_ITERATIONS * intensity));
    var amount = GLITCH_AMOUNT * intensity;

    for (var i = 0; i < slices; i++) {

      var sliceHeight = (h / slices) * (0.5 + Math.random());
      var sy = Math.random() * (h - sliceHeight);

      var dx = (Math.random() - 0.5) * amount;

      ctx.drawImage(canvas, 0, sy, w, sliceHeight, dx, sy, w, sliceHeight);
    }

    ctx.globalCompositeOperation = 'lighter';

    var shift = 2 + 10 * intensity;

    ctx.drawImage(canvas, shift, 0);
    ctx.drawImage(canvas, -shift, 0);

    ctx.globalCompositeOperation = 'source-over';
  }

  function normalizeMediaUrl(u) {
    if (!u) return '';
    try {
      return new URL(u, window.location.href).href.split('#')[0];
    } catch (e) {
      return String(u).split('#')[0];
    }
  }

  /** Согласовано с main.js applyLegacySafariVideoFallback: после смены src снова подставляли .webm. */
  function applyWebmToMp4IfNeeded(url) {
    if (window.CultMedia) return CultMedia.resolve(url);
    if (!url || typeof url !== 'string') return url;
    try {
      if (!document.documentElement.classList.contains('no-webm-video')) return url;
    } catch (e) {
      return url;
    }
    return url.replace(/\.webm(\?.*)?$/i, '.mp4$1');
  }

  function posterForBaseIndex(baseIndex) {
    var n = (typeof baseIndex === 'number' ? baseIndex : parseInt(baseIndex, 10));
    if (isNaN(n)) n = 0;
    if (n < 0) n = 0;
    if (n > 7) n = 7;
    return VIDEO_POSTERS[n] || VIDEO_POSTERS[0] || '';
  }

  function runVideoGlitchSwap(container, video, newSrc) {
    if (!container || !video || !newSrc) return;
    newSrc = applyWebmToMp4IfNeeded(newSrc);
    if (normalizeMediaUrl(video.getAttribute('src')) === normalizeMediaUrl(newSrc)) return;
    if (container._cancelVideoSwap) container._cancelVideoSwap();
    var rect = container.getBoundingClientRect();
    var canvas = document.createElement('canvas');
    var scale = Math.min(1, 960 / Math.max(1, rect.width));
    canvas.width = Math.round(rect.width * scale); canvas.height = Math.round(rect.height * scale);
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';
    var snapshot = document.createElement('canvas'); snapshot.width = canvas.width; snapshot.height = canvas.height;
    try { if (video.readyState >= 2) snapshot.getContext('2d').drawImage(video, 0, 0, snapshot.width, snapshot.height); } catch (e) {}
    container.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var frameId = 0, start = performance.now();
    function cleanup() { cancelAnimationFrame(frameId); canvas.remove(); container._cancelVideoSwap = null; }
    container._cancelVideoSwap = cleanup;
    // Begin fetching immediately, not half-way through a 1.5-second effect.
    if (window.CultMedia) CultMedia.load(video, newSrc);
    else { video.setAttribute('src', newSrc); video.load(); }
    video.play().catch(function () {});
    function frame(now) {
      var progress = Math.min((now - start) / 450, 1);
      if (progress >= 1 || !isWorkVidContainerDisplayed(container)) { cleanup(); return; }
      var intensity = Math.sin(progress * Math.PI);
      canvas.style.opacity = String(1 - progress);
      drawGlitchFrame(ctx, snapshot, canvas, intensity);
      frameId = requestAnimationFrame(frame);
    }
    frameId = requestAnimationFrame(frame);
  }

  function syncWorkVideos(baseIndex) {
    if (!templates[baseIndex]) return;
    var newSrc = applyWebmToMp4IfNeeded(
      (templates[baseIndex].getAttribute('data-project-video') || '').trim()
    );
    if (!newSrc) return;

    pauseWorkVideoInHiddenContainers();

    vidContainers.forEach(function (container) {
      if (!isWorkVidContainerDisplayed(container)) return;
      var video = container.querySelector('video');
      if (!video) return;
      if (normalizeMediaUrl(video.getAttribute('src') || '') === normalizeMediaUrl(newSrc)) return;
      video.setAttribute('poster', posterForBaseIndex(baseIndex));
      if (window.CultMedia) CultMedia.load(video, newSrc);
      else { video.setAttribute('src', newSrc); video.load(); }
      video.play().catch(function () {});
    });
  }

  function handleWorkImageChange(baseIndex) {

    if (!templates[baseIndex]) return;
    var newSrc = applyWebmToMp4IfNeeded(
      (templates[baseIndex].getAttribute('data-project-video') || '').trim()
    );
    if (!newSrc) return;

    pauseWorkVideoInHiddenContainers();

    vidContainers.forEach(function (container) {
      if (!isWorkVidContainerDisplayed(container)) return;

      var video = container.querySelector('video');
      if (!video) return;
      video.setAttribute('poster', posterForBaseIndex(baseIndex));

      runVideoGlitchSwap(container, video, newSrc);
    });
  }

  /* Continuous, looping thumbnail tracks. Videos change only on selection,
     not for every thumbnail crossed during a wheel gesture or swipe. */
  var selectedBase = initialProject == null ? 0 : initialProject;
  var controllers = [];
  function modulo(n, d) { return ((n % d) + d) % d; }

  function commit(baseIndex) {
    baseIndex = modulo(baseIndex, baseCount);
    if (baseIndex === selectedBase) return;
    selectedBase = baseIndex;
    handleWorkImageChange(baseIndex);
    syncProjectLink(baseIndex);
    controllers.forEach(function (control) {
      if (!control.isVisible()) control.reset(baseIndex);
    });
  }

  function createTrack(box, track, axis) {
    if (!box || !track) return null;
    var buttons = Array.from(track.querySelectorAll('.workpage__btn'));
    var midpoint = Math.floor(totalButtons / (2 * baseCount)) * baseCount;
    var position = midpoint + selectedBase;
    var target = position;
    var velocity = 0;
    var pitch = 1;
    var origin = 0;
    var frame = 0;
    var previousTime = 0;
    var mode = 'idle';
    var dragging = null;
    var needsMeasure = false;
    var wasVisible = false;
    var settleTimer;
    var suppressClickUntil = 0;
    var activeIndex = -1;
    var springRate = 19;

    box.tabIndex = 0;
    box.setAttribute('role', 'listbox');
    box.setAttribute('aria-label', 'Projects');
    box.setAttribute('aria-orientation', axis === 'y' ? 'vertical' : 'horizontal');
    buttons.forEach(function (button, i) {
      button.id = 'project-option-' + axis + '-' + i;
      button.setAttribute('role', 'option');
      button.setAttribute('aria-label', 'Project ' + (i % baseCount + 1));
    });

    function isVisible() { return box.getBoundingClientRect().width > 0 && box.getBoundingClientRect().height > 0; }
    function measure() {
      if (!isVisible()) return false;
      var a = buttons[0].getBoundingClientRect();
      var b = buttons[1].getBoundingClientRect();
      var t = track.getBoundingClientRect();
      var r = box.getBoundingClientRect();
      var offset = axis === 'y' ? centerOffsetVh * innerHeight / 100 : centerOffsetVw * innerWidth / 100;
      pitch = axis === 'y' ? b.top - a.top : b.left - a.left;
      if (!(pitch > 0)) return false;
      var firstCenter = axis === 'y' ? a.top - t.top + a.height / 2 : a.left - t.left + a.width / 2;
      // Include the track's layout margin, independently of its transform.
      var margin = parseFloat(getComputedStyle(track)[axis === 'y' ? 'marginTop' : 'marginLeft']) || 0;
      origin = (axis === 'y' ? r.height : r.width) / 2 + offset - firstCenter - margin;
      var outline = box.querySelector('.workpage__btn-frame');
      if (outline && axis === 'y') outline.style.transform = 'translateY(-50%) translateY(' + offset + 'px)';
      return true;
    }
    function render() {
      while (position < baseCount * 2) { position += baseCount * 2; target += baseCount * 2; }
      while (position >= baseCount * 6) { position -= baseCount * 2; target -= baseCount * 2; }
      var shift = origin - position * pitch;
      track.style.transform = axis === 'y' ? 'translate3d(0,' + shift + 'px,0)' : 'translate3d(' + shift + 'px,0,0)';
      var nearest = Math.round(position);
      if (nearest !== activeIndex) {
        activeIndex = nearest;
        buttons.forEach(function (button, i) {
          button.classList.toggle('is-active', i === nearest);
          button.setAttribute('aria-selected', i === nearest ? 'true' : 'false');
        });
        if (buttons[nearest]) box.setAttribute('aria-activedescendant', buttons[nearest].id);
      }
    }
    function animate(now) {
      frame = 0;
      var dt = Math.min((now - (previousTime || now - 16)) / 1000, 0.05);
      previousTime = now;
      if (mode === 'fling') {
        var decay = Math.exp(-dt / 0.24);
        position += velocity * 0.24 * (1 - decay);
        velocity *= decay;
        if (Math.abs(velocity) < 1.2) { target = Math.round(position + velocity * 0.10); mode = 'spring'; springRate = 14; }
      } else if (mode === 'spring') {
        // Exact critically damped spring: independent of the refresh rate.
        var displacement = position - target;
        var c = velocity + springRate * displacement;
        var decaySpring = Math.exp(-springRate * dt);
        position = target + (displacement + c * dt) * decaySpring;
        velocity = (velocity - springRate * c * dt) * decaySpring;
        if (Math.abs(position - target) < 0.002 && Math.abs(velocity) < 0.025) {
          position = target; velocity = 0; mode = 'idle';
          if (Number.isInteger(target)) commit(Math.round(position));
        }
      }
      render();
      if (mode === 'spring' || mode === 'fling') frame = requestAnimationFrame(animate);
      else previousTime = 0;
    }
    function wake() { if (!frame) { previousTime = 0; frame = requestAnimationFrame(animate); } }
    function stop() { cancelAnimationFrame(frame); frame = 0; previousTime = 0; clearTimeout(settleTimer); velocity = 0; mode = 'idle'; }
    function select(index) {
      stop();
      target = index;
      springRate = 19;
      mode = 'spring';
      commit(index);
      wake();
    }
    function reset(baseIndex) {
      stop(); dragging = null;
      position = target = midpoint + modulo(baseIndex, baseCount);
      track.style.transition = 'none';
      if (measure()) render();
      wasVisible = isVisible();
    }
    function refresh() {
      // Safari toolbar/keyboard changes must not reset position or cancel a swipe.
      if (dragging) { needsMeasure = true; return; }
      var visible = isVisible();
      if (visible && !wasVisible) reset(selectedBase);
      else if (visible && measure()) render();
      wasVisible = visible;
      needsMeasure = false;
    }

    box.addEventListener('wheel', function (event) {
      if (!isVisible() || event.ctrlKey || dragging) return;
      var delta = axis === 'y' ? event.deltaY : (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY);
      if (!delta) return;
      event.preventDefault();
      var unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? (axis === 'y' ? box.clientHeight : box.clientWidth) : 1;
      var steppedWheel = event.deltaMode !== 0 || (Number.isInteger(delta) && Math.abs(delta) >= 50);
      springRate = steppedWheel ? 16 : 32;
      if (mode !== 'spring') target = position;
      target += Math.max(-pitch * 4, Math.min(pitch * 4, delta * unit)) / pitch;
      mode = 'spring';
      clearTimeout(settleTimer);
      settleTimer = setTimeout(function () { target = Math.round(target); mode = 'spring'; wake(); }, 160);
      wake();
    }, { passive: false });

    box.addEventListener('pointerdown', function (event) {
      if (!isVisible() || dragging || (event.pointerType === 'mouse' && event.button !== 0)) return;
      stop();
      var coord = axis === 'y' ? event.clientY : event.clientX;
      dragging = { id: event.pointerId, start: coord, last: coord, time: event.timeStamp, moved: false, button: event.target.closest('.workpage__btn'), touch: event.pointerType === 'touch' };
      // Capture touch from the start, even if the finger leaves a small thumbnail.
      if (dragging.touch) { try { box.setPointerCapture(event.pointerId); } catch (e) {} }
      target = position;
    });
    box.addEventListener('pointermove', function (event) {
      if (!dragging || event.pointerId !== dragging.id) return;
      var coord = axis === 'y' ? event.clientY : event.clientX;
      if (!dragging.moved && Math.abs(coord - dragging.start) < 5) return;
      if (!dragging.moved) {
        dragging.moved = true;
        try { box.setPointerCapture(event.pointerId); } catch (e) {}
      }
      event.preventDefault();
      var dt = Math.max(8, event.timeStamp - dragging.time) / 1000;
      var distance = (dragging.last - coord) / pitch;
      position += distance;
      velocity = velocity * 0.3 + Math.max(-22, Math.min(22, distance / dt)) * 0.7;
      dragging.last = coord; dragging.time = event.timeStamp;
      mode = 'drag';
      render();
    }, { passive: false });
    function release(event, cancelled) {
      if (!dragging || event.pointerId !== dragging.id) return;
      var moved = dragging.moved;
      var tapButton = dragging.touch && dragging.button;
      if (event.timeStamp - dragging.time > 100 || cancelled) velocity = 0;
      dragging = null;
      try { if (box.hasPointerCapture(event.pointerId)) box.releasePointerCapture(event.pointerId); } catch (e) {}
      if (needsMeasure) refresh();
      if (!moved) {
        // Touch capture retargets click to the strip: preserve ordinary thumbnail taps.
        if (tapButton && !cancelled) {
          suppressClickUntil = performance.now() + 400;
          select(parseInt(tapButton.dataset.globalIndex, 10));
        }
        return;
      }
      suppressClickUntil = performance.now() + 400;
      mode = Math.abs(velocity) > 0.15 ? 'fling' : 'spring';
      target = Math.round(position);
      springRate = 19;
      wake();
    }
    box.addEventListener('pointerup', function (event) { release(event, false); });
    box.addEventListener('pointercancel', function (event) { release(event, true); });
    box.addEventListener('lostpointercapture', function (event) { release(event, true); });
    box.addEventListener('pointerleave', function (event) { if (dragging && !dragging.moved && !dragging.touch) release(event, true); });
    track.addEventListener('click', function (event) {
      if (performance.now() < suppressClickUntil) { event.preventDefault(); return; }
      var button = event.target.closest('.workpage__btn');
      if (button) select(parseInt(button.dataset.globalIndex, 10));
    });
    box.addEventListener('keydown', function (event) {
      var backwards = axis === 'y' ? 'ArrowUp' : 'ArrowLeft';
      var forwards = axis === 'y' ? 'ArrowDown' : 'ArrowRight';
      if (event.key === backwards || event.key === forwards) {
        event.preventDefault(); select(Math.round(target) + (event.key === forwards ? 1 : -1));
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault(); select(midpoint + (event.key === 'End' ? baseCount - 1 : 0));
      }
    });
    reset(selectedBase);
    return { reset: reset, refresh: refresh, isVisible: isVisible };
  }

  controllers = [createTrack(container, wrapper, 'y'), createTrack(containerMob, wrapperMob, 'x')].filter(Boolean);
  syncWorkVideos(selectedBase);
  syncProjectLink(selectedBase);
  setupMobileFirstVideoSafeBoot();
  var viewportTimer;
  function onViewportChange() {
    clearTimeout(viewportTimer);
    viewportTimer = setTimeout(function () {
      controllers.forEach(function (control) { control.refresh(); });
      syncWorkVideos(selectedBase);
    }, 120);
  }
  window.addEventListener('resize', onViewportChange);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', onViewportChange);
  if (document.fonts) document.fonts.ready.then(onViewportChange);
});

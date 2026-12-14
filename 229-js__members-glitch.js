'use strict';

(function () {
  var RADIO_PREFIX = 'members-rad';
  var RADIO_COUNT = 6;

  // Максимальные значения интенсивности глича (в пике эффект сильнее)
  var isNarrowMobile =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(max-width: 768px)").matches;
  // Быстрее: короче длительность и чуть меньше итераций (меньше "тяжести" кадра).
  var GLITCH_DURATION = isNarrowMobile ? 520 : 780; // мс
  var GLITCH_AMOUNT = isNarrowMobile ? 100 : 200;
  var GLITCH_ITERATIONS = isNarrowMobile ? 18 : 70;

  function getMembersContainers() {
    return [
      document.getElementById('members-img-cont1'),
      document.getElementById('members-img-cont2'),
      document.querySelector('.members__img-container.el3'),
      document.getElementById('members-img-cont4'),
      document.getElementById('members-img-cont5')
    ].filter(Boolean);
  }

  // Меняем в src только последнюю цифру перед расширением (1–5 в зависимости от radio)
  function buildSrcFromCurrent(imgSrc, memberIndex) {
    var path = imgSrc || '';
    if (path.indexOf('http') === 0) {
      try {
        path = new URL(path).pathname;
      } catch (e) {
        path = imgSrc;
      }
    }
    return path.replace(/(\d+)(\.(?:png|jpg|jpeg|webp))$/i, String(memberIndex) + '$2');
  }

  // Предзагрузка картинки, чтобы смена src не давала мигания
  function preloadImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { resolve(); };
      img.onerror = function () { resolve(); };
      img.src = src;
    });
  }

  function preloadAll(newSrcList) {
    var timeout = 2000;
    return Promise.race([
      Promise.all(newSrcList.map(preloadImage)),
      new Promise(function (r) { setTimeout(r, timeout); })
    ]);
  }

  function createGlitchCanvas(container) {
    var rect = container.getBoundingClientRect();
    var canvas = document.createElement('canvas');
    canvas.width = rect.width || container.clientWidth;
    canvas.height = rect.height || container.clientHeight;
    canvas.style.position = 'absolute';
    canvas.style.left = '0';
    canvas.style.top = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.className = 'members-glitch-canvas';
    container.appendChild(canvas);
    return canvas;
  }

  function drawGlitchFrame(ctx, img, canvas, intensity) {
    if (typeof intensity !== 'number') {
      intensity = 1;
    }
    // clamp 0–1
    if (intensity < 0) intensity = 0;
    if (intensity > 1) intensity = 1;

    var w = canvas.width;
    var h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    // базовый слой
    ctx.drawImage(img, 0, 0, w, h);

    // горизонтальные сдвиги (glitch‑полосы)
    var slices = Math.max(4, Math.round(GLITCH_ITERATIONS * intensity));
    var amount = GLITCH_AMOUNT * intensity;
    for (var i = 0; i < slices; i++) {
      var sliceHeight = (h / slices) * (0.5 + Math.random());
      var sy = Math.random() * (h - sliceHeight);
      var sx = 0;
      var sw = w;
      var dx = (Math.random() - 0.5) * amount;

      ctx.drawImage(
        canvas,
        sx,
        sy,
        sw,
        sliceHeight,
        dx,
        sy,
        sw,
        sliceHeight
      );
    }

    // Яркий RGB‑shift, дающий красноватые помехи (в пике сильнее)
    ctx.globalCompositeOperation = 'lighter';
    var shift = 2 + 10 * intensity;
    ctx.drawImage(canvas, shift, 0);   // сдвиг вправо
    ctx.drawImage(canvas, -shift, 0);  // сдвиг влево
    ctx.globalCompositeOperation = 'source-over';
  }

  function runGlitchAndSwap(container, img, newSrc) {
    if (!img) return;

    var canvas = createGlitchCanvas(container);
    var ctx = canvas.getContext('2d');
    var start = performance.now();
    var swapped = false;

    function frame(now) {
      var elapsed = now - start;
      var progress = Math.min(elapsed / GLITCH_DURATION, 1);

      // ромбовидная прогрессия: 0 → 1 → 0
      var intensity = progress <= 0.5
        ? progress / 0.5
        : (1 - progress) / 0.5;

      // В пике держим оверлей непрозрачным дольше — смена фото под ним не видна
      var opacity = intensity >= 0.88 ? 1 : intensity;
      canvas.style.opacity = String(opacity);

      // В момент максимального глича меняем картинку (уже в кэше после предзагрузки)
      if (!swapped && progress >= 0.5) {
        img.src = newSrc;
        swapped = true;
      }

      drawGlitchFrame(ctx, img, canvas, intensity);

      if (elapsed >= GLITCH_DURATION) {
        container.removeChild(canvas);
        return;
      }

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  function onMemberChange(memberIndex) {
    var containers = getMembersContainers();
    if (!containers.length) return;

    var tasks = [];
    var newSrcList = [];
    for (var i = 0; i < containers.length; i++) {
      var container = containers[i];
      var img = container.querySelector('img');
      if (!img) continue;
      var currentSrc = img.getAttribute('src') || img.src;
      var newSrc = buildSrcFromCurrent(currentSrc, memberIndex);
      if (currentSrc === newSrc) continue;
      tasks.push({ container: container, img: img, newSrc: newSrc });
      newSrcList.push(newSrc);
    }
    if (!tasks.length) return;

    // Сначала предзагружаем все новые фото — тогда смена src не даёт мигания
    preloadAll(newSrcList).then(function () {
      for (var j = 0; j < tasks.length; j++) {
        runGlitchAndSwap(tasks[j].container, tasks[j].img, tasks[j].newSrc);
      }
    });
  }

  // Пока только rad4 (thug) → цифра 1, rad5 (saver) → цифра 2. Остальные radio без смены фото.
  var RADIO_TO_DIGIT = {
    1: 3,
    2: 4,
    3: 5,
    4: 1,  // thug  → *1.webp
    5: 2,
    6: 6   // saver → *2.webp
  };

  function initRadios() {
    var id, radio, digit;
    for (var i = 1; i <= RADIO_COUNT; i++) {
      digit = RADIO_TO_DIGIT[i];
      if (digit == null) continue; // rad1, rad2, rad3 — пока ничего
      id = RADIO_PREFIX + i;
      radio = document.getElementById(id);
      if (!radio) continue;
      (function (d, input) {
        input.addEventListener('change', function () {
          if (input.checked) {
            onMemberChange(d);
          }
        });
      })(digit, radio);
    }
  }

  function init() {
    initRadios();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();


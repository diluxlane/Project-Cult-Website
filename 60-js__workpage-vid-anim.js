'use strict';

(function () {
  function initWorkpageVidAnim() {
    if (!window.gsap) return;

    var isWorkMob = window.matchMedia('(max-width: 1024px)').matches;
    var contmob = document.getElementById('workpage-vid-cont-mob');

    // Мобила: без анимации рамки — сразу финальное состояние + раскрытие контейнера (без .anim)
    if (isWorkMob && contmob) {
      gsap.set(['#workpage-vid-rect-bg-mob', '#workpage-vid-rect-stroke-mob'], {
        attr: { width: 350, height: 240, x: 4, y: 4 }
      });
      gsap.set('#workpage-vid-corner-1-mob', { attr: { x: 0, y: 0 } });
      gsap.set('#workpage-vid-corner-2-mob', { attr: { x: 350, y: 0 } });
      gsap.set('#workpage-vid-corner-3-mob', { attr: { x: 0, y: 240 } });
      gsap.set('#workpage-vid-corner-4-mob', { attr: { x: 350, y: 240 } });
      contmob.classList.remove('anim');
      return;
    }

    var wrapper = document.querySelector('.workpage__vid-wrapper');
    var cont = document.getElementById('workpage-vid-cont');
    if (!wrapper || !cont || !window.ScrollTrigger) return;

    gsap.registerPlugin(ScrollTrigger);

    // Центр viewBox 608×398 = (304, 199)
    var cx = 304;
    var cy = 199;

    var cxmob = 183;
    var cymob = 128;

    // Начальное состояние: прямоугольники «схлопнуты» в центр
    gsap.set(['#workpage-vid-rect-bg', '#workpage-vid-rect-stroke'], {
      attr: { width: 0, height: 0, x: cx, y: cy }
    });

    // Углы 8×8: центр квадрата в (304, 199) → x = 300, y = 195
    gsap.set(['#workpage-vid-corner-1', '#workpage-vid-corner-2', '#workpage-vid-corner-3', '#workpage-vid-corner-4'], {
      attr: { x: 300, y: 195 }
    });

    gsap.set(['#workpage-vid-rect-bg-mob', '#workpage-vid-rect-stroke-mob'], {
      attr: { width: 0, height: 0, x: cxmob, y: cymob }
    });

    gsap.set(['#workpage-vid-corner-1-mob', '#workpage-vid-corner-2-mob', '#workpage-vid-corner-3-mob', '#workpage-vid-corner-4-mob'], {
      attr: { x: 179, y: 124 }
    });

    var tl = gsap.timeline({
      scrollTrigger: {
        trigger: wrapper,
        start: '10% center',
        end: '10% center',
        scrub: false,
        markers: false
      }
    });

    tl.to({}, { duration: 1 });

    tl.to(['#workpage-vid-rect-bg', '#workpage-vid-rect-stroke'], {
      attr: { width: 600, height: 390, x: 4, y: 4 },
      duration: 0.5
    }, 1);

    tl.to('#workpage-vid-corner-1', { attr: { x: 0, y: 0 }, duration: 0.5 }, 1);
    tl.to('#workpage-vid-corner-2', { attr: { x: 600, y: 0 }, duration: 0.5 }, 1);
    tl.to('#workpage-vid-corner-3', { attr: { x: 0, y: 390 }, duration: 0.5 }, 1);
    tl.to('#workpage-vid-corner-4', { attr: { x: 600, y: 390 }, duration: 0.5 }, 1);

    tl.to(['#workpage-vid-rect-bg-mob', '#workpage-vid-rect-stroke-mob'], {
      attr: { width: 350, height: 240, x: 4, y: 4 },
      duration: 0.5
    }, 1);

    tl.to('#workpage-vid-corner-1-mob', { attr: { x: 0, y: 0 }, duration: 0.5 }, 1);
    tl.to('#workpage-vid-corner-2-mob', { attr: { x: 350, y: 0 }, duration: 0.5 }, 1);
    tl.to('#workpage-vid-corner-3-mob', { attr: { x: 0, y: 240 }, duration: 0.5 }, 1);
    tl.to('#workpage-vid-corner-4-mob', { attr: { x: 350, y: 240 }, duration: 0.5 }, 1);

    tl.call(function () {
      cont.classList.remove('anim');
      if (contmob) contmob.classList.remove('anim');
    }, null, 1);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWorkpageVidAnim);
  } else {
    initWorkpageVidAnim();
  }
})();

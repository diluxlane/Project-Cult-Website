'use strict';

(function () {
  var cx = 364;
  var cy = 224;
  var cornerCenterX = 360;
  var cornerCenterY = 220;

  var cxmob = 183;
  var cymob = 263;
  var cornerCenterXmob = 179;
  var cornerCenterYmob = 259;

  var SEL = {
    wrapper: '.workpage-nolink-pop__wrapper',
    blur: '.workpage-nolink-pop__blur',
    cont: '.workpage-nolink-pop__content-container',
    link: '#workpage-project-link',
  };

  function setClosedState() {
    var cont = document.querySelector(SEL.cont);
    if (!cont || !window.gsap) return;

    gsap.set(['#workpage-nolink-pop-rect-bg', '#workpage-nolink-pop-rect-stroke'], {
      attr: { width: 0, height: 0, x: cx, y: cy },
    });
    gsap.set(
      [
        '#workpage-nolink-pop-corner-1',
        '#workpage-nolink-pop-corner-2',
        '#workpage-nolink-pop-corner-3',
        '#workpage-nolink-pop-corner-4',
      ],
      { attr: { x: cornerCenterX, y: cornerCenterY } }
    );

    gsap.set(['#workpage-nolink-pop-rect-bg-mob', '#workpage-nolink-pop-rect-stroke-mob'], {
      attr: { width: 0, height: 0, x: cxmob, y: cymob },
    });
    gsap.set(
      [
        '#workpage-nolink-pop-corner-1-mob',
        '#workpage-nolink-pop-corner-2-mob',
        '#workpage-nolink-pop-corner-3-mob',
        '#workpage-nolink-pop-corner-4-mob',
      ],
      { attr: { x: cornerCenterXmob, y: cornerCenterYmob } }
    );

    cont.classList.add('anim');
  }

  function openWithAnimation() {
    var cont = document.querySelector(SEL.cont);
    if (!cont || !window.gsap) return;

    setClosedState();

    var tl = gsap.timeline();
    tl.to(
      ['#workpage-nolink-pop-rect-bg', '#workpage-nolink-pop-rect-stroke'],
      {
        attr: { width: 719, height: 439, x: 4.5, y: 4.5 },
        duration: 0.3,
        ease: 'power2.out',
      },
      0
    );
    tl.to('#workpage-nolink-pop-corner-1', { attr: { x: 0, y: 0 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#workpage-nolink-pop-corner-2', { attr: { x: 720, y: 0 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#workpage-nolink-pop-corner-3', { attr: { x: 0, y: 440 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#workpage-nolink-pop-corner-4', { attr: { x: 720, y: 440 }, duration: 0.3, ease: 'power2.out' }, 0);

    tl.to(
      ['#workpage-nolink-pop-rect-bg-mob', '#workpage-nolink-pop-rect-stroke-mob'],
      {
        attr: { width: 350, height: 510, x: 4, y: 4 },
        duration: 0.3,
        ease: 'power2.out',
      },
      0
    );
    tl.to('#workpage-nolink-pop-corner-1-mob', { attr: { x: 0, y: 0 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#workpage-nolink-pop-corner-2-mob', { attr: { x: 350, y: 0 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#workpage-nolink-pop-corner-3-mob', { attr: { x: 0, y: 510 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#workpage-nolink-pop-corner-4-mob', { attr: { x: 350, y: 510 }, duration: 0.3, ease: 'power2.out' }, 0);

    tl.call(function () {
      cont.classList.remove('anim');
      if (typeof window.cultPopupTypeParagraph === 'function') {
        window.cultPopupTypeParagraph('.workpage-nolink-pop__text-wrapper', { cps: 60 });
      }
    });
  }

  function openPop() {
    var wrapper = document.querySelector(SEL.wrapper);
    var blur = document.querySelector(SEL.blur);
    if (!wrapper || !blur) return;

    wrapper.classList.add('is-open');
    wrapper.setAttribute('aria-hidden', 'false');
    blur.classList.add('is-active');
    openWithAnimation();
  }

  function closePop() {
    var wrapper = document.querySelector(SEL.wrapper);
    var blur = document.querySelector(SEL.blur);
    if (!wrapper || !blur) return;

    blur.classList.remove('is-active');

    var cont = document.querySelector(SEL.cont);
    var inner = document.querySelector('.workpage-nolink-pop__content-wrapper');
    if (cont && window.gsap) {
      if (inner) {
        try {
          gsap.set(inner, { visibility: 'hidden' });
        } catch (e) {}
      }
      var tl = gsap.timeline({
        onComplete: function () {
          if (typeof window.cultPopupResetParagraph === 'function') {
            window.cultPopupResetParagraph('.workpage-nolink-pop__text-wrapper');
          }
          wrapper.classList.remove('is-open');
          wrapper.setAttribute('aria-hidden', 'true');
          setClosedState();
          if (inner) {
            try {
              gsap.set(inner, { clearProps: 'visibility' });
            } catch (e) {}
          }
        },
      });

      tl.to(
        ['#workpage-nolink-pop-rect-bg', '#workpage-nolink-pop-rect-stroke'],
        {
          attr: { width: 0, height: 0, x: cx, y: cy },
          duration: 0.25,
          ease: 'power2.in',
        },
        0
      );
      tl.to(
        '#workpage-nolink-pop-corner-1',
        { attr: { x: cornerCenterX, y: cornerCenterY }, duration: 0.25, ease: 'power2.in' },
        0
      );
      tl.to(
        '#workpage-nolink-pop-corner-2',
        { attr: { x: cornerCenterX, y: cornerCenterY }, duration: 0.25, ease: 'power2.in' },
        0
      );
      tl.to(
        '#workpage-nolink-pop-corner-3',
        { attr: { x: cornerCenterX, y: cornerCenterY }, duration: 0.25, ease: 'power2.in' },
        0
      );
      tl.to(
        '#workpage-nolink-pop-corner-4',
        { attr: { x: cornerCenterX, y: cornerCenterY }, duration: 0.25, ease: 'power2.in' },
        0
      );

      tl.to(
        ['#workpage-nolink-pop-rect-bg-mob', '#workpage-nolink-pop-rect-stroke-mob'],
        {
          attr: { width: 0, height: 0, x: cxmob, y: cymob },
          duration: 0.25,
          ease: 'power2.in',
        },
        0
      );
      tl.to(
        '#workpage-nolink-pop-corner-1-mob',
        { attr: { x: cornerCenterXmob, y: cornerCenterYmob }, duration: 0.25, ease: 'power2.in' },
        0
      );
      tl.to(
        '#workpage-nolink-pop-corner-2-mob',
        { attr: { x: cornerCenterXmob, y: cornerCenterYmob }, duration: 0.25, ease: 'power2.in' },
        0
      );
      tl.to(
        '#workpage-nolink-pop-corner-3-mob',
        { attr: { x: cornerCenterXmob, y: cornerCenterYmob }, duration: 0.25, ease: 'power2.in' },
        0
      );
      tl.to(
        '#workpage-nolink-pop-corner-4-mob',
        { attr: { x: cornerCenterXmob, y: cornerCenterYmob }, duration: 0.25, ease: 'power2.in' },
        0
      );
    } else {
      if (typeof window.cultPopupResetParagraph === 'function') {
        window.cultPopupResetParagraph('.workpage-nolink-pop__text-wrapper');
      }
      wrapper.classList.remove('is-open');
      wrapper.setAttribute('aria-hidden', 'true');
      setClosedState();
    }
  }

  function isPlaceholderProjectHref(href) {
    if (href == null) return true;
    var h = String(href).trim();
    if (!h || h === '#') return true;
    if (/^javascript:/i.test(h)) return true;
    return !/^https?:\/\//i.test(h);
  }

  function init() {
    var link = document.querySelector(SEL.link);
    var wrapper = document.querySelector(SEL.wrapper);
    var blur = document.querySelector(SEL.blur);
    if (!link || !wrapper || !blur) return;

    setClosedState();

    blur.addEventListener('click', function () {
      closePop();
    });

    link.addEventListener(
      'click',
      function (e) {
        if (e.defaultPrevented) return;
        if (e.button !== 0) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var href = link.getAttribute('href');
        if (!isPlaceholderProjectHref(href)) return;
        e.preventDefault();
        openPop();
      },
      false
    );

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!wrapper.classList.contains('is-open')) return;
      closePop();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

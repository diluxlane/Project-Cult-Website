'use strict';

/**
 * Печать текста в одном <p> внутри обёртки — как runFormpopTypewriter в formpop.js,
 * с курсором .is-live-typing (как main.js).
 */
(function (w) {
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderWithBreaks(el, text) {
    el.innerHTML = text
      .split('\n')
      .map(function (line) {
        return escapeHtml(line);
      })
      .join('<br>');
  }

  /**
   * @param {string} wrapperSelector — e.g. '.leadpop__text-wrapper'
   * @param {{ cps?: number, datasetKey?: string }} [opts]
   */
  w.cultPopupTypeParagraph = function (wrapperSelector, opts) {
    if (!w.gsap) return;
    opts = opts || {};
    var cps = opts.cps != null ? opts.cps : 60;
    var datasetKey = opts.datasetKey || 'cultPopupFinalText';

    var wrap = document.querySelector(wrapperSelector);
    if (!wrap) return;
    var p = wrap.querySelector('p');
    if (!p) return;

    if (p._cultTypeTween) {
      p._cultTypeTween.kill();
      p._cultTypeTween = null;
    }

    if (!p.dataset[datasetKey]) {
      p.dataset[datasetKey] = (p.innerText || '')
        .replace(/[ \t]+\n/g, '\n')
        .trimEnd();
    }
    var clean = (p.dataset[datasetKey] || '').replace(/\u00a0/g, ' ');
    if (!clean.length) return;

    renderWithBreaks(p, '');
    p.classList.add('is-live-typing');

    var state = { i: 0 };
    p._cultTypeTween = gsap.to(state, {
      i: clean.length,
      duration: Math.max(0.15, clean.length / cps),
      ease: 'none',
      snap: { i: 1 },
      onUpdate: function () {
        renderWithBreaks(p, clean.slice(0, state.i));
      },
      onComplete: function () {
        renderWithBreaks(p, clean);
        p.classList.remove('is-live-typing');
        p.style.minHeight = '';
        p._cultTypeTween = null;
      },
      onInterrupt: function () {
        p.classList.remove('is-live-typing');
        p.style.minHeight = '';
        p._cultTypeTween = null;
      },
    });
  };

  w.cultPopupResetParagraph = function (wrapperSelector, opts) {
    opts = opts || {};
    var datasetKey = opts.datasetKey || 'cultPopupFinalText';
    var wrap = document.querySelector(wrapperSelector);
    if (!wrap) return;
    var p = wrap.querySelector('p');
    if (!p) return;

    if (p._cultTypeTween) {
      p._cultTypeTween.kill();
      p._cultTypeTween = null;
    }
    p.classList.remove('is-live-typing');
    renderWithBreaks(p, '');
    p.style.minHeight = '';
  };
})(window);

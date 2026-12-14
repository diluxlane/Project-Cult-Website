'use strict';
/* Zyberlane credits card: opens from the footer "i", closes on Escape, veil click or the close button. */
(function () {
  var openBtn = document.querySelector('[data-cult-credits-open]');
  var card = document.getElementById('cult-credits-card');
  if (!openBtn || !card) return;

  var lastFocus = null;

  function focusables() {
    return Array.prototype.slice.call(
      card.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])')
    ).filter(function (el) { return el.offsetParent !== null; });
  }

  function open() {
    lastFocus = document.activeElement;
    card.hidden = false;
    document.documentElement.classList.add('cult-credits-lock');
    var items = focusables();
    (items[0] || card).focus();
  }

  function close() {
    card.hidden = true;
    document.documentElement.classList.remove('cult-credits-lock');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  openBtn.addEventListener('click', function (e) { e.preventDefault(); open(); });

  card.addEventListener('click', function (e) {
    if (e.target.hasAttribute('data-cult-credits-close') || e.target.closest('[data-cult-credits-close]')) close();
  });

  card.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    var items = focusables();
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
})();

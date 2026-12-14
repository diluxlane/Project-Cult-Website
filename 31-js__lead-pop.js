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

  function setLeadPopClosedState() {
    var wrapper = document.querySelector('.leadpop__wrapper');
    var cont = document.querySelector('.leadpop__content-container');
    if (!wrapper || !cont || !window.gsap) return;

    gsap.set(['#lead-pop-rect-bg', '#lead-pop-rect-stroke'], {
      attr: { width: 0, height: 0, x: cx, y: cy }
    });
    gsap.set(['#lead-pop-corner-1', '#lead-pop-corner-2', '#lead-pop-corner-3', '#lead-pop-corner-4'], {
      attr: { x: cornerCenterX, y: cornerCenterY }
    });

    gsap.set(['#lead-pop-rect-bg-mob', '#lead-pop-rect-stroke-mob'], {
      attr: { width: 0, height: 0, x: cxmob, y: cymob }
    });
    gsap.set(['#lead-pop-corner-1-mob', '#lead-pop-corner-2-mob', '#lead-pop-corner-3-mob', '#lead-pop-corner-4-mob'], {
      attr: { x: cornerCenterXmob, y: cornerCenterYmob }
    });

    cont.classList.add('anim');
  }

  function openLeadPopWithAnimation() {
    var wrapper = document.querySelector('.leadpop__wrapper');
    var cont = document.querySelector('.leadpop__content-container');
    if (!wrapper || !cont || !window.gsap) return;

    setLeadPopClosedState();

    var tl = gsap.timeline();
    tl.to(['#lead-pop-rect-bg', '#lead-pop-rect-stroke'], {
      attr: { width: 719, height: 439, x: 4.5, y: 4.5 },
      duration: 0.3,
      ease: 'power2.out'
    }, 0);
    tl.to('#lead-pop-corner-1', { attr: { x: 0, y: 0 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#lead-pop-corner-2', { attr: { x: 720, y: 0 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#lead-pop-corner-3', { attr: { x: 0, y: 440 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#lead-pop-corner-4', { attr: { x: 720, y: 440 }, duration: 0.3, ease: 'power2.out' }, 0);

    tl.to(['#lead-pop-rect-bg-mob', '#lead-pop-rect-stroke-mob'], {
      attr: { width: 350, height: 510, x: 4, y: 4 },
      duration: 0.3,
      ease: 'power2.out'
    }, 0);
    tl.to('#lead-pop-corner-1-mob', { attr: { x: 0, y: 0 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#lead-pop-corner-2-mob', { attr: { x: 350, y: 0 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#lead-pop-corner-3-mob', { attr: { x: 0, y: 510 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#lead-pop-corner-4-mob', { attr: { x: 350, y: 510 }, duration: 0.3, ease: 'power2.out' }, 0);

    tl.call(function () {
      cont.classList.remove('anim');
      if (typeof window.cultPopupTypeParagraph === 'function') {
        window.cultPopupTypeParagraph('.leadpop__text-wrapper', { cps: 60 });
      }
    });
  }

  function openLeadPopup() {
    var wrapper = document.querySelector('.leadpop__wrapper');
    var blur = document.querySelector('.leadpop__blur');
    if (!wrapper || !blur) return;

    wrapper.classList.add('is-open');
    wrapper.setAttribute('aria-hidden', 'false');
    blur.classList.add('is-active');
    openLeadPopWithAnimation();
  }

  function closeLeadPopup() {
    var wrapper = document.querySelector('.leadpop__wrapper');
    var blur = document.querySelector('.leadpop__blur');
    if (!wrapper || !blur) return;

    blur.classList.remove('is-active');

    var cont = document.querySelector('.leadpop__content-container');
    var inner = document.querySelector('.leadpop__content-wrapper');
    if (cont && window.gsap) {
      if (inner) {
        try {
          gsap.set(inner, { visibility: 'hidden' });
        } catch (e) {}
      }
      var tl = gsap.timeline({
        onComplete: function () {
          if (typeof window.cultPopupResetParagraph === 'function') {
            window.cultPopupResetParagraph('.leadpop__text-wrapper');
          }
          wrapper.classList.remove('is-open');
          wrapper.setAttribute('aria-hidden', 'true');
          setLeadPopClosedState();
          if (inner) {
            try {
              gsap.set(inner, { clearProps: 'visibility' });
            } catch (e) {}
          }
        }
      });

      tl.to(['#lead-pop-rect-bg', '#lead-pop-rect-stroke'], {
        attr: { width: 0, height: 0, x: cx, y: cy },
        duration: 0.25,
        ease: 'power2.in'
      }, 0);
      tl.to('#lead-pop-corner-1', { attr: { x: cornerCenterX, y: cornerCenterY }, duration: 0.25, ease: 'power2.in' }, 0);
      tl.to('#lead-pop-corner-2', { attr: { x: cornerCenterX, y: cornerCenterY }, duration: 0.25, ease: 'power2.in' }, 0);
      tl.to('#lead-pop-corner-3', { attr: { x: cornerCenterX, y: cornerCenterY }, duration: 0.25, ease: 'power2.in' }, 0);
      tl.to('#lead-pop-corner-4', { attr: { x: cornerCenterX, y: cornerCenterY }, duration: 0.25, ease: 'power2.in' }, 0);

      tl.to(['#lead-pop-rect-bg-mob', '#lead-pop-rect-stroke-mob'], {
        attr: { width: 0, height: 0, x: cxmob, y: cymob },
        duration: 0.25,
        ease: 'power2.in'
      }, 0);
      tl.to('#lead-pop-corner-1-mob', { attr: { x: cornerCenterXmob, y: cornerCenterYmob }, duration: 0.25, ease: 'power2.in' }, 0);
      tl.to('#lead-pop-corner-2-mob', { attr: { x: cornerCenterXmob, y: cornerCenterYmob }, duration: 0.25, ease: 'power2.in' }, 0);
      tl.to('#lead-pop-corner-3-mob', { attr: { x: cornerCenterXmob, y: cornerCenterYmob }, duration: 0.25, ease: 'power2.in' }, 0);
      tl.to('#lead-pop-corner-4-mob', { attr: { x: cornerCenterXmob, y: cornerCenterYmob }, duration: 0.25, ease: 'power2.in' }, 0);
    } else {
      if (typeof window.cultPopupResetParagraph === 'function') {
        window.cultPopupResetParagraph('.leadpop__text-wrapper');
      }
      wrapper.classList.remove('is-open');
      wrapper.setAttribute('aria-hidden', 'true');
      setLeadPopClosedState();
    }
  }

  function buildLeadTelegramMessage() {
    var typeInput = document.querySelector('input[name="form-rad1"]:checked');
    var wayInput = document.querySelector('input[name="form-rad2"]:checked');
    var nameInput = document.querySelector('input[name="name"]');
    var contactInput = document.querySelector('input[name="contact"]');

    function labelTextFromRadio(input) {
      if (!input || !input.id) return '';
      // В форме нет value у radio, поэтому берём текст из label[for=...]
      var lbl = document.querySelector('label[for="' + input.id + '"]');
      if (!lbl) return '';
      return (lbl.textContent || '').replace(/\s+/g, ' ').trim();
    }

    var type = labelTextFromRadio(typeInput);
    var way = labelTextFromRadio(wayInput);
    var name = nameInput ? nameInput.value.trim() : '';
    var contact = contactInput ? contactInput.value.trim() : '';

    var msg = '📨 Заявка с лид магнита\n';
    msg += '• Type: ' + (type || '-') + '\n';
    msg += '• Way: ' + (way || '-') + '\n';
    msg += '• Name: ' + (name || '-') + '\n';
    msg += '• Contact: ' + (contact || '-');
    return msg;
  }

  function sendToTelegram(form) {
    return window.CultForms.send(form, buildLeadTelegramMessage());
  }

  function init() {
    var leadForm = document.querySelector('.lead__wrapper form.form');
    var wrapper = document.querySelector('.leadpop__wrapper');
    var blur = document.querySelector('.leadpop__blur');
    if (!leadForm || !wrapper || !blur || leadForm.dataset.cultSubmitBound) return;
    leadForm.dataset.cultSubmitBound = '1';
    var submitting = false;

    // Требует gsap, но анимации внутри open/close проверяются.
    setLeadPopClosedState();

    blur.addEventListener('click', function () {
      closeLeadPopup();
    });

    leadForm.addEventListener('submit', function (e) {
      e.preventDefault();

      if (submitting || !leadForm.reportValidity()) return;
      submitting = true;
      sendToTelegram(leadForm)
        .then(function () {
          openLeadPopup();
        })
        .catch(function () { /* Inline status is managed by CultForms. */ })
        .finally(function () { submitting = false; });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();


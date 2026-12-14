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

  var loadingTl = null;
  var progressTween = null;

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
      .map(function (line) { return escapeHtml(line); })
      .join('<br>');
  }

  function typeTo(el, finalText, opts) {
    if (!window.gsap) return null;
    var cps = (opts && opts.cps) || 26;
    var clean = finalText.replace(/\u00a0/g, ' ');
    var state = { i: 0 };
    renderWithBreaks(el, '');
    return gsap.to(state, {
      i: clean.length,
      duration: (Math.max(0.15, clean.length / cps) + Math.min(0.9, Math.max(0.15, clean.length / (cps >= 60 ? cps + 60 : cps)))) / 2,
      ease: 'none',
      snap: { i: 1 },
      onUpdate: function () {
        renderWithBreaks(el, clean.slice(0, state.i));
      },
      onComplete: function () {
        renderWithBreaks(el, clean);
      }
    });
  }

  function runFormpopTypewriter(selector, onComplete) {
    if (!window.gsap) return;
    var container = document.querySelector(selector);
    if (!container) return;
    var elements = container.tagName === 'P' ? [container] : Array.from(container.querySelectorAll('p'));
    elements = elements.filter(function (el) { return !el.querySelector('input'); });
    if (!elements.length) {
      if (onComplete) onComplete();
      return;
    }
    var tweens = [];
    elements.forEach(function (el, idx) {
      if (el._cultFormTypeTween) el._cultFormTypeTween.kill();
      if (el._cultFormFinalText === undefined) el._cultFormFinalText = (el.innerText || '').replace(/[ \t]+\n/g, '\n').replace(/\s+$/, '');
      var raw = el._cultFormFinalText;
      if (!raw) return;
      renderWithBreaks(el, '');
      var tween = typeTo(el, raw, { cps: 60 + idx * 2 });
      el._cultFormTypeTween = tween;
      if (tween) tweens.push(tween);
    });
    if (tweens.length && onComplete) {
      gsap.timeline({ onComplete: onComplete }).add(tweens, 0);
    } else if (onComplete) {
      onComplete();
    }
  }

  function resetLoading() {
    var requestForm = document.querySelector('.formpop__text-wrapper form');
    if (requestForm && requestForm.getAttribute('aria-busy') === 'true') return;
    if (requestForm) requestForm.classList.remove('cult-form-feedback');
    var status = requestForm && requestForm.querySelector('.cult-form-status');
    if (status) { status.textContent = ''; status.hidden = true; }
    document.querySelectorAll('.formpop__wrapper p').forEach(function (p) {
      if (p._cultFormTypeTween) { p._cultFormTypeTween.kill(); p._cultFormTypeTween = null; }
      if (p._cultFormFinalText !== undefined) renderWithBreaks(p, p._cultFormFinalText);
    });
    var bars = document.querySelectorAll('.formpop__loading-el');
    var percentEl = document.getElementById('formpop-loading-percent');
    var loadingWrapper = document.querySelector('.formpop__loading-wrapper');
    var textWrapper = document.querySelector('.formpop__text-wrapper');
    var successWrapper = document.querySelector('.formpop__sucess-wrapper');
    var optionInputs = document.querySelectorAll('input[name=\"formpop-option\"]');
    var answers = document.querySelectorAll('.formpop__answer');
    var scaleInputs = document.querySelectorAll('input[name=\"formpop-scale\"]');
    var answerDetails = document.querySelector('.formpop__answer-details');
    var nameInput = document.querySelector('input[name=\"formpop-name\"]');
    var emailInput = document.querySelector('input[name=\"formpop-email\"]');
    var finalText = document.querySelector('.formpop__final-text');
    var finalBtn = document.querySelector('.formpop__btn');

    if (loadingTl && window.gsap) {
      loadingTl.kill();
      loadingTl = null;
    }
    if (progressTween && window.gsap) {
      progressTween.kill();
      progressTween = null;
    }

    if (bars.length && window.gsap) {
      gsap.set(bars, { opacity: 0.45 });
    }
    if (percentEl) {
      percentEl.textContent = '0%';
    }
    if (loadingWrapper) {
      loadingWrapper.style.display = '';
      loadingWrapper.style.opacity = '';
    }
    if (textWrapper) {
      textWrapper.classList.remove('is-visible');
    }
    if (successWrapper) {
      successWrapper.classList.remove('is-visible');
      successWrapper.style.opacity = '';
      successWrapper.style.visibility = '';
    }
    if (optionInputs.length) {
      // сбрасываем выбор — ни одна опция не выбрана
      optionInputs.forEach(function (input) {
        input.checked = false;
      });
    }
    if (scaleInputs.length) {
      scaleInputs.forEach(function (input) {
        input.checked = false;
      });
    }
    if (answerDetails) {
      answerDetails.classList.remove('is-visible');
    }
    if (answers.length && window.gsap) {
      answers.forEach(function (ans) {
        ans.classList.remove('is-visible');
      });
    }
    if (nameInput) nameInput.value = '';
    if (emailInput) emailInput.value = '';
    if (finalText) finalText.classList.remove('is-visible');
    var optionsWrap = document.querySelector('.formpop__options');
    var scaleWrap = document.querySelector('.formpop__scale');
    if (optionsWrap) optionsWrap.classList.remove('is-visible');
    if (scaleWrap) scaleWrap.classList.remove('is-visible');
    if (finalBtn) finalBtn.classList.remove('is-visible');
  }

  function setFormPopClosedState() {
    var wrapper = document.querySelector('.formpop__wrapper');
    var cont = document.querySelector('.formpop__content-container');
    if (!wrapper || !cont || !window.gsap) return;

    gsap.set(['#playg-pop-rect-bg', '#playg-pop-rect-stroke'], {
      attr: { width: 0, height: 0, x: cx, y: cy }
    });

    gsap.set(['#playg-pop-rect-bg-mob', '#playg-pop-rect-stroke-mob'], {
      attr: { width: 0, height: 0, x: cxmob, y: cymob }
    });
    gsap.set(['#playg-pop-corner-1', '#playg-pop-corner-2', '#playg-pop-corner-3', '#playg-pop-corner-4'], {
      attr: { x: cornerCenterX, y: cornerCenterY }
    });

    gsap.set(['#playg-pop-corner-1-mob', '#playg-pop-corner-2-mob', '#playg-pop-corner-3-mob', '#playg-pop-corner-4-mob'], {
      attr: { x: cornerCenterXmob, y: cornerCenterYmob }
    });

    cont.classList.add('anim');
  }

  function openFormPopWithAnimation() {
    var wrapper = document.querySelector('.formpop__wrapper');
    var cont = document.querySelector('.formpop__content-container');
    if (!wrapper || !cont || !window.gsap) return;

    setFormPopClosedState();

    var tl = gsap.timeline();
    tl.to(['#playg-pop-rect-bg', '#playg-pop-rect-stroke'], {
      attr: { width: 719, height: 439, x: 4.5, y: 4.5 },
      duration: 0.3,
      ease: 'power2.out'
    }, 0);
    tl.to(['#playg-pop-rect-bg-mob', '#playg-pop-rect-stroke-mob'], {
      attr: { width: 350, height: 510, x: 4, y: 4 },
      duration: 0.3,
      ease: 'power2.out'
    }, 0);
    tl.to('#playg-pop-corner-1', { attr: { x: 0, y: 0 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#playg-pop-corner-2', { attr: { x: 720, y: 0 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#playg-pop-corner-3', { attr: { x: 0, y: 440 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#playg-pop-corner-4', { attr: { x: 720, y: 440 }, duration: 0.3, ease: 'power2.out' }, 0);

    tl.to('#playg-pop-corner-1-mob', { attr: { x: 0, y: 0 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#playg-pop-corner-2-mob', { attr: { x: 350, y: 0 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#playg-pop-corner-3-mob', { attr: { x: 0, y: 510 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#playg-pop-corner-4-mob', { attr: { x: 350, y: 510 }, duration: 0.3, ease: 'power2.out' }, 0);

    tl.call(function () {
      cont.classList.remove('anim');
    }, null, 0);
  }

  function closeFormPopWithAnimation(onComplete) {
    var wrapper = document.querySelector('.formpop__wrapper');
    var cont = document.querySelector('.formpop__content-container');
    if (!wrapper || !cont || !window.gsap) {
      if (typeof onComplete === 'function') onComplete();
      return;
    }

    var tl = gsap.timeline({
      onComplete: onComplete || null
    });
    tl.to(['#playg-pop-rect-bg', '#playg-pop-rect-stroke'], {
      attr: { width: 0, height: 0, x: cx, y: cy },
      duration: 0.25,
      ease: 'power2.in'
    }, 0);
    tl.to(['#playg-pop-rect-bg-mob', '#playg-pop-rect-stroke-mob'], {
      attr: { width: 0, height: 0, x: cxmob, y: cymob },
      duration: 0.25,
      ease: 'power2.in'
    }, 0);
    tl.to('#playg-pop-corner-1', { attr: { x: cornerCenterX, y: cornerCenterY }, duration: 0.25, ease: 'power2.in' }, 0);
    tl.to('#playg-pop-corner-2', { attr: { x: cornerCenterX, y: cornerCenterY }, duration: 0.25, ease: 'power2.in' }, 0);
    tl.to('#playg-pop-corner-3', { attr: { x: cornerCenterX, y: cornerCenterY }, duration: 0.25, ease: 'power2.in' }, 0);
    tl.to('#playg-pop-corner-4', { attr: { x: cornerCenterX, y: cornerCenterY }, duration: 0.25, ease: 'power2.in' }, 0);

    tl.to('#playg-pop-corner-1-mob', { attr: { x: cornerCenterXmob, y: cornerCenterYmob }, duration: 0.25, ease: 'power2.in' }, 0);
    tl.to('#playg-pop-corner-2-mob', { attr: { x: cornerCenterXmob, y: cornerCenterYmob }, duration: 0.25, ease: 'power2.in' }, 0);
    tl.to('#playg-pop-corner-3-mob', { attr: { x: cornerCenterXmob, y: cornerCenterYmob }, duration: 0.25, ease: 'power2.in' }, 0);
    tl.to('#playg-pop-corner-4-mob', { attr: { x: cornerCenterXmob, y: cornerCenterYmob }, duration: 0.25, ease: 'power2.in' }, 0);
    tl.call(function () {
      cont.classList.add('anim');
    }, null, 0);
  }

  function openFormPopup() {
    var wrapper = document.querySelector('.formpop__wrapper');
    var blur = document.querySelector('.formpop__blur');
    if (!wrapper || !blur) return;

    wrapper.classList.add('is-open');
    wrapper.setAttribute('aria-hidden', 'false');
    blur.classList.add('is-active');

    openFormPopWithAnimation();

    if (document.querySelector('.formpop__text-wrapper form[aria-busy="true"]')) return;

    if (window.gsap) {
      resetLoading();
      var bars = document.querySelectorAll('.formpop__loading-el');
      var percentEl = document.getElementById('formpop-loading-percent');
      var loadingWrapper = document.querySelector('.formpop__loading-wrapper');
      var textWrapper = document.querySelector('.formpop__text-wrapper');
      if (bars.length && percentEl && loadingWrapper && textWrapper) {
        var count = bars.length;
        var perBarDuration = 0.105;
        var stagger = 0.0325;
        var totalDuration = perBarDuration + stagger * (count - 1);

        loadingTl = gsap.timeline();
        loadingTl.to(bars, {
          opacity: 1,
          duration: perBarDuration,
          stagger: stagger,
          ease: 'power1.out'
        }, 0);

        var progress = { value: 0 };
        progressTween = gsap.to(progress, {
          value: 100,
          duration: totalDuration,
          ease: 'none',
          onUpdate: function () {
            percentEl.textContent = Math.round(progress.value) + '%';
          },
onComplete: function () {
                gsap.to(loadingWrapper, {
                  opacity: 0,
                  duration: 0.2,
                  onComplete: function () {
                    loadingWrapper.style.display = 'none';
                    textWrapper.classList.add('is-visible');
                    runFormpopTypewriter('.formpop__text-intro', function () {
                      var optionsWrap = document.querySelector('.formpop__options');
                      if (optionsWrap) optionsWrap.classList.add('is-visible');
                    });
                  }
                });
              }
        });
      }
    }
  }

  function closeFormPopup() {
    var wrapper = document.querySelector('.formpop__wrapper');
    var blur = document.querySelector('.formpop__blur');
    if (!wrapper || !blur) return;

    closeFormPopWithAnimation(function () {
      // Важно для aria: нельзя ставить aria-hidden=true на элемент,
      // внутри которого сейчас находится фокус.
      var ae = document.activeElement;
      if (ae && wrapper.contains(ae) && typeof ae.blur === 'function') {
        ae.blur();
      }

      var opener = document.querySelector('.header__inner-el.el8');
      if (opener && typeof opener.focus === 'function') opener.focus();

      wrapper.classList.remove('is-open');
      wrapper.setAttribute('aria-hidden', 'true');
      blur.classList.remove('is-active');
      setFormPopClosedState();
      resetLoading();
    });
  }
  

  const rows = document.querySelectorAll(".formpop__field-row");

  rows.forEach(row => {
    const input = row.querySelector("input");
    const textBlock = row.querySelector(".formpop__field-row-text");
  
    input.addEventListener("input", () => {
      if (input.value.length > 0) {
        textBlock.classList.add("typing");  // скрываем квадрат
      } else {
        textBlock.classList.remove("typing"); // если текст стёрли — снова показываем
      }
    });
  });

  function init() {
    var trigger = document.querySelector('.header__inner-el.el8');
    var wrapper = document.querySelector('.formpop__wrapper');
    var blur = document.querySelector('.formpop__blur');
    var optionInputs = document.querySelectorAll('input[name=\"formpop-option\"]');
    var scaleInputs = document.querySelectorAll('input[name=\"formpop-scale\"]');
    var answerDetails = document.querySelector('.formpop__answer-details');
    var nameInput = document.querySelector('input[name=\"formpop-name\"]');
    var emailInput = document.querySelector('input[name=\"formpop-email\"]');
    var finalText = document.querySelector('.formpop__final-text');
    var answerBlue = document.querySelector('.formpop__answer--blue');
    var answerMatrix = document.querySelector('.formpop__answer--matrix');
    if (!trigger || !wrapper || !blur) return;

    setFormPopClosedState();
    resetLoading();

    var textWrapperEl = document.querySelector('.formpop__text-wrapper');
    var successWrapperEl = document.querySelector('.formpop__sucess-wrapper');
    var optionsWrapEl = document.querySelector('.formpop__options');
    var scaleWrapEl = document.querySelector('.formpop__scale');
    var successGoBackBtn = null;
    if (successWrapperEl) {
      successGoBackBtn = successWrapperEl.querySelector('button');
    }

    trigger.addEventListener('click', function (e) {
      e.preventDefault();
      openFormPopup();
    });

    blur.addEventListener('click', closeFormPopup);

    if (optionInputs.length) {
      optionInputs.forEach(function (input) {
        input.addEventListener('change', function () {
          if (!input.checked) return;
          var type = input.value;

          if (answerBlue) answerBlue.classList.remove('is-visible');
          if (answerMatrix) answerMatrix.classList.remove('is-visible');

          if (type === 'matrix' && answerMatrix) {
            answerMatrix.classList.add('is-visible');
            var scaleWrap = document.querySelector('.formpop__scale');
            if (scaleWrap) scaleWrap.classList.remove('is-visible');
            runFormpopTypewriter('.formpop__answer--matrix', function () {
              if (scaleWrap) scaleWrap.classList.add('is-visible');
            });
          } else if (type === 'blue' && answerBlue) {
            answerBlue.classList.add('is-visible');
            runFormpopTypewriter('.formpop__answer--blue');
            if (finalText) finalText.classList.remove('is-visible');
            var finalBtn = document.querySelector('.formpop__btn');
            if (finalBtn) finalBtn.classList.remove('is-visible');
          }

          updateFinalVisibility();
        });
      });
    }

    if (scaleInputs.length && answerDetails) {
      scaleInputs.forEach(function (input) {
        input.addEventListener('change', function () {
          if (!input.checked) return;
          answerDetails.classList.add('is-visible');
        });
      });
    }

    function updateFinalVisibility() {
      if (!finalText || !nameInput || !emailInput) return;

      var matrixSelected = false;
      if (optionInputs && optionInputs.length) {
        optionInputs.forEach(function (input) {
          if (input.checked && input.value === 'matrix') {
            matrixSelected = true;
          }
        });
      }
      var shouldRun = matrixSelected;

      var hasName = nameInput.value.trim().length > 0;
      var email = emailInput.value.trim();
      var hasEmail = email.length > 0; // мягкая проверка: только непустое значение

      shouldRun = shouldRun && hasName && hasEmail;

      // Флаг: финальный тайпрайтер уже отработал.
      if (typeof updateFinalVisibility._shown === 'undefined') updateFinalVisibility._shown = false;

      var finalBtnNow = document.querySelector('.formpop__btn');

      if (!shouldRun) {
        finalText.classList.remove('is-visible');
        if (finalBtnNow) finalBtnNow.classList.remove('is-visible');
        updateFinalVisibility._shown = false;
        updateFinalVisibility._typing = false;
        return;
      }

      // Условия выполнены: показываем текст.
      finalText.classList.add('is-visible');

      // Кнопку показываем ТОЛЬКО после окончания печати.
      if (!updateFinalVisibility._shown && !updateFinalVisibility._typing) {
        updateFinalVisibility._typing = true;
        if (finalBtnNow) finalBtnNow.classList.remove('is-visible');

        runFormpopTypewriter('.formpop__final-text', function () {
          updateFinalVisibility._typing = false;
          updateFinalVisibility._shown = true;
          if (finalBtnNow) finalBtnNow.classList.add('is-visible');
        });
      } else if (updateFinalVisibility._shown) {
        if (finalBtnNow) finalBtnNow.classList.add('is-visible');
      }
    }

    if (nameInput) {
      nameInput.addEventListener('input', updateFinalVisibility);
    }
    if (emailInput) {
      emailInput.addEventListener('input', updateFinalVisibility);
    }
    
    /* ---------------- SEND TO TELEGRAM + SUCCESS ---------------- */
    function showFormSuccess() {
      var finalBtnEl = document.querySelector('.formpop__btn');
      if (successWrapperEl) successWrapperEl.classList.add('is-visible');
      if (textWrapperEl) textWrapperEl.classList.remove('is-visible');
      if (optionsWrapEl) optionsWrapEl.classList.remove('is-visible');
      if (scaleWrapEl) scaleWrapEl.classList.remove('is-visible');
      if (answerDetails) answerDetails.classList.remove('is-visible');
      if (answerBlue) answerBlue.classList.remove('is-visible');
      if (answerMatrix) answerMatrix.classList.remove('is-visible');
      if (finalText) finalText.classList.remove('is-visible');
      if (finalBtnEl) finalBtnEl.classList.remove('is-visible');

      // [go back] показываем только после печати успеха.
      if (successGoBackBtn) successGoBackBtn.style.display = 'none';

      runFormpopTypewriter('.formpop__sucess-wrapper', function () {
        if (successGoBackBtn) successGoBackBtn.style.display = '';
      });
    }

    function buildTelegramMessage() {
      var selectedOption = document.querySelector('input[name="formpop-option"]:checked');
      var selectedScale = document.querySelector('input[name="formpop-scale"]:checked');

      var type = selectedOption ? selectedOption.value : '';
      var scale = selectedScale ? selectedScale.value : '';
      var name = nameInput ? nameInput.value.trim() : '';
      var email = emailInput ? emailInput.value.trim() : '';

      function titleCase(s) {
        if (!s) return '';
        return String(s).charAt(0).toUpperCase() + String(s).slice(1);
      }

      var scaleLabel = scale === 'branding' ? 'Branding' : (scale === 'digital' ? 'Digital' : (scale ? titleCase(scale) : ''));

      var msg = '📨 Заявка с формы\n';
      if (type === 'matrix') {
        msg += '• Scale: ' + scaleLabel + '\n';
      }
      msg += '• Name: ' + name + '\n';
      msg += '• Email: ' + email;
      // На случай, если где-то в сообщении окажется кусок вида:
      // "@js__formpop.js:481" (часто попадает при копировании из консоли).
      return msg.replace(/@js\/formpop\.js:\d+/g, '').trim();
    }

    function sendToTelegram() {
      return window.CultForms.send(formEl, buildTelegramMessage());
    }

    var formEl = textWrapperEl ? textWrapperEl.querySelector('form') : null;
    if (formEl && !formEl.dataset.cultSubmitBound) {
      formEl.dataset.cultSubmitBound = '1';
      var submitting = false;
      formEl.addEventListener('submit', function (e) {
        e.preventDefault();
        if (submitting || !nameInput || !emailInput) return;

        var hasName = nameInput.value.trim().length > 0;
        var email = emailInput.value.trim();
        var hasEmail = email.length > 0; // мягкая проверка
        if (!hasName || !hasEmail) return;
        if (!emailInput.reportValidity()) return;

        // Доп. проверка: для матрицы нужен scale
        var selectedOption = document.querySelector('input[name="formpop-option"]:checked');
        if (selectedOption && selectedOption.value === 'matrix') {
          var selectedScale = document.querySelector('input[name="formpop-scale"]:checked');
          if (!selectedScale) return;
        }
        submitting = true;
        sendToTelegram()
          .then(function () {
            showFormSuccess();
          })
          .catch(function () { /* Inline status is managed by CultForms. */ })
          .finally(function () { submitting = false; });
      });
    }

    if (successGoBackBtn) {
      successGoBackBtn.addEventListener('click', function (e) {
        e.preventDefault();
        // Закрываем попап целиком
        if (typeof closeFormPopup === 'function') {
          closeFormPopup();
        } else {
          // fallback: если по какой-то причине функция недоступна
          resetLoading();
          if (successWrapperEl) successWrapperEl.classList.remove('is-visible');
        }
      });
    }

  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

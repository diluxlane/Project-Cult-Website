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

  function typePascal(el, finalText, opts) {
    if (!window.gsap) return null;
    var cps = (opts && opts.cps) || 26;
    var clean = finalText.replace(/\u00a0/g, ' ');
    var state = { i: 0 };
    renderWithBreaks(el, '');
    return gsap.to(state, {
      i: clean.length,
      duration: (Math.max(0.15, clean.length / cps) + Math.min(0.85, Math.max(0.15, clean.length / (cps === 40 ? 110 : cps)))) / 2,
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

  // Чтобы при повторном открытии/быстрых кликах тайпинг не пересекался.
  var activePascalMainTween = null;
  var activePascalOptionsTween = null;
  var activePascalTimeline = null;
  var pascalTypeRunId = 0;

  function runPascalTypewriter(onComplete) {
    if (!window.gsap) { if (onComplete) onComplete(); return; }
  
    var mainP = document.querySelector('.pascalpop__text-main');
    var optionsP = document.querySelector('.pascalpop__options-text');
    if (!mainP) { if (onComplete) onComplete(); return; }

    var optionsWrap = optionsP ? optionsP.closest('.pascalpop__options') : null;
    if (optionsWrap) {
      optionsWrap.classList.remove('is-visible');
      optionsWrap.style.opacity = '';
      optionsWrap.style.visibility = '';
    }

    pascalTypeRunId += 1;
    var runId = pascalTypeRunId;

    var finalCb = function () {
      // Если это onComplete от "старого" прогона — игнорируем.
      if (runId !== pascalTypeRunId) return;
      activePascalMainTween = null;
      activePascalOptionsTween = null;
      activePascalTimeline = null;
      if (onComplete) onComplete();
    };

    // Если попап открывали второй раз, пока печать ещё шла — останавливаем предыдущие твины.
    if (activePascalTimeline) {
      try { activePascalTimeline.kill(); } catch (e) {}
      activePascalTimeline = null;
    }
    if (activePascalMainTween) {
      try { activePascalMainTween.kill(); } catch (e) {}
      activePascalMainTween = null;
    }
    if (activePascalOptionsTween) {
      try { activePascalOptionsTween.kill(); } catch (e) {}
      activePascalOptionsTween = null;
    }

    // Кэшируем оригинальный текст. Иначе при повторном открытии mainP.innerText уже «частичный»,
    // и типрайтер печатает только оставшееся.
    if (!mainP.dataset.raw) {
      mainP.dataset.raw = (mainP.innerText || '')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\s+$/, '');
    }

    var mainRaw = mainP.dataset.raw || '';
    if (!mainRaw) { finalCb(); return; }
   
    var optionsRaw = '';
    if (optionsP) {
      if (!optionsP.dataset.raw) {
        optionsP.dataset.raw = (optionsP.innerText || '').replace(/[ \t]+\n/g, '\n').replace(/\s+$/, '');
      }
      optionsRaw = optionsP.dataset.raw || '';
      renderWithBreaks(optionsP, '');
    }
  
    renderWithBreaks(mainP, '');
    activePascalMainTween = typePascal(mainP, mainRaw, { cps: 40 });
    if (!activePascalMainTween) { finalCb(); return; }

    if (optionsP && optionsRaw) {
      activePascalTimeline = gsap
        .timeline({ onComplete: finalCb })
        .add(activePascalMainTween, 0)
        .add((activePascalOptionsTween = typePascal(optionsP, optionsRaw, { cps: 40 })), '>');
    } else {
      activePascalTimeline = gsap.timeline({ onComplete: finalCb }).add(activePascalMainTween, 0);
    }
  }

  // Тайпрайтер для wrong-текста ("Well that's cool...") и подписей try / leave
  function runWrongTypewriter(onComplete) {
    if (!window.gsap) {
      if (onComplete) onComplete();
      return;
    }
    var wrongWrap = document.querySelector('.pascalpop__text-wrapper.wrong');
    if (!wrongWrap) {
      if (onComplete) onComplete();
      return;
    }
    var p = wrongWrap.querySelector('p');
    if (!p) {
      if (onComplete) onComplete();
      return;
    }
    var raw = (p.innerText || '').replace(/[ \t]+\n/g, '\n').replace(/\s+$/, '');
    if (!raw) {
      if (onComplete) onComplete();
      return;
    }
    var wrongOptions = wrongWrap.querySelector('.pascalpop__wrong-options');
    var labels = wrongOptions
      ? Array.prototype.slice.call(wrongOptions.querySelectorAll('label'))
      : [];
    // Пока .pascalpop__wrong-options с visibility:hidden, innerText у label часто "".
    // textContent не зависит от «видимости» в дереве — иначе labRaw пустой и твины не вешаются.
    var labelTypeJobs = labels.map(function (lab) {
      return {
        el: lab,
        raw: (lab.textContent || '')
          .replace(/[ \t]+\n/g, '\n')
          .replace(/\s+$/, '')
      };
    });

    renderWithBreaks(p, '');

    var tl = gsap.timeline({ onComplete: onComplete });
    tl.add(typePascal(p, raw, { cps: 40 }), 0);
    tl.call(
      function () {
        labelTypeJobs.forEach(function (job) {
          renderWithBreaks(job.el, '');
        });
        if (wrongOptions) wrongOptions.classList.add('is-visible');
      },
      null,
      '>'
    );
    labelTypeJobs.forEach(function (job) {
      if (!job.raw) return;
      tl.add(typePascal(job.el, job.raw, { cps: 40 }), '>');
    });
  }

  function setHeaderPopClosedState() {
    var wrapper = document.querySelector('.pascalpop__wrapper');
    var cont = document.querySelector('.pascalpop__content-container');
    if (!wrapper || !cont || !window.gsap) return;

    gsap.set(['#header-pop-rect-bg', '#header-pop-rect-stroke'], {
      attr: { width: 0, height: 0, x: cx, y: cy }
    });
    gsap.set(['#header-pop-corner-1', '#header-pop-corner-2', '#header-pop-corner-3', '#header-pop-corner-4'], {
      attr: { x: cornerCenterX, y: cornerCenterY }
    });

    gsap.set(['#header-pop-rect-bg-mob', '#header-pop-rect-stroke-mob'], {
      attr: { width: 0, height: 0, x: cxmob, y: cymob }
    });
    gsap.set(['#header-pop-corner-1-mob', '#header-pop-corner-2-mob', '#header-pop-corner-3-mob', '#header-pop-corner-4-mob'], {
      attr: { x: cornerCenterXmob, y: cornerCenterYmob }
    });

    cont.classList.add('anim');
  }

  function openHeaderPopWithAnimation() {
    var wrapper = document.querySelector('.pascalpop__wrapper');
    var cont = document.querySelector('.pascalpop__content-container');
    if (!wrapper || !cont || !window.gsap) return;

    setHeaderPopClosedState();

    var tl = gsap.timeline();
    tl.to(['#header-pop-rect-bg', '#header-pop-rect-stroke'], {
      attr: { width: 719, height: 439, x: 4.5, y: 4.5 },
      duration: 0.3,
      ease: 'power2.out'
    }, 0);
    tl.to('#header-pop-corner-1', { attr: { x: 0, y: 0 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#header-pop-corner-2', { attr: { x: 720, y: 0 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#header-pop-corner-3', { attr: { x: 0, y: 440 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#header-pop-corner-4', { attr: { x: 720, y: 440 }, duration: 0.3, ease: 'power2.out' }, 0);
    
    tl.to(['#header-pop-rect-bg-mob', '#header-pop-rect-stroke-mob'], {
      attr: { width: 350, height: 510, x: 4, y: 4 },
      duration: 0.3,
      ease: 'power2.out'
    }, 0);
    tl.to('#header-pop-corner-1-mob', { attr: { x: 0, y: 0 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#header-pop-corner-2-mob', { attr: { x: 350, y: 0 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#header-pop-corner-3-mob', { attr: { x: 0, y: 510 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to('#header-pop-corner-4-mob', { attr: { x: 350, y: 510 }, duration: 0.3, ease: 'power2.out' }, 0);
    tl.call(function () {
      cont.classList.remove('anim');

      var loading = document.querySelector('.pascalpop__loading-wrapper');
      var textWrap = document.querySelector('.pascalpop__text-wrapper:not(.wrong)');
      var optionsWrap = document.querySelector('.pascalpop__options');
      var djWrapper = document.querySelector('.pascalpop__dj-wrapper');
      var wrongWrap = document.querySelector('.pascalpop__text-wrapper.wrong');
      var songCold = document.getElementById('pascalpop-song-cold');
      var songOnSight = document.getElementById('pascalpop-song-onsight');
      var wrongTry = document.getElementById('pascalpop-wrong-try');
      var wrongLeave = document.getElementById('pascalpop-wrong-leave');

      // сбрасываем состояние контента при каждом открытии
      if (loading) {
        loading.style.display = '';
        loading.style.opacity = '1';
      }
      if (textWrap) {
        textWrap.style.display = '';
        textWrap.classList.remove('is-visible');
        textWrap.style.opacity = '';
        textWrap.style.visibility = '';
      }
      if (optionsWrap) {
        optionsWrap.classList.remove('is-visible');
      }
      if (djWrapper) {
        djWrapper.classList.remove('is-visible');
        djWrapper.style.opacity = '';
        djWrapper.style.visibility = '';
      }
      if (wrongWrap) {
        wrongWrap.classList.remove('is-visible');
        wrongWrap.style.opacity = '';
        wrongWrap.style.visibility = '';
        wrongWrap.style.display = 'none';
      }
      if (songCold) songCold.checked = false;
      if (songOnSight) songOnSight.checked = false;
      if (wrongTry) wrongTry.checked = false;
      if (wrongLeave) wrongLeave.checked = false;

      if (loading && textWrap) {
        gsap.to(loading, {
          opacity: 0,
          duration: 0.3,
          delay: 0.34,
          onComplete: function () {
            loading.style.display = 'none';
            textWrap.classList.add('is-visible');
            runPascalTypewriter(function () {
              if (optionsWrap) optionsWrap.classList.add('is-visible');
            });
          }
        });
      }
    });
  }

  function openHeaderPopup() {
    var wrapper = document.querySelector('.pascalpop__wrapper');
    var blur = document.querySelector('.pascalpop__blur');
    if (!wrapper || !blur) return;

    wrapper.classList.add('is-open');
    wrapper.setAttribute('aria-hidden', 'false');
    blur.classList.add('is-active');

    openHeaderPopWithAnimation();
  }

  function closeHeaderPopup() {
    // Stop at the closing gesture, not after the visual closing animation.
    if (window.CultDJ) window.CultDJ.stop();
    var wrapper = document.querySelector('.pascalpop__wrapper');
    var blur = document.querySelector('.pascalpop__blur');
    if (!wrapper || !blur) return;

    blur.classList.remove('is-active');

    var cont = document.querySelector('.pascalpop__content-container');
    var inner = document.querySelector('.pascalpop__content-wrapper');
    if (cont && window.gsap) {
      if (inner) {
        try {
          gsap.set(inner, { visibility: 'hidden' });
        } catch (e) {}
      }
      var tl = gsap.timeline({
        onComplete: function () {
          wrapper.classList.remove('is-open');
          wrapper.setAttribute('aria-hidden', 'true');
          setHeaderPopClosedState();
          if (inner) {
            try {
              gsap.set(inner, { clearProps: 'visibility' });
            } catch (e) {}
          }
        }
      });
      tl.to(['#header-pop-rect-bg', '#header-pop-rect-stroke'], {
        attr: { width: 0, height: 0, x: cx, y: cy },
        duration: 0.25,
        ease: 'power2.in'
      }, 0);
      tl.to('#header-pop-corner-1', { attr: { x: cornerCenterX, y: cornerCenterY }, duration: 0.25, ease: 'power2.in' }, 0);
      tl.to('#header-pop-corner-2', { attr: { x: cornerCenterX, y: cornerCenterY }, duration: 0.25, ease: 'power2.in' }, 0);
      tl.to('#header-pop-corner-3', { attr: { x: cornerCenterX, y: cornerCenterY }, duration: 0.25, ease: 'power2.in' }, 0);
      tl.to('#header-pop-corner-4', { attr: { x: cornerCenterX, y: cornerCenterY }, duration: 0.25, ease: 'power2.in' }, 0);

      tl.to(['#header-pop-rect-bg-mob', '#header-pop-rect-stroke-mob'], {
        attr: { width: 0, height: 0, x: cxmob, y: cymob },
        duration: 0.25,
        ease: 'power2.in'
      }, 0);
      tl.to('#header-pop-corner-1-mob', { attr: { x: cornerCenterXmob, y: cornerCenterYmob }, duration: 0.25, ease: 'power2.in' }, 0);
      tl.to('#header-pop-corner-2-mob', { attr: { x: cornerCenterXmob, y: cornerCenterYmob }, duration: 0.25, ease: 'power2.in' }, 0);
      tl.to('#header-pop-corner-3-mob', { attr: { x: cornerCenterXmob, y: cornerCenterYmob }, duration: 0.25, ease: 'power2.in' }, 0);
      tl.to('#header-pop-corner-4-mob', { attr: { x: cornerCenterXmob, y: cornerCenterYmob }, duration: 0.25, ease: 'power2.in' }, 0);
      tl.call(function () {
        cont.classList.add('anim');
      }, null, 0);
    } else {
      wrapper.classList.remove('is-open');
      wrapper.setAttribute('aria-hidden', 'true');
      setHeaderPopClosedState();
    }
  }

function init() {
  
  var trigger = document.querySelector('.header__inner-el.el6');
  var wrapper = document.querySelector('.pascalpop__wrapper');
  var blur = document.querySelector('.pascalpop__blur');
  if (!trigger || !wrapper || !blur) return;

  setHeaderPopClosedState();

  /* ---------------- SELECTORS ---------------- */

  var songColdOriginal = document.getElementById('pascalpop-song-cold');
  var songOnSightOriginal = document.getElementById('pascalpop-song-onsight');

  var textWrap = document.querySelector('.pascalpop__text-wrapper:not(.wrong)');
  var optionsWrap = document.querySelector('.pascalpop__options');

  var djWrapper = document.querySelector('.pascalpop__dj-wrapper');

  var wrongWrap = document.querySelector('.pascalpop__text-wrapper.wrong');
  if (wrongWrap && !wrongWrap.dataset.original) {
    wrongWrap.dataset.original = wrongWrap.innerHTML;
  }

  var wrongOptions = document.querySelector('.pascalpop__wrong-options');

  /* ---------------- FIX DOUBLE LISTENERS ---------------- */

  var songCold = null;
  var songOnSight = null;

  if (songColdOriginal) {
    songCold = songColdOriginal.cloneNode(true);
    songColdOriginal.replaceWith(songCold);
  }

  if (songOnSightOriginal) {
    songOnSight = songOnSightOriginal.cloneNode(true);
    songOnSightOriginal.replaceWith(songOnSight);
  }

  /* ---------------- RESET STATE ---------------- */

  function resetPopupState() {
    if (textWrap) {
      if (window.gsap) {
        try {
          gsap.killTweensOf(textWrap);
        } catch (e) {}
      }
      textWrap.style.display = '';
      textWrap.classList.remove('is-visible');
      textWrap.style.opacity = '';
      textWrap.style.visibility = '';
    }
  
    if (optionsWrap) {
      // Options должны появляться только после завершения typewriter.
      // resetPopupState вызывается при закрытии — поэтому НЕ показываем их сразу.
      optionsWrap.classList.remove('is-visible');
      optionsWrap.style.opacity = '';

      var questionEl = document.querySelector(
        '.pascalpop__text-wrapper .pascalpop__options-text'
      );
      if (questionEl) {
        questionEl.style.display = 'none';
      }
    }
  
    if (djWrapper) {
      if (window.gsap) {
        try {
          gsap.killTweensOf(djWrapper);
        } catch (e) {}
      }
      djWrapper.classList.remove('is-visible');
      djWrapper.style.opacity = '';
      djWrapper.style.visibility = '';
    }
  
    if (wrongWrap) {
      if (window.gsap) {
        try {
          gsap.killTweensOf(wrongWrap);
        } catch (e) {}
      }
      wrongWrap.classList.remove('is-visible');
      wrongWrap.style.display = 'none';
      wrongWrap.style.opacity = '';
      wrongWrap.style.visibility = '';

      var wrongVid = wrongWrap.querySelector('.pascalpop__wrong-vid');
      if (wrongVid) wrongVid.style.display = 'none';
  
      // Восстанавливаем только содержимое wrongWrap без вставки options-text
      if (wrongWrap.dataset.original) {
        wrongWrap.innerHTML = wrongWrap.dataset.original;
      }
    }
  
    if (wrongOptions) {
      wrongOptions.classList.remove('is-visible');
    }
  
    if (songCold) songCold.checked = false;
    if (songOnSight) songOnSight.checked = false;
    var wTryNow = document.getElementById('pascalpop-wrong-try');
    var wLeaveNow = document.getElementById('pascalpop-wrong-leave');
    if (wTryNow) wTryNow.checked = false;
    if (wLeaveNow) wLeaveNow.checked = false;
  }

  /* ---------------- ON SIGHT BRANCH ---------------- */

  if (songOnSight && textWrap && djWrapper) {

    songOnSight.addEventListener('change', function () {

      if (!songOnSight.checked) return;

      if (window.gsap) {

        gsap.to(textWrap, {
          opacity: 0,
          duration: 0.25,
          onComplete: function () {
            textWrap.style.display = 'none';
          }
        });

        gsap.to(djWrapper, {
          duration: 0.25,
          opacity: 1,
          onStart: function () {
            djWrapper.classList.add('is-visible');
          }
        });

      } else {

        textWrap.style.display = 'none';
        djWrapper.classList.add('is-visible');

      }

    });

  }

  /* ---------------- COLD BRANCH ---------------- */

  if (songCold && textWrap && wrongWrap) {

    songCold.addEventListener('change', function () {

      if (!songCold.checked) return;

      if (window.gsap) {

        if (textWrap) {
          gsap.to(textWrap, {
            opacity: 0,
            duration: 0.25,
            onComplete: function () {
              textWrap.style.display = 'none';
            }
          });
        }

        if (optionsWrap) {
          gsap.to(optionsWrap, {
            opacity: 0,
            duration: 0.25,
            onComplete: function () {
              optionsWrap.classList.remove('is-visible');
            }
          });
        }

        if (wrongOptions) {
          wrongOptions.classList.remove('is-visible');
        }

        gsap.to(wrongWrap, {
          duration: 0.25,
          opacity: 1,
          onStart: function () {

            wrongWrap.style.display = '';
            wrongWrap.classList.add('is-visible');

            var wrongVid = wrongWrap.querySelector('.pascalpop__wrong-vid');
            if (wrongVid) wrongVid.style.display = '';

            var question = document.querySelector('.pascalpop__options-text');

            if (question) {
              question.style.display = 'none';
            }

            runWrongTypewriter(function () {

              if (question) {
                question.style.display = '';
              }

              if (wrongOptions) {
                wrongOptions.classList.add('is-visible');
              }

            });

          }
        });

      } else {

        if (textWrap) textWrap.style.display = 'none';
        if (optionsWrap) optionsWrap.classList.remove('is-visible');

        if (wrongOptions) {
          wrongOptions.classList.remove('is-visible');
        }

        wrongWrap.style.display = '';
        wrongWrap.classList.add('is-visible');

        var wrongVid = wrongWrap.querySelector('.pascalpop__wrong-vid');
        if (wrongVid) wrongVid.style.display = '';

        runWrongTypewriter(function () {
          if (wrongOptions) {
            wrongOptions.classList.add('is-visible');
          }
        });

      }

    });

  }

  /* ---------------- DJ PAD SOUNDS ---------------- */
  /* Правые кнопки: звук через data-sound.
     data-pad-action="track" — один трек, повторное нажатие с начала.
     data-pad-action="stop" — остановить всю DJ-музыку.
     Левые пад/клавиши 1–6: cult1.mp3 … cult6.mp3 по индексу. */

  var defaultPadSounds = [
    '/Project-Cult-Website/music/dj/cult1.mp3',
    '/Project-Cult-Website/music/dj/cult2.mp3',
    '/Project-Cult-Website/music/dj/cult3.mp3',
    '/Project-Cult-Website/music/dj/cult4.mp3',
    '/Project-Cult-Website/music/dj/cult5.mp3',
    '/Project-Cult-Website/music/dj/cult6.mp3'
  ];

  function playPadSoundSrc(src) { if (window.CultDJ) CultDJ.play(src, false); }
  function playTrackPad(src) { if (window.CultDJ) CultDJ.play(src, true); }
  function stopAllDjMusic() { if (window.CultDJ) CultDJ.stop(); }

  function playPadSound(index) {
    playPadSoundSrc(defaultPadSounds[index % defaultPadSounds.length]);
  }

  function getPadSoundFromBtn(btn) {
    return btn.getAttribute('data-sound') || '';
  }

  function getPadActionFromBtn(btn) {
    return btn.getAttribute('data-pad-action') || '';
  }

  function handleRightPadBtn(btn) {
    var action = getPadActionFromBtn(btn);
    if (action === 'stop') {
      stopAllDjMusic();
      return;
    }
    var src = getPadSoundFromBtn(btn);
    if (!src) return;
    if (action === 'track') {
      playTrackPad(src);
      return;
    }
    playPadSoundSrc(src);
  }

  function pulsePadBtn(btn) {
    if (!btn) return;
    btn.classList.add('is-pressed');
    window.setTimeout(function () {
      btn.classList.remove('is-pressed');
    }, 120);
  }

  function getPadKeyFromBtn(btn) {
    var p = btn.querySelector('p');
    if (!p) return '';
    var text = (p.textContent || '').trim();
    if (!text) return '';
    return text.charAt(0).toLowerCase();
  }

  function wirePadSounds(selector, withPulse, useDataSound) {

    var btns = document.querySelectorAll(selector);
    if (!btns.length) return;

    btns.forEach(function (btn, index) {

      var skipClickUntil = 0;
      function triggerSound() {
        if (withPulse) pulsePadBtn(btn);
        if (useDataSound) handleRightPadBtn(btn);
        else playPadSound(index);
      }
      btn.addEventListener('pointerdown', function (event) {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        skipClickUntil = performance.now() + 650;
        triggerSound();
      });
      // Keyboard/assistive activation produces a click without pointerdown.
      // A pointer's follow-up click must not trigger the sample a second time.
      btn.addEventListener('click', function (event) {
        if (event.detail > 0 || performance.now() < skipClickUntil) return;
        triggerSound();
      });

    });

  }

  wirePadSounds('.pascalpop__dj-right-btn', true, true);
  wirePadSounds('.pascalpop__dj-left-btn');
  wirePadSounds('.pascalpop__dj-left-btnsmall');
  wirePadSounds('.pascalpop__dj-left-bot-btn');

  var rightPadKeyMap = {};
  document.querySelectorAll('.pascalpop__dj-right-btn').forEach(function (btn) {
    var key = getPadKeyFromBtn(btn);
    if (key) rightPadKeyMap[key] = { btn: btn };
  });

  function activateRightPadByKey(key) {
    var entry = rightPadKeyMap[key];
    if (!entry) return;
    pulsePadBtn(entry.btn);
    handleRightPadBtn(entry.btn);
  }

  /* ---------------- DJ PAD KEYBOARD ---------------- */
  /* Буквы с правых кнопок (a, s, d, …) + 1–6 для cult1–cult6, когда пульт открыт */
  function onDjKeydown(e) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    var wrapper = document.querySelector('.pascalpop__wrapper');
    var djWrapper = document.querySelector('.pascalpop__dj-wrapper');
    if (!wrapper || !djWrapper || !wrapper.classList.contains('is-open')) return;
    if (!djWrapper.classList.contains('is-visible')) return;
    var key = e.key.toLowerCase();
    if (rightPadKeyMap[key]) {
      e.preventDefault();
      activateRightPadByKey(key);
      return;
    }
    if (key >= '1' && key <= '6') {
      e.preventDefault();
      playPadSound(parseInt(key, 10) - 1);
    }
  }
  document.addEventListener('keydown', onDjKeydown);

  /* ---------------- WRONG ACTIONS ---------------- */
  /* Делегирование: после resetPopupState innerHTML wrong-блока меняется — прямые listener на input отваливаются.
     try — заново открыть попап с анимацией; leave — закрыть попап. Клик по label тоже ловим. */

  function wrongClickTargetIsTry(t) {
    if (!t) return false;
    var el = t.nodeType === 1 ? t : t.parentElement;
    if (!el || typeof el.closest !== 'function') return false;
    if (el.id === 'pascalpop-wrong-try') return true;
    return !!el.closest('label[for="pascalpop-wrong-try"]');
  }

  function wrongClickTargetIsLeave(t) {
    if (!t) return false;
    var el = t.nodeType === 1 ? t : t.parentElement;
    if (!el || typeof el.closest !== 'function') return false;
    if (el.id === 'pascalpop-wrong-leave') return true;
    return !!el.closest('label[for="pascalpop-wrong-leave"]');
  }

  wrapper.addEventListener('click', function (e) {
    var t = e.target;
    var isTry = wrongClickTargetIsTry(t);
    var isLeave = wrongClickTargetIsLeave(t);
    if (!isTry && !isLeave) return;

    if (isTry) {
      window.setTimeout(function () {
        resetPopupState();
        openHeaderPopWithAnimation();
      }, 0);
      return;
    }

    if (isLeave) {
      window.setTimeout(function () {
        closeHeaderPopup();
        resetPopupState();
      }, 0);
    }
  });

  /* ---------------- OPEN / CLOSE ---------------- */

  trigger.addEventListener('click', function (e) {

    e.preventDefault();
    openHeaderPopup();

  });

  blur.addEventListener('click', function () {

    closeHeaderPopup();
    resetPopupState();

  });

}



  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();


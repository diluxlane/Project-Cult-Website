// Универсальный эффект живой печати (как в консоли) с использованием GSAP + ScrollTrigger
// 
// Использование:
// 1. Оберните ваши текстовые обёртки в контейнер с классом "live-type-group"
// 2. Настройте параметры через data-атрибуты:
//    - data-wrapper-selector: CSS селектор для обёрток (по умолчанию: "> *")
//    - data-line-delay: задержка перед началом анимации всей группы в секундах (по умолчанию: 0)
//    - data-cps: скорость печати в символах в секунду (по умолчанию: 26)
//    - data-trigger-start: позиция начала ScrollTrigger (по умолчанию: "top 85%")
//
// Важно: Все обёртки в группе начинают анимироваться одновременно (параллельно)
// Курсор "/" появляется только когда текст начинает печататься
//
// Пример:
//   <div class="live-type-group" 
//        data-wrapper-selector=".text-wrapper"
//        data-line-delay="2"
//        data-cps="30"
//        data-trigger-start="top 80%"
//        style="display: contents;">
//     <div class="text-wrapper"><p>Строка 1</p><p>Строка 2</p></div>
//     <div class="text-wrapper"><p>Строка 3</p></div>
//   </div>
(() => {
  function supportsWebmVideo() {
    try {
      const v = document.createElement("video");
      if (!v || typeof v.canPlayType !== "function") return false;
      const checks = [
        'video/webm; codecs="vp9,opus"',
        'video/webm; codecs="vp8,vorbis"',
        "video/webm",
      ];
      return checks.some((type) => {
        const res = v.canPlayType(type);
        return !!res && res !== "no";
      });
    } catch (e) {
      return false;
    }
  }

  function toMp4Url(url) {
    if (!url || typeof url !== "string") return url;
    return url.replace(/\.webm(\?.*)?$/i, ".mp4$1");
  }

  function applyLegacySafariVideoFallback() {
    if (window.CultMedia) return;
    if (supportsWebmVideo()) return;
    document.documentElement.classList.add("no-webm-video");

    const videos = document.querySelectorAll("video");
    videos.forEach((video) => {
      let changed = false;
      const src = video.getAttribute("src");
      if (src && /\.webm(\?.*)?$/i.test(src)) {
        video.setAttribute("src", toMp4Url(src));
        changed = true;
      }

      const sources = video.querySelectorAll("source");
      sources.forEach((source) => {
        const sourceSrc = source.getAttribute("src");
        if (sourceSrc && /\.webm(\?.*)?$/i.test(sourceSrc)) {
          source.setAttribute("src", toMp4Url(sourceSrc));
          source.setAttribute("type", "video/mp4");
          changed = true;
        }
      });

      if (changed && typeof video.load === "function") {
        video.load();
      }
    });
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderWithBreaks(el, text) {
    el.innerHTML = text
      .split("\n")
      .map((line) => escapeHtml(line))
      .join("<br>");
  }

  function releaseTypingHeight(el) {
    el.style.minHeight = "";
  }

  /**
   * Резерв min-height для всех строк обёртки одним проходом вёрстки.
   * Если мерить каждый <p> по очереди (как в reserveTypingHeight), соседние строки уже пустые —
   * в flex-рядах (например .motto__text-wrapper.el3) высота занижается и блок прыгает при наборе.
   */
  function reserveTypingHeightsForWrapper(textElements) {
    textElements.forEach((el) => {
      const clean = (el.dataset.finalText || "").replace(/\u00a0/g, " ");
      if (!clean.length) {
        releaseTypingHeight(el);
        renderWithBreaks(el, "");
      } else {
        renderWithBreaks(el, clean);
      }
    });
    textElements.forEach((el) => {
      const clean = (el.dataset.finalText || "").replace(/\u00a0/g, " ");
      if (!clean.length) return;
      el.style.minHeight = `${el.offsetHeight}px`;
    });
    textElements.forEach((el) => {
      const clean = (el.dataset.finalText || "").replace(/\u00a0/g, " ");
      if (!clean.length) return;
      renderWithBreaks(el, "");
    });
  }

  /** Резерв высоты по полному тексту без курсора — совпадает с финалом после снятия .is-live-typing (line-height в CSS стабилизирует курсор) */
  function reserveTypingHeight(el, clean) {
    if (!clean.length) {
      releaseTypingHeight(el);
      renderWithBreaks(el, "");
      return;
    }
    renderWithBreaks(el, clean);
    el.style.minHeight = `${el.offsetHeight}px`;
    renderWithBreaks(el, "");
  }

  // Эффект печати для одного элемента (только печать вперёд, без стирания)
  // deferReleaseHeight: не снимать min-height здесь — иначе первая строка сжимается раньше второй и весь блок «прыгает»; снимать разом в onComplete родительского timeline
  function typeTo(
    el,
    finalText,
    { cps = 28, deferReleaseHeight = false, skipInitialReserve = false } = {}
  ) {
    const clean = finalText.replace(/\u00a0/g, " ");
    const state = { i: 0 };

    if (!skipInitialReserve) {
      reserveTypingHeight(el, clean);
    } else if (!clean.length) {
      releaseTypingHeight(el);
      renderWithBreaks(el, "");
    }
  
    // Фаза печати вперёд
    const typeForward = gsap.to(state, {
      i: clean.length,
      duration: Math.max(0.15, clean.length / cps),
      ease: "none",
      snap: { i: 1 },
      onInterrupt: () => {
        if (el.id !== "loader-cul") {
          el.classList.remove("is-live-typing");
        }
        releaseTypingHeight(el);
      },
      onUpdate: () => {
        renderWithBreaks(el, clean.slice(0, state.i));
  
        // Класс для мигающего курсора во время печати
        if (!el.classList.contains("is-live-typing")) {
          el.classList.add("is-live-typing");
        }
      },
      onComplete: () => {
        renderWithBreaks(el, clean);
        if (!deferReleaseHeight) {
          releaseTypingHeight(el);
          if (el.id !== "loader-cul") {
            el.classList.remove("is-live-typing");
          }
        }
        // deferReleaseHeight: класс курсора снимаем разом для всей обёртки — иначе первая строка без курсора ниже второй с курсором и скачут отступы
        // для #loader-cul в defer-режиме wrapper onComplete не снимает класс
      },
    });
  
    return typeForward;
  }

  function initGroup(groupEl) {
    // Get settings from data-attributes with defaults
    const isNarrowLayout = window.matchMedia("(max-width: 1024px)").matches;
    const ua = navigator.userAgent || "";
    const touchMac =
      navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1;
    const isIpadLike = /iPad/.test(ua) || touchMac;
    const isIpadPortraitNow =
      isIpadLike &&
      window.matchMedia("(orientation: portrait)").matches &&
      window.innerWidth >= 768 &&
      window.innerWidth <= 1366;
    let groupDelay = parseFloat(groupEl.dataset.lineDelay) || 0; // delay before entire group starts
    if (
      isNarrowLayout &&
      groupEl.dataset.lineDelayMobile !== undefined &&
      groupEl.dataset.lineDelayMobile !== ""
    ) {
      const d = parseFloat(groupEl.dataset.lineDelayMobile);
      if (!isNaN(d)) groupDelay = d;
    }
    const cps = parseFloat(groupEl.dataset.cps) || 26;
    const isMobile = window.matchMedia("(max-width: 460px)").matches;
    const isIpadPortraitLayout =
      document.documentElement.classList.contains("cult-ipad-portrait") ||
      isIpadPortraitNow;
    const triggerStart = (isIpadPortraitLayout && groupEl.dataset.triggerStartIpad)
      ? groupEl.dataset.triggerStartIpad
      : (isMobile && groupEl.dataset.triggerStartMobile)
        ? groupEl.dataset.triggerStartMobile
        : (groupEl.dataset.triggerStart || "top 85%");
    const wrapperSelector = groupEl.dataset.wrapperSelector || "> *"; // default: direct children
    const triggerSelector = groupEl.dataset.scrollTrigger || ""; // optional: внешний триггер
    const showMarkers = groupEl.dataset.markers === "true" || groupEl.dataset.markers === ""; // поддержка маркеров
    const erase = groupEl.dataset.erase === "true"; // для групп, где нужно потом стирать текст (по скроллу)
    const requireScrollOnIpad =
      isIpadPortraitLayout && groupEl.dataset.requireScrollIpad === "true";
    let typingTl = null;

    function isLiveTypeWrapperVisible(el) {
      const st = window.getComputedStyle(el);
      return !el.hasAttribute("data-live-dynamic") && st.display !== "none" && st.visibility !== "hidden";
    }

    const wrappers = Array.from(groupEl.querySelectorAll(wrapperSelector)).filter(
      isLiveTypeWrapperVisible
    );
    if (!wrappers.length) return;

    function resetTyping() {
      if (typingTl) {
        typingTl.kill();
        typingTl = null;
      }
    
      wrappers.forEach((wrap) => {
        let textElements = Array.from(wrap.querySelectorAll("p"));
        if (!textElements.length) textElements = Array.from(wrap.querySelectorAll("span"));
        if (!textElements.length) textElements = [wrap];
    
        textElements.forEach((el) => {
          renderWithBreaks(el, "");
          releaseTypingHeight(el);
          el.classList.remove("is-live-typing");
        });
      });
    }
    // Экспортируем reset наружу: нужно для возврата назад (bfcache)
    groupEl._liveTypeReset = resetTyping;
    // Определяем элемент-триггер
    let triggerEl = wrappers[0]; // по умолчанию первый wrapper (как было)
    if (triggerSelector) {
      const externalTrigger = document.querySelector(triggerSelector);
      if (externalTrigger) {
        triggerEl = externalTrigger;
      }
    }

    // Prepare: сохраняем финальный текст и резервируем высоты пакетом по обёртке (важно для flex-строк)
    wrappers.forEach((wrap) => {
      // Ищем p, если нет - ищем span, если нет - работаем с самим элементом
      let textElements = Array.from(wrap.querySelectorAll("p"));
      if (textElements.length === 0) {
        textElements = Array.from(wrap.querySelectorAll("span"));
      }
      if (textElements.length === 0) {
        // Если нет ни p, ни span, работаем с самим wrapper'ом
        textElements = [wrap];
      }

      textElements.forEach((el) => {
        el.dataset.finalText = (el.innerText || "").replace(/[ \t]+\n/g, "\n").trimEnd();
      });
      reserveTypingHeightsForWrapper(textElements);
    });

    // Если включен режим erase: печатаем при входе, мгновенно скрываем при выходе
    if (erase) {
      const threshold = parseFloat(groupEl.dataset.threshold) || 0.5; // пока не используем, но оставим для будущего

      // В режиме erase прячем текст сразу (иначе при Back на верх страницы он виден до onEnter)
      resetTyping();

      const playTyping = () => {
        resetTyping();
      
        typingTl = gsap.timeline();
      
        if (groupDelay > 0) {
          typingTl.to({}, { duration: groupDelay });
        }
      
        wrappers.forEach((wrap) => {
          let textElements = Array.from(wrap.querySelectorAll("p"));
          if (!textElements.length) textElements = Array.from(wrap.querySelectorAll("span"));
          if (!textElements.length) textElements = [wrap];
      
          const wrapperTl = gsap.timeline({
            onComplete: () => {
              textElements.forEach((el) => {
                if (el.id !== "loader-cul") {
                  el.classList.remove("is-live-typing");
                }
                releaseTypingHeight(el);
              });
            },
          });
      
          reserveTypingHeightsForWrapper(textElements);
          textElements.forEach((el, idx) => {
            const lineCps = cps + idx * 2;
            wrapperTl.add(
              typeTo(el, el.dataset.finalText, {
                cps: lineCps,
                deferReleaseHeight: true,
                skipInitialReserve: true,
              }),
              0
            );
          });
      
          typingTl.add(wrapperTl, 0);
        });
      };

      function scrollYNow() {
        return (
          window.scrollY ||
          window.pageYOffset ||
          document.documentElement.scrollTop ||
          0
        );
      }

      /**
       * iPad Safari: onEnter иногда срабатывает на «ложном» refresh до реального скролла.
       * Не вешаем отдельный listener на window.scroll — он даёт «первый скролл = печать».
       * Сверяемся с пиксельным start у ScrollTrigger (маркер data-trigger-start-ipad).
       */
      function playTypingWhenAllowed(st) {
        if (!requireScrollOnIpad) {
          playTyping();
          return;
        }
        if (!st) return;
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (!st.isActive) return;
            const y = scrollYNow();
            const startPx =
              typeof st.start === "number" && !Number.isNaN(st.start) ? st.start : null;
            if (startPx != null && y + 12 < startPx) return;
            playTyping();
          });
        });
      }

      ScrollTrigger.create({
        trigger: triggerEl,
        start: triggerStart,
        end: "bottom top",
        markers: showMarkers,
        invalidateOnRefresh: true,
      
        onEnter: (self) => playTypingWhenAllowed(self),
        // В режиме erase стираем только когда пользователь реально скроллит "назад" (вверх).
        onLeaveBack: (self) => {
          if (self?.direction === -1) resetTyping();
        },
      
        // При входе назад (скролл вверх снова возвращает блок во вьюпорт) запускаем печать снова.
        onEnterBack: (self) => playTypingWhenAllowed(self),
      });

      return;
    }

    // Функция запуска анимации (одноразовая, без scrub)
    const startAnimation = () => {
      const tl = gsap.timeline();

      // Add delay before entire group starts
      if (groupDelay > 0) {
        tl.to({}, { duration: groupDelay });
      }

      // Start all wrappers simultaneously (parallel) after delay
      wrappers.forEach((wrap) => {
        // Ищем p, если нет - ищем span, если нет - работаем с самим элементом
        let textElements = Array.from(wrap.querySelectorAll("p"));
        if (textElements.length === 0) {
          textElements = Array.from(wrap.querySelectorAll("span"));
        }
        if (textElements.length === 0) {
          // Если нет ни p, ни span, работаем с самим wrapper'ом
          textElements = [wrap];
        }
        if (!textElements.length) return;

        // Create separate timeline for each wrapper to run in parallel
        const wrapperTl = gsap.timeline({
          onComplete: () => {
            textElements.forEach((el) => {
              if (el.id !== "loader-cul") {
                el.classList.remove("is-live-typing");
              }
              releaseTypingHeight(el);
            });
          },
        });
        
        reserveTypingHeightsForWrapper(textElements);
        // Type each line (all start simultaneously within wrapper)
        textElements.forEach((el, idx) => {
          const lineCps = cps + idx * 2; // slight speed variation per line
          const anim = typeTo(el, el.dataset.finalText, {
            cps: lineCps,
            deferReleaseHeight: true,
            skipInitialReserve: true,
          });
          wrapperTl.add(anim, 0);
        });

        // Add wrapper timeline to main timeline at current position (after delay, all together)
        tl.add(wrapperTl, groupDelay > 0 ? groupDelay : 0);
      });
    };

    // Проверяем, нужно ли запускать сразу без скролла
    const noScroll = groupEl.dataset.noScroll === "true" || groupEl.dataset.noScroll === "";
    
    if (noScroll) {
      // Запускаем сразу при загрузке
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", startAnimation);
      } else {
        startAnimation();
      }
    } else {
      // Запускаем через ScrollTrigger с оптимизацией
      ScrollTrigger.create({
        trigger: triggerEl,
        start: triggerStart,
        once: true,
        // Оптимизация: не обновляем при каждом скролле
        refreshPriority: -1,
        markers: showMarkers, // маркеры для отладки
        onEnter: startAnimation,
      });
    }
  }

  function init() {
    applyLegacySafariVideoFallback();
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);

    // // Lenis smooth scroll (инерционный скролл и для мыши, и для тачпада)
    // if (window.Lenis) {
    //   const lenis = new Lenis({
    //     duration: 1.1,
    //     easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    //     smoothWheel: true,
    //     smoothTouch: false, // на мобильных можно включить при желании
    //     wheelMultiplier: 1,
    //     touchMultiplier: 1.5
    //   });

    //   // обновляем ScrollTrigger при каждом тике Lenis
    //   lenis.on("scroll", () => {
    //     if (window.ScrollTrigger) {
    //       ScrollTrigger.update();
    //     }
    //   });

    //   function raf(time) {
    //     lenis.raf(time);
    //     requestAnimationFrame(raf);
    //   }
    //   requestAnimationFrame(raf);
    // }

    // Find all groups with class "live-type-group"
    const groups = document.querySelectorAll(".live-type-group");
    groups.forEach((group) => initGroup(group));

    // Возврат назад (bfcache): на некоторых браузерах ScrollTrigger не срабатывает,
    // и "erase" блоки остаются видимыми вверху страницы.
    window.addEventListener("pageshow", (e) => {
      if (!e.persisted) return;
      document.querySelectorAll('.live-type-group[data-erase="true"]').forEach((g) => {
        if (typeof g._liveTypeReset === "function") g._liveTypeReset();
      });
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    });


  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

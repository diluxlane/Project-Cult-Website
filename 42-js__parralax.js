gsap.registerPlugin(ScrollTrigger);

const isMobileViewport = window.matchMedia("(max-width: 1024px)").matches;
const ua = navigator.userAgent || "";
const touchMac = navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1;
const isIpadLike = /iPad/.test(ua) || touchMac;
const isIpadLandscape = isIpadLike && window.innerWidth > window.innerHeight;
const isIpadPortrait =
  isIpadLike &&
  window.matchMedia("(orientation: portrait)").matches &&
  window.innerWidth >= 768 &&
  window.innerWidth <= 1366;

const FORCE_IPAD_LOCK_DEBUG = (function () {
  try {
    if (typeof window === "undefined") return false;
    var qs = window.location && window.location.search ? window.location.search : "";
    if (/(?:\?|&)forceIpadLock=1(?:&|$)/.test(qs)) return true;
    return (localStorage.getItem("cult-force-ipad-lock") || "") === "1";
  } catch (e) {
    return false;
  }
})();

function isIpadPortraitFixTarget() {
  if (FORCE_IPAD_LOCK_DEBUG) return true;
  if (!isIpadLike) return false;
  var root = document.documentElement;
  var byClass = !!(root && root.classList.contains("cult-ipad-portrait"));
  var byMedia = window.matchMedia("(orientation: portrait)").matches;
  var byRatio = window.innerHeight >= window.innerWidth;
  var inRange = window.innerWidth >= 768 && window.innerWidth <= 1366;
  return inRange && (byClass || byMedia || byRatio);
}
const useMobileScrollProfile = isMobileViewport || isIpadLike;
const parallaxLightMotion =
  useMobileScrollProfile ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const servicesTitleBlurReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;

if (!parallaxLightMotion && !isIpadLandscape) {
  // На некоторых загрузках/браузерах (особенно Win) ScrollTrigger может быть ещё не готов —
  // тогда весь файл падает и wheel-инерция не включается.
  try {
    if (
      typeof ScrollTrigger !== "undefined" &&
      ScrollTrigger &&
      typeof ScrollTrigger.normalizeScroll === "function"
    ) {
      ScrollTrigger.normalizeScroll(true);
    }
  } catch (err) {}
}

const scrubScrollLinked = useMobileScrollProfile ? 0.6 : true;

// iPad iOS (особенно последние версии) может менять высоту вьюпорта на старте
// из-за адресной строки/visualViewport → ScrollTrigger получает прогресс > 0 уже при загрузке.
// Делаем поздний refresh после стабилизации, только для iPad в портрете.
function scheduleScrollTriggerRefresh() {
  try {
    if (
      typeof ScrollTrigger === "undefined" ||
      !ScrollTrigger ||
      typeof ScrollTrigger.refresh !== "function"
    ) {
      return;
    }
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        ScrollTrigger.refresh();
      });
    });
  } catch (e) {}
}

if (isIpadPortraitFixTarget()) {
  try {
    document.documentElement.classList.add("main-second-locked");
  } catch (e) {}
  window.addEventListener("load", function () {
    setTimeout(scheduleScrollTriggerRefresh, 220);
  });
  window.addEventListener("orientationchange", function () {
    setTimeout(scheduleScrollTriggerRefresh, 260);
  });
  if (window.visualViewport && typeof window.visualViewport.addEventListener === "function") {
    window.visualViewport.addEventListener("resize", function () {
      setTimeout(scheduleScrollTriggerRefresh, 160);
    });
  }
}

function armMainSecondOnFirstScroll(triggers) {
  if (!isIpadPortraitFixTarget() || !Array.isArray(triggers) || triggers.length === 0) return;
  try {
    // Жёсткая фиксация начального состояния: на новом iOS Safari
    // scrub-таймлайны иногда применяют прогресс > 0 ещё до первого скролла.
    if (typeof gsap !== "undefined") {
      gsap.set("#main-second-title", { opacity: 0 });
      gsap.set(".main__alt-video", { opacity: 0 });
      gsap.set(".main__second-anim", { scale: 0 });
    }
  } catch (e) {}

  triggers.forEach(function (st) {
    if (!st || typeof st.disable !== "function") return;
    try {
      st.disable(false, true);
    } catch (e) {}
  });

  var activated = false;
  var interactionStarted = false;
  function markInteraction() {
    interactionStarted = true;
  }
  function activate() {
    if (activated || !interactionStarted) return;
    // Нельзя требовать st.isActive: на iPad portrait триггеры сначала disabled —
    // у отключённого ScrollTrigger isActive ложный → main-second-locked никогда не снимался,
    // CSS (scale(0) / opacity:0 !important) навсегда скрывал рамку и #main-second-title.
    if (window.scrollY <= 8) return;
    activated = true;
    window.removeEventListener("touchstart", markInteraction, passiveOpts);
    window.removeEventListener("pointerdown", markInteraction, passiveOpts);
    window.removeEventListener("touchmove", activate, passiveOpts);
    window.removeEventListener("wheel", wheelActivate, passiveOpts);
    try {
      document.documentElement.classList.remove("main-second-locked");
    } catch (e) {}
    triggers.forEach(function (st) {
      if (!st || typeof st.enable !== "function") return;
      try {
        st.enable();
      } catch (e) {}
    });
    if (typeof ScrollTrigger !== "undefined" && typeof ScrollTrigger.update === "function") {
      try {
        ScrollTrigger.update();
      } catch (e) {}
    }
    scheduleScrollTriggerRefresh();
  }
  var passiveOpts = { passive: true };
  function wheelActivate() {
    interactionStarted = true;
    activate();
  }
  window.addEventListener("touchstart", markInteraction, passiveOpts);
  window.addEventListener("pointerdown", markInteraction, passiveOpts);
  window.addEventListener("touchmove", activate, passiveOpts);
  window.addEventListener("wheel", wheelActivate, passiveOpts);
}

let currentY = window.scrollY;
let targetY = window.scrollY;
let lenis = null;
let isScrolling = false;

// RAF id для инерционного updateScroll: нужен, чтобы при клике по якорям
// не продолжать “догонять” старую позицию и не уводить скролл обратно.
let scrollRAF = null;
// Блокируем инерционный updateScroll во время навигации по #hash.
// Иначе он может перезаписать реальный position, и создаётся эффект "никуда не кликается".
let anchorNavigationInProgress = false;

const maxScroll = () =>
  document.documentElement.scrollHeight - window.innerHeight;

function syncVirtualScrollToWindow() {
  const y = window.scrollY;
  currentY = y;
  targetY = y;
}
function scrollToY(y) {
  if (lenis && typeof lenis.scrollTo === "function") {
    lenis.scrollTo(y, { immediate: true });
  } else {
    window.scrollTo(0, y);
  }
}

if (!useMobileScrollProfile && !isIpadLandscape && typeof window !== "undefined" && typeof Lenis !== "undefined") {
  lenis = new Lenis({
    duration: 0.9,
    easing: function (t) {
      return Math.min(1, 1.001 - Math.pow(2, -10 * t));
    },
    smooth: true,
    smoothTouch: true,
    gestureOrientation: "vertical",
    wheelMultiplier: 1.2,
  });

  function lenisRaf(time) {
    if (lenis && typeof lenis.raf === "function") {
      lenis.raf(time);
    }
    if (
      typeof ScrollTrigger !== "undefined" &&
      ScrollTrigger &&
      typeof ScrollTrigger.update === "function"
    ) {
      ScrollTrigger.update();
    }
    requestAnimationFrame(lenisRaf);
  }
  requestAnimationFrame(lenisRaf);

  if (
    typeof ScrollTrigger !== "undefined" &&
    ScrollTrigger &&
    typeof ScrollTrigger.scrollerProxy === "function"
  ) {
    ScrollTrigger.scrollerProxy(document.body, {
      scrollTop: function (value) {
        return arguments.length ? lenis.scrollTo(value) : window.scrollY;
      },
      getBoundingClientRect: function () {
        return {
          top: 0,
          left: 0,
          width: window.innerWidth,
          height: window.innerHeight,
        };
      },
      fixedMarkers: true,
    });
  }

  if (lenis && typeof lenis.on === "function") {
    lenis.on("scroll", function () {
      syncVirtualScrollToWindow();
      if (
        typeof ScrollTrigger !== "undefined" &&
        ScrollTrigger &&
        typeof ScrollTrigger.update === "function"
      ) {
        ScrollTrigger.update();
      }
    });
  }
}

if (!useMobileScrollProfile && (!lenis || typeof lenis.scrollTo !== "function")) {
  // Если Lenis не загрузился, не даём полностью "сломанный" опыт:
  // оставляем нативный скролл и просто поддерживаем синхрон ScrollTrigger.
  window.addEventListener(
    "scroll",
    function () {
      syncVirtualScrollToWindow();
      if (
        typeof ScrollTrigger !== "undefined" &&
        ScrollTrigger &&
        typeof ScrollTrigger.update === "function"
      ) {
        ScrollTrigger.update();
      }
    },
    { passive: true }
  );
}

if (!useMobileScrollProfile) {
  // Браузер сам крутит scrollY по якорю — подтягиваем виртуальный скролл, иначе откат назад.
  window.addEventListener("hashchange", function () {
    try {
      if (scrollRAF) {
        cancelAnimationFrame(scrollRAF);
        scrollRAF = null;
      }
    } catch (err) {}
    isScrolling = false;
    setTimeout(function () {
      try {
        var id = (window.location.hash || "").slice(1);
        if (id) {
          var el = document.getElementById(id);
          if (el && typeof el.scrollIntoView === "function") {
            el.scrollIntoView({ behavior: "auto", block: "start" });
          }
        }
      } catch (err) {}
      anchorNavigationInProgress = false;
      requestAnimationFrame(function () {
        syncVirtualScrollToWindow();
        if (
          typeof ScrollTrigger !== "undefined" &&
          typeof ScrollTrigger.update === "function"
        ) {
          ScrollTrigger.update();
        }
      });
    }, 80);
  });

  document.addEventListener("click", function (e) {
    var t = e.target;
    var link = null;
    if (t && typeof t.closest === "function") {
      link = t.closest('a[href^="#"]');
    }
    if (!link && t && t.parentElement && typeof t.parentElement.closest === "function") {
      link = t.parentElement.closest('a[href^="#"]');
    }
    if (!link) return;
    try {
      if (scrollRAF) {
        cancelAnimationFrame(scrollRAF);
        scrollRAF = null;
      }
      isScrolling = false;
    } catch (err) {}

    try {
      var hashHref = link.getAttribute("href") || "";
      if (hashHref.indexOf("#") !== 0) return;

      if (hashHref === "#about" || hashHref === "#services") {
        try {
          e.preventDefault();
        } catch (err) {}

        anchorNavigationInProgress = true;
        isScrolling = false;

        var id = hashHref.slice(1);
        var el = document.getElementById(id);
        if (el) {
          var y = el.getBoundingClientRect().top + window.scrollY;
          targetY = y;
          currentY = y;
          scrollToY(y);
          if (
            typeof ScrollTrigger !== "undefined" &&
            typeof ScrollTrigger.update === "function"
          ) {
            ScrollTrigger.update();
          }
          syncVirtualScrollToWindow();
        }

        try {
          if (typeof history !== "undefined" && typeof history.replaceState === "function") {
            history.replaceState(null, "", hashHref);
          }
        } catch (err) {}

        anchorNavigationInProgress = false;
        return;
      }

      anchorNavigationInProgress = true;
      setTimeout(function () {
        if (window.location.hash === hashHref) {
          syncVirtualScrollToWindow();
          if (
            typeof ScrollTrigger !== "undefined" &&
            typeof ScrollTrigger.update === "function"
          ) {
            ScrollTrigger.update();
          }
        }
      }, 90);
    } catch (err) {}
  });
}

// На мобилках (где нет wheel-virtual скролла) всё равно иногда бывает,
// что переход по #hash визуально уезжает в начало. Чиним явным scroll.
if (useMobileScrollProfile) {
  window.addEventListener("hashchange", function () {
    setTimeout(function () {
      requestAnimationFrame(function () {
        try {
          var id = (window.location.hash || "").slice(1);
          if (id) {
            var el = document.getElementById(id);
            if (el && typeof el.scrollIntoView === "function") {
              el.scrollIntoView({ behavior: "auto", block: "start" });
            }
          }
        } catch (err) {}
        anchorNavigationInProgress = false;
        syncVirtualScrollToWindow();
        if (
          typeof ScrollTrigger !== "undefined" &&
          typeof ScrollTrigger.update === "function"
        ) {
          ScrollTrigger.update();
        }
      });
    }, 80);
  });

  document.addEventListener("click", function (e) {
    var t = e.target;
    var link = null;
    if (t && typeof t.closest === "function") {
      link = t.closest('a[href^="#"]');
    }
    if (
      !link &&
      t &&
      t.parentElement &&
      typeof t.parentElement.closest === "function"
    ) {
      link = t.parentElement.closest('a[href^="#"]');
    }
    if (!link) return;
    // На случай если перед кликом был wheel-инерционный updateScroll.
    // Немедленно синхронизируем виртуальные переменные, чтобы не утащило обратно.
    try {
      // На мобилках wheel-virtual не используется, но на всякий случай.
      if (scrollRAF) {
        cancelAnimationFrame(scrollRAF);
        scrollRAF = null;
      }
      isScrolling = false;
    } catch (err) {}

    try {
      var hashHref = link.getAttribute("href") || "";
      if (hashHref.indexOf("#") !== 0) return;

      if (hashHref === "#about" || hashHref === "#services") {
        try {
          e.preventDefault();
        } catch (err) {}

        anchorNavigationInProgress = true;
        isScrolling = false;

        var id = hashHref.slice(1);
        var el = document.getElementById(id);
        if (el) {
          var y = el.getBoundingClientRect().top + window.scrollY;
          targetY = y;
          currentY = y;
          window.scrollTo(0, y);
          if (
            typeof ScrollTrigger !== "undefined" &&
            typeof ScrollTrigger.update === "function"
          ) {
            ScrollTrigger.update();
          }
          syncVirtualScrollToWindow();
        }

        try {
          if (typeof history !== "undefined" && typeof history.replaceState === "function") {
            history.replaceState(null, "", hashHref);
          }
        } catch (err) {}

        anchorNavigationInProgress = false;
        return;
      }

      anchorNavigationInProgress = true;
      setTimeout(function () {
        if (window.location.hash === hashHref) {
          syncVirtualScrollToWindow();
          if (
            typeof ScrollTrigger !== "undefined" &&
            typeof ScrollTrigger.update === "function"
          ) {
            ScrollTrigger.update();
          }
        }
      }, 90);
    } catch (err) {}
  });
}

function updateScroll() {
  isScrolling = false;
  scrollRAF = null;
}

// Три ScrollTrigger на .main__container — подстройка при рассинхроне после вёрстки.
// Формат как у GSAP: первая часть — точка на триггере, вторая — на вьюпорте (center = 50%).
// Чуть «раньше» по скроллу: сместите вторую часть вверх (например center → 42%) или первую вниз по элементу.
// Вертикальный iPad: те же start/end, что и у мобилы (рамка mob SVG, #main-second-title, fade обводки).
const MAIN_SCROLL_MOBILE_POINTS = {
  par1: { start: "28% center", end: "38% center" },
  par2: { start: "30% center", end: "34% center" },
  video: { start: "31% center", end: "37% center" },
  par3: { start: "38% center", end: "44% center" },
};

const MAIN_CONTAINER_SCROLL = isIpadPortrait
  ? MAIN_SCROLL_MOBILE_POINTS
  : {
      par1: isMobileViewport
        ? MAIN_SCROLL_MOBILE_POINTS.par1
        : { start: "27% center", end: "37% center" },
      par2: isMobileViewport
        ? MAIN_SCROLL_MOBILE_POINTS.par2
        : { start: "30% center", end: "33% center" },
      video: isMobileViewport
        ? MAIN_SCROLL_MOBILE_POINTS.video
        : { start: "30% center", end: "36% center" },
      par3: isMobileViewport
        ? MAIN_SCROLL_MOBILE_POINTS.par3
        : { start: "37% center", end: "43% center" },
    };

let mainpar1 = gsap.timeline({
    scrollTrigger:{
        trigger: '.main__container',
        start: MAIN_CONTAINER_SCROLL.par1.start,
        end: MAIN_CONTAINER_SCROLL.par1.end,
        scrub: parallaxLightMotion ? 0.35 : 1.5,
        markers:false,
        invalidateOnRefresh: true,
        enabled: !isIpadPortrait
   
    }
})
// Только scale — не трогать x/y/xPercent, иначе сбивается центрирование в CSS.
mainpar1.fromTo(
  ".main__second-anim",
  { scale: 0, transformOrigin: "50% 50%" },
  { scale: 1, transformOrigin: "50% 50%", ease: "none" }
);

let mainpar3 = gsap.timeline({
    scrollTrigger:{
        trigger: '.main__container',
        start: MAIN_CONTAINER_SCROLL.par3.start,
        end: MAIN_CONTAINER_SCROLL.par3.end,
        scrub: scrubScrollLinked,
        invalidateOnRefresh: true,
        enabled: !isIpadPortrait,
    }
})
mainpar3.to('.main-second-anim__frame', {
    opacity: 0,
    ease: "none",
})
// Safari iPad иногда не применяет opacity к <g> стабильно.
// Дублируем fade напрямую на stroke/corners (desktop + mob).
mainpar3.to(
  [
    "#main-second-rect-stroke",
    "#main-second-corner-1",
    "#main-second-corner-2",
    "#main-second-corner-3",
    "#main-second-corner-4",
    "#main-second-rect-stroke-mob",
    "#main-second-corner-1-mob",
    "#main-second-corner-2-mob",
    "#main-second-corner-3-mob",
    "#main-second-corner-4-mob",
  ],
  {
    opacity: 0,
    ease: "none",
  },
  0
)

if (isIpadPortrait) {
  try {
    gsap.set("#main-second-title", { opacity: 0 });
    gsap.set(".main__alt-video", { opacity: 0 });
    gsap.set(".main__second-anim", { scale: 0 });
  } catch (e) {}
}



if (window.matchMedia("(prefers-reduced-motion: reduce)").matches && !isIpadPortrait) {
    gsap.set("#main-second-title", { opacity: 1, filter: "none" });
    if (document.body && document.body.classList.contains("crazy-mode")) {
      gsap.set(".main__alt-video", { opacity: 1, filter: "url(#cult-ascii-green-transparent) blur(0px)" });
    }
    armMainSecondOnFirstScroll([
      mainpar1.scrollTrigger,
      mainpar3.scrollTrigger,
    ]);
} else {
    let mainpar2 = gsap.timeline({
        scrollTrigger:{
            trigger: '.main__container',
            start: MAIN_CONTAINER_SCROLL.par2.start,
            end: MAIN_CONTAINER_SCROLL.par2.end,
            scrub: 1.5,
            invalidateOnRefresh: true,
            enabled: !isIpadPortrait,
        }
    })

    mainpar2.to('#main-second-title', {
        opacity: 1,
        filter: isMobileViewport || isIpadPortrait ? "blur(1px)" : "blur(2px)",
    })

    let mainVideoPar = gsap.timeline({
      scrollTrigger: {
        trigger: '.main__container',
        start: MAIN_CONTAINER_SCROLL.video.start,
        end: MAIN_CONTAINER_SCROLL.video.end,
        scrub: 1.5,
        invalidateOnRefresh: true,
        enabled: !isIpadPortrait,
      },
    })

    mainVideoPar.to('.main__alt-video', {
      opacity: 1,
      filter: 'url(#cult-ascii-green-transparent) blur(4px)',
      ease: 'none',
    })

    armMainSecondOnFirstScroll([
      mainpar1.scrollTrigger,
      mainpar2.scrollTrigger,
      mainVideoPar.scrollTrigger,
      mainpar3.scrollTrigger,
    ]);
}


let workpar1 = gsap.timeline({
    scrollTrigger:{
        trigger: '.work__container',
        start: '0% center',
        end: '40% center',
        scrub: scrubScrollLinked,
        markers:false
    }
})

workpar1.to('.work__right-wrapper', {
    y:-30+"vw"
})

// let workpar2 = gsap.timeline({
//     scrollTrigger:{
//         trigger: '.work__container',
//         start: '10% center',
//         end: '20% center',
 
//     }
// })

// workpar2.to('.work-title', {
//     opacity: 1,
//     filter: "blur(0px)"
// })

// let awardpar1 = gsap.timeline({
//     scrollTrigger:{
//         trigger: '.award__wrapper',
//         start: '10% center',
//         end: '20% center',
 
//     }
// })

// awardpar1.to('.award__title', {
//     opacity: 1,
//     filter: "blur(0px)"
// })

// Секция services: сдвиг заголовков по скроллу (таймлайн) + скобки отдельно:
// при движении скролла — разъезд, после паузы bracketScrollIdleMs — смыкание (пока блок в зоне).
// titleBlurCenterPx / titleBlurOuterPx — фокус по прогрессу скролла (строка «в скобках» vs остальные).
const SERVICES_TITLE_CONFIG = {
    desktop: {
        trigger: '.services__wrapper',
        titleSelector: '.services__title-container',
        scrollStart: '30% center',
        scrollEnd: '108% center',
        titleY: '-21vw',
        bracketClosedPullVw: '0vw',
        spreadVw: '1.6vw',
        bracketSpreadDuration: 0.35,
        bracketMergeDuration: 0.45,
        bracketScrollIdleMs: 140,
        titleBlurCenterPx: 2,
        titleBlurOuterPx: 10,
        markers: false,
    },
    mobile: {
        trigger: '.services__container',
        titleSelector: '.services__title-container-mob',
        scrollStart: '20% center',
        scrollEnd: '57% center',
        titleY: '-51.5vw',
        bracketClosedPullVw: '2vw',
        spreadVw: '4.2vw',
        bracketSpreadDuration: 0.28,
        bracketMergeDuration: 0.4,
        bracketScrollIdleMs: 140,
        titleBlurCenterPx: 2,
        titleBlurOuterPx: 10,
        markers: false,
    },
};

const servicesTitleBrackets = '.services__title-frame span:nth-child(1), .services__title-frame span:nth-child(2)';
const servicesTitleBracketLeft = '.services__title-frame span:nth-child(1)';
const servicesTitleBracketRight = '.services__title-frame span:nth-child(2)';

function initServicesBracketsOnScroll(config) {
    const {
        spreadVw,
        bracketClosedPullVw = '0vw',
        bracketSpreadDuration = 0.35,
        bracketMergeDuration = 0.45,
        bracketScrollIdleMs = 140,
    } = config;

    if (parallaxLightMotion) {
        gsap.set(servicesTitleBrackets, { x: 0 });
        return function servicesBracketsCleanupNoop() {};
    }

    let mergeTimer = null;
    let zoneActive = false;
    let scrollTicking = false;

    function spreadNow() {
        gsap.killTweensOf([servicesTitleBracketLeft, servicesTitleBracketRight]);
        gsap.to(servicesTitleBracketLeft, {
            x: `-${spreadVw}`,
            duration: bracketSpreadDuration,
            ease: 'power2.out',
            overwrite: 'auto',
        });
        gsap.to(servicesTitleBracketRight, {
            x: spreadVw,
            duration: bracketSpreadDuration,
            ease: 'power2.out',
            overwrite: 'auto',
        });
    }

    function mergeNow() {
        gsap.killTweensOf([servicesTitleBracketLeft, servicesTitleBracketRight]);
        gsap.to(servicesTitleBracketLeft, {
            x: bracketClosedPullVw,
            duration: bracketMergeDuration,
            ease: 'power2.out',
            overwrite: 'auto',
        });
        gsap.to(servicesTitleBracketRight, {
            x: `-${bracketClosedPullVw}`,
            duration: bracketMergeDuration,
            ease: 'power2.out',
            overwrite: 'auto',
        });
    }

    function onScroll() {
        if (!zoneActive || scrollTicking) return;
        scrollTicking = true;
        requestAnimationFrame(function () {
            scrollTicking = false;
            if (!zoneActive) return;
            spreadNow();
            if (mergeTimer) clearTimeout(mergeTimer);
            mergeTimer = setTimeout(function () {
                mergeTimer = null;
                mergeNow();
            }, bracketScrollIdleMs);
        });
    }

    gsap.set(servicesTitleBracketLeft, { x: bracketClosedPullVw });
    gsap.set(servicesTitleBracketRight, { x: `-${bracketClosedPullVw}` });

    const zoneSt = ScrollTrigger.create({
        trigger: '.services__container',
        start: 'top bottom',
        end: 'bottom top',
        onEnter: function () {
            zoneActive = true;
        },
        onLeave: function () {
            zoneActive = false;
            if (mergeTimer) clearTimeout(mergeTimer);
            mergeTimer = null;
            mergeNow();
        },
        onEnterBack: function () {
            zoneActive = true;
        },
        onLeaveBack: function () {
            zoneActive = false;
            if (mergeTimer) clearTimeout(mergeTimer);
            mergeTimer = null;
            mergeNow();
        },
    });

    window.addEventListener('scroll', onScroll, { passive: true });

    return function servicesBracketsCleanup() {
        window.removeEventListener('scroll', onScroll);
        if (mergeTimer) clearTimeout(mergeTimer);
        zoneSt.kill();
    };
}

function buildServicesTitleTimeline(options) {
    const {
        titleSelector,
        trigger,
        scrollStart,
        scrollEnd,
        titleY,
        titleCount,
        titleBlurCenterPx = 2,
        titleBlurOuterPx = 10,
        markers = false,
    } = options;

    const totalDur = titleCount;

    const h2Els = gsap.utils.toArray(
        document.querySelectorAll(`${titleSelector} h2`)
    );
    const nFocus = Math.min(titleCount, h2Els.length);

    const scrollTriggerOpts = {
        trigger,
        start: scrollStart,
        end: scrollEnd,
        scrub: scrubScrollLinked,
        markers,
        invalidateOnRefresh: true,
    };

    let syncTitleBlur = null;
    let lastBlurIdx = -1;

    const enableDynamicTitleBlur =
        !servicesTitleBlurReducedMotion &&
        nFocus > 0;

    if (enableDynamicTitleBlur) {
        syncTitleBlur = function (st) {
            if (!st || typeof st.progress !== "number") return;
            const p = st.progress;
            let idx = Math.min(
                nFocus - 1,
                Math.max(0, Math.floor(p * nFocus + 1e-6))
            );
            if (idx === lastBlurIdx) return;
            lastBlurIdx = idx;
            h2Els.forEach((el, j) => {
                if (j >= nFocus) return;
                el.style.filter =
                    j === idx
                        ? `blur(${titleBlurCenterPx}px)`
                        : `blur(${titleBlurOuterPx}px)`;
            });
        };

        let tlRef = null;
        scrollTriggerOpts.onUpdate = function () {
            if (tlRef && tlRef.scrollTrigger) {
                syncTitleBlur(tlRef.scrollTrigger);
            }
        };
        scrollTriggerOpts.onRefresh = function () {
            lastBlurIdx = -1;
            if (tlRef && tlRef.scrollTrigger) {
                syncTitleBlur(tlRef.scrollTrigger);
            }
        };

        const tl = gsap.timeline({
            scrollTrigger: scrollTriggerOpts,
        });
        tlRef = tl;

        if (tl.scrollTrigger) {
            queueMicrotask(function () {
                syncTitleBlur(tl.scrollTrigger);
            });
        }

        tl.to(
            titleSelector,
            {
                y: titleY,
                ease: "none",
                duration: totalDur,
            },
            0
        );

        return tl;
    }

    const tl = gsap.timeline({
        scrollTrigger: scrollTriggerOpts,
    });

    tl.to(
        titleSelector,
        {
            y: titleY,
            ease: "none",
            duration: totalDur,
        },
        0
    );

    return tl;
}

const servicesTitleMM = gsap.matchMedia();

servicesTitleMM.add('(min-width: 1025px)', () => {
    const titleCount =
        document.querySelectorAll('.services__title-container h2').length || 5;
    const cfg = SERVICES_TITLE_CONFIG.desktop;
    const tl = buildServicesTitleTimeline({
        titleSelector: cfg.titleSelector,
        trigger: cfg.trigger,
        scrollStart: cfg.scrollStart,
        scrollEnd: cfg.scrollEnd,
        titleY: cfg.titleY,
        titleCount,
        titleBlurCenterPx: cfg.titleBlurCenterPx,
        titleBlurOuterPx: cfg.titleBlurOuterPx,
        markers: cfg.markers,
    });
    const stopBrackets = initServicesBracketsOnScroll(cfg);
    return () => {
        stopBrackets();
        gsap.set(`${cfg.titleSelector} h2`, { clearProps: 'filter' });
        tl.kill();
    };
});

servicesTitleMM.add('(max-width: 1024px)', () => {
    const titleCount =
        document.querySelectorAll('.services__title-container-mob h2').length || 5;
    const cfg = SERVICES_TITLE_CONFIG.mobile;
    const tl = buildServicesTitleTimeline({
        titleSelector: cfg.titleSelector,
        trigger: cfg.trigger,
        scrollStart: cfg.scrollStart,
        scrollEnd: cfg.scrollEnd,
        titleY: cfg.titleY,
        titleCount,
        titleBlurCenterPx: cfg.titleBlurCenterPx,
        titleBlurOuterPx: cfg.titleBlurOuterPx,
        markers: cfg.markers,
    });
    const stopBrackets = initServicesBracketsOnScroll(cfg);
    return () => {
        stopBrackets();
        gsap.set(`${cfg.titleSelector} h2`, { clearProps: 'filter' });
        tl.kill();
    };
});

let memberspar1 = gsap.timeline({
    scrollTrigger:{
        trigger: '.members__wrapper',
        start: '10% center',
        end: '10% center',
        scrub:false,
        markers:false
    }
})

// Устанавливаем начальное состояние для квадратов (все в центре)
// Центр viewBox 108x108 = (54, 54), но квадраты 8x8, поэтому x: 50, y: 50 (центр квадрата в центре viewBox)
gsap.set(['#members-corner-1', '#members-corner-2', '#members-corner-3', '#members-corner-4'], {
    attr: { x: 50, y: 50 }
})

// Устанавливаем начальное состояние для большого прямоугольника (ширина и высота 0, в центре)
gsap.set(['#members-rect-bg', '#members-rect-stroke'], {
    attr: { width: 0, height: 0, x: 54, y: 54 } // Начинаем с центра (54 = 108/2)
})

gsap.set(['#members-mob1-corner-1', '#members-mob1-corner-2', '#members-mob1-corner-3', '#members-mob1-corner-4'], {
    attr: { x: 30, y: 30 }
})
gsap.set(['#members-mob1-fill', '#members-mob1-stroke'], {
    attr: { width: 0, height: 0, x: 34, y: 34 }
})

// Устанавливаем начальное состояние для квадратов второго блока (все в центре)
// Центр viewBox 228x118 = (114, 59), квадраты 8x8, поэтому x: 114, y: 59
gsap.set(['#members-corner-2-1', '#members-corner-2-2', '#members-corner-2-3', '#members-corner-2-4'], {
    attr: { x: 114, y: 59 }
})

// Устанавливаем начальное состояние для прямоугольника второго блока (ширина и высота 0, в центре)
gsap.set('#members-rect-stroke-2', {
    attr: { width: 0, height: 0, x: 114, y: 59 } // Начинаем с центра (114 = 228/2, 59 = 118/2)
})

gsap.set(['#members-mob2-corner-1', '#members-mob2-corner-2', '#members-mob2-corner-3', '#members-mob2-corner-4'], {
    attr: { x: 60, y: 30 }
})
gsap.set(['#members-mob2-fill', '#members-mob2-stroke'], {
    attr: { width: 0, height: 0, x: 64, y: 34 }
})

// Устанавливаем начальное состояние для третьего блока (вертикальный прямоугольник 118x228)
// Центр viewBox 118x228 = (59, 114), квадраты 8x8, поэтому x: 55, y: 110
gsap.set(['#members-corner-3-1', '#members-corner-3-2', '#members-corner-3-3', '#members-corner-3-4'], {
    attr: { x: 55, y: 110 }
})

// Прямоугольник третьего блока - ширина и высота 0, в центре
gsap.set(['#members-rect-stroke-3-bg', '#members-rect-stroke-3'], {
    attr: { width: 0, height: 0, x: 59, y: 114 } // Начинаем с центра (59 = 118/2, 114 = 228/2)
})

gsap.set(['#members-mob4-corner-1', '#members-mob4-corner-2', '#members-mob4-corner-3', '#members-mob4-corner-4'], {
    attr: { x: 30, y: 60 }
})
gsap.set(['#members-mob4-fill', '#members-mob4-stroke'], {
    attr: { width: 0, height: 0, x: 34, y: 64 }
})

gsap.set('#members-corner-6-1', { attr: { x: 0, y: 0 } })
gsap.set('#members-corner-6-2', { attr: { x: 446, y: 0 } })
gsap.set('#members-corner-6-3', { attr: { x: 0, y: 600 } })
gsap.set('#members-corner-6-4', { attr: { x: 446, y: 600 } })
gsap.set('#members-rect-stroke-6', { attr: { width: 446, height: 600, x: 4, y: 4 } })

gsap.set('#members-mob3-corner-1', { attr: { x: 0, y: 0 } })
gsap.set('#members-mob3-corner-2', { attr: { x: 240, y: 0 } })
gsap.set('#members-mob3-corner-3', { attr: { x: 0, y: 350 } })
gsap.set('#members-mob3-corner-4', { attr: { x: 240, y: 350 } })
gsap.set('#members-mob3-stroke', { attr: { width: 240, height: 350, x: 4, y: 4 } })

// Анимация квадратов - раздвигание из центра в углы
memberspar1.to('#members-corner-1', {
    attr: { x: 0, y: 0 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-corner-2', {
    attr: { x: 100, y: 0 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-corner-3', {
    attr: { x: 0, y: 100 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-corner-4', {
    attr: { x: 100, y: 100 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-mob1-corner-1', {
    attr: { x: 0, y: 0 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-mob1-corner-2', {
    attr: { x: 60, y: 0 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-mob1-corner-3', {
    attr: { x: 0, y: 60 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-mob1-corner-4', {
    attr: { x: 60, y: 60 },
    duration: 0.6,
    ease: "power2.out",
}, 0)

// Анимация большого прямоугольника - раздвигание в ширину и высоту из центра
memberspar1.to(['#members-rect-bg', '#members-rect-stroke'], {
    attr: { width: 100, height: 100, x: 4, y: 4 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to(['#members-mob1-fill', '#members-mob1-stroke'], {
    attr: { width: 60, height: 60, x: 4, y: 4 },
    duration: 0.6,
    ease: "power2.out",
}, 0)

// Удаление класса anim у первого контейнера
memberspar1.call(function() {
    document.getElementById('members-img-cont1')?.classList.remove('anim');
}, null, 0)

// Анимация квадратов второго блока - раздвигание из центра в углы
memberspar1.to('#members-corner-2-1', {
    attr: { x: 0, y: 0 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-corner-2-2', {
    attr: { x: 220, y: 0 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-corner-2-3', {
    attr: { x: 0, y: 110 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-corner-2-4', {
    attr: { x: 220, y: 110 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-mob2-corner-1', {
    attr: { x: 0, y: 0 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-mob2-corner-2', {
    attr: { x: 120, y: 0 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-mob2-corner-3', {
    attr: { x: 0, y: 60 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-mob2-corner-4', {
    attr: { x: 120, y: 60 },
    duration: 0.6,
    ease: "power2.out",
}, 0)

// Анимация прямоугольника второго блока - раздвигание в ширину и высоту из центра
memberspar1.to('#members-rect-stroke-2', {
    attr: { width: 220, height: 110, x: 4, y: 4 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to(['#members-mob2-fill', '#members-mob2-stroke'], {
    attr: { width: 120, height: 60, x: 4, y: 4 },
    duration: 0.6,
    ease: "power2.out",
}, 0)

// Анимация квадратов третьего блока - раздвигание из центра в углы
memberspar1.to('#members-corner-3-1', {
    attr: { x: 0, y: 0 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-corner-3-2', {
    attr: { x: 110, y: 0 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-corner-3-3', {
    attr: { x: 0, y: 220 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-corner-3-4', {
    attr: { x: 110, y: 220 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-mob4-corner-1', {
    attr: { x: 0, y: 0 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-mob4-corner-2', {
    attr: { x: 60, y: 0 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-mob4-corner-3', {
    attr: { x: 0, y: 120 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-mob4-corner-4', {
    attr: { x: 60, y: 120 },
    duration: 0.6,
    ease: "power2.out",
}, 0)

// Анимация прямоугольника третьего блока - раздвигание в ширину и высоту из центра
memberspar1.to(['#members-rect-stroke-3-bg', '#members-rect-stroke-3'], {
    attr: { width: 110, height: 220, x: 4, y: 4 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to(['#members-mob4-fill', '#members-mob4-stroke'], {
    attr: { width: 60, height: 120, x: 4, y: 4 },
    duration: 0.6,
    ease: "power2.out",
}, 0)

// Удаление класса anim у второго контейнера
memberspar1.call(function() {
    document.getElementById('members-img-cont2')?.classList.remove('anim');
}, null, 0)

// Удаление класса anim у четвертого контейнера
memberspar1.call(function() {
    document.getElementById('members-img-cont4')?.classList.remove('anim');
}, null, 0)

// Устанавливаем начальное состояние для квадратов пятого блока (все в центре)
// Центр viewBox 208x208 = (104, 104), квадраты 8x8, поэтому x: 104, y: 104
gsap.set(['#members-corner-5-1', '#members-corner-5-2', '#members-corner-5-3', '#members-corner-5-4'], {
    attr: { x: 104, y: 104 }
})

// Устанавливаем начальное состояние для прямоугольника пятого блока (ширина и высота 0, в центре)
gsap.set(['#members-rect-bg-5', '#members-rect-stroke-5'], {
    attr: { width: 0, height: 0, x: 104, y: 104 } // Начинаем с центра (104 = 208/2)
})

gsap.set(['#members-mob5-corner-1', '#members-mob5-corner-2', '#members-mob5-corner-3', '#members-mob5-corner-4'], {
    attr: { x: 50, y: 50 }
})
gsap.set(['#members-mob5-fill', '#members-mob5-stroke'], {
    attr: { width: 0, height: 0, x: 54, y: 54 }
})

// Анимация квадратов пятого блока - раздвигание из центра в углы
memberspar1.to('#members-corner-5-1', {
    attr: { x: 0, y: 0 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-corner-5-2', {
    attr: { x: 200, y: 0 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-corner-5-3', {
    attr: { x: 0, y: 200 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-corner-5-4', {
    attr: { x: 200, y: 200 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-mob5-corner-1', {
    attr: { x: 0, y: 0 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-mob5-corner-2', {
    attr: { x: 100, y: 0 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-mob5-corner-3', {
    attr: { x: 0, y: 100 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to('#members-mob5-corner-4', {
    attr: { x: 100, y: 100 },
    duration: 0.6,
    ease: "power2.out",
}, 0)

// Анимация прямоугольника пятого блока - раздвигание в ширину и высоту из центра
memberspar1.to(['#members-rect-bg-5', '#members-rect-stroke-5'], {
    attr: { width: 200, height: 200, x: 4, y: 4 },
    duration: 0.6,
    ease: "power2.out",
}, 0)
.to(['#members-mob5-fill', '#members-mob5-stroke'], {
    attr: { width: 100, height: 100, x: 4, y: 4 },
    duration: 0.6,
    ease: "power2.out",
}, 0)

// Удаление класса anim у пятого контейнера
memberspar1.call(function() {
    document.getElementById('members-img-cont5')?.classList.remove('anim');
}, null, 0)



let mottopar1 = gsap.timeline({
    scrollTrigger:{
        trigger: '#motto-wrapper1',
        start: '10% center',
        end: '20% center',
 
    }
})

// mottopar1.to('.motto__title-fr', {
//     duration: 0.01,
//     onStart: () => {
//         const els = document.querySelectorAll('.motto__title-fr');
//         els.forEach(el => {
//             el.classList.add('main__title-anim-trigger');
//         });
//     }
// })


let mottopar2 = gsap.timeline({
    scrollTrigger:{
        trigger: '#motto-wrapper2',
        start: '10% center',
        end: '20% center',
 
    }
})

// mottopar2.to('.motto__title-sc', {
//     duration: 0.01,
//     onStart: () => {
//         const els = document.querySelectorAll('.motto__title-sc');
//         els.forEach(el => {
//             el.classList.add('main__title-anim-trigger');
//         });
//     }
// })

// Возврат «Назад»: bfcache (persisted) или полная перезагрузка (navigation.type === back_forward).
// Иначе виртуальный скролл / normalizeScroll и scrub-таймлайны расходятся с layout —
// часто чёрный экран (.main__second-anim scale 1 + opacity у видео/титула 0) и только хедер сверху.
//
// bfcache/pageshow в Safari могут восстанавливать страницу с рассинхроном GSAP:
// `navigation.type` и `pageshow.persisted` бывают ненадёжны, поэтому мы делаем принудительный ресинк
// ScrollTrigger + скролла и сбрасываем чёрный слой при возврате.
function getNavigationType() {
  try {
    var entry = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    return entry && entry.type;
  } catch (err) {
    return null;
  }
}

function isWebKitSafariNoChrome() {
  var ua = navigator.userAgent || "";
  if (/CriOS|FxiOS|EdgiOS|OPiOS|OPT\//.test(ua)) return false;
  if (/iPhone|iPad|iPod/.test(ua)) return true;
  return /Safari\//.test(ua) && !/Chrome\//.test(ua) && !/Chromium\//.test(ua);
}

// unload handler intentionally removed:
// disabling bfcache via `unload` can break/disable browser Back on iOS Safari.

function recoverScrollTriggersOnly(forceTop) {
  if (forceTop) {
    try {
      window.scrollTo(0, 0);
    } catch (err) {}
    try {
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    } catch (err) {}
  }

  syncVirtualScrollToWindow();
  isScrolling = false;
  document.documentElement.classList.remove("loader-scroll-lock");
  document.body.classList.remove("loader-scroll-lock");

  // На "назад" loader-container часто остаётся поверх контента (чёрный экран).
  // Убираем оверлей сразу, иначе видно только sticky header.
  try {
    if (typeof gsap !== "undefined") {
      gsap.set(".loader-container", { opacity: 0, pointerEvents: "none" });
    }
  } catch (err) {}

  // Если вернулись на index.html после перехода на work, оверлей `.work__transition`
  // может остаться "active" (и с inline transform), перекрывая страницу чёрным слоем.
  try {
    var workOverlay = document.querySelector(".work__transition");
    if (workOverlay) {
      workOverlay.classList.remove("work__transition--active");
      workOverlay.style.pointerEvents = "none";
      workOverlay.style.transition = "transform 1s ease";
      workOverlay.style.transform = "translate(-50%, -50%) scale(0)";
    }
  } catch (err) {}

  if (typeof ScrollTrigger !== "undefined") {
    if (typeof ScrollTrigger.clearScrollMemory === "function") {
      ScrollTrigger.clearScrollMemory("manual");
    }
    ScrollTrigger.refresh();
    ScrollTrigger.update();
  }

  // Если GSAP/ScrollTrigger при возврате "подвисли" — оставшийся чёрный слой
  // `.main__second-anim` виден под хедером (z-index 9), поэтому сбрасываем его.
  try {
    if (typeof gsap !== "undefined") {
      gsap.set(".main__second-anim", { scale: 0 });
    }
  } catch (err) {}
}

function recoverFromHistoryNavigation() {
  try {
    gsap.set(".loader-container", {
      opacity: 0,
      pointerEvents: "none",
    });
  } catch (err) {
    /* gsap / разметка */
  }
  recoverScrollTriggersOnly(true);
}

function runHistoryRecover(full) {
  function tick() {
    if (full) {
      recoverFromHistoryNavigation();
    } else {
      recoverScrollTriggersOnly(true);
    }
  }
  tick();
  requestAnimationFrame(function () {
    tick();
    requestAnimationFrame(tick);
  });
}

/** WebKit откладывает layout после show — несколько проходов refresh. */
function scheduleDelayedScrollRecover() {
  [0, 32, 120, 280].forEach(function (ms) {
    setTimeout(function () {
      recoverScrollTriggersOnly(true);
    }, ms);
  });
}

window.addEventListener("pageshow", function (e) {
  var nav = getNavigationType();
  if (e && e.persisted) {
    runHistoryRecover(true);
    scheduleDelayedScrollRecover();
    return;
  }
  if (nav === "back_forward") {
    window.scrollTo(0, 0);
    runHistoryRecover(false);
    scheduleDelayedScrollRecover();
  }
});

// Fallback для случаев, когда Safari/WebKit не стабильно триггерит pageshow.
window.addEventListener("popstate", function () {
  try {
    runHistoryRecover(false);
    scheduleDelayedScrollRecover();
  } catch (err) {}
});

window.addEventListener("load", function () {
  if (getNavigationType() !== "back_forward") return;
  window.scrollTo(0, 0);
  recoverScrollTriggersOnly(true);
  requestAnimationFrame(function () {
    recoverScrollTriggersOnly(true);
    scheduleDelayedScrollRecover();
  });
});

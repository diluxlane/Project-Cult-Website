document.addEventListener("DOMContentLoaded", function () {
  var LOADER_STAGE_ONE_SCALE = 0.35;
  var LOADER_STAGE_ONE_DURATION = 0.28;
  var LOADER_STAGE_PAUSE = 0.14;
  var LOADER_STAGE_TWO_DURATION = 0.32;

  function loaderFinished() {
    document.dispatchEvent(new CustomEvent('cult:loader-finished'));
  }

  function lockMobileScroll() {
    document.documentElement.classList.add("loader-scroll-lock");
    document.body.classList.add("loader-scroll-lock");
  }

  function unlockMobileScroll() {
    document.documentElement.classList.remove("loader-scroll-lock");
    document.body.classList.remove("loader-scroll-lock");
  }

  function openLoader(delay) {
    delay = delay || 0;
    var mm = gsap.matchMedia();

    mm.add("(min-width: 461px)", function () {
      var tl = gsap.timeline({ delay: delay });

      tl.set(".loader-svg:not(.mob)", { scale: 0 });

      tl.to(".loader-svg:not(.mob)", {
        scale: LOADER_STAGE_ONE_SCALE,
        duration: LOADER_STAGE_ONE_DURATION,
        ease: "power2.out",
      });

      tl.to({}, { duration: LOADER_STAGE_PAUSE });

      tl.to(".loader-svg:not(.mob)", {
        scale: 1,
        duration: LOADER_STAGE_TWO_DURATION,
        ease: "power3.out",
      });

      tl.to(".loader-container", {
        opacity: 0,
        duration: 0.4,
        ease: "power2.out",
        onComplete: loaderFinished,
      });

      return function () {
        tl.kill();
      };
    });

    mm.add("(max-width: 460px)", function () {
      lockMobileScroll();
      var tl = gsap.timeline({ delay: delay });

      tl.set(".loader-svg.mob", { scale: 0 });

      tl.to(".loader-svg.mob", {
        scale: LOADER_STAGE_ONE_SCALE,
        duration: LOADER_STAGE_ONE_DURATION,
        ease: "power2.out",
      });

      tl.to({}, { duration: LOADER_STAGE_PAUSE });

      tl.to(".loader-svg.mob", {
        scale: 1,
        duration: LOADER_STAGE_TWO_DURATION,
        ease: "power3.out",
      });

      tl.to(".loader-container", {
        opacity: 0,
        duration: 0.4,
        onComplete: function () { unlockMobileScroll(); loaderFinished(); },
      });

      return function () {
        tl.kill();
        unlockMobileScroll();
      };
    });
  }

  var percentEl = document.getElementById("loaderPercent");
  openLoader(6);

  var progress = 0;
  setTimeout(function () {
    var interval = setInterval(function () {
      progress++;
      if (percentEl) {
        percentEl.textContent = progress + "%";
      }
      if (progress >= 100) {
        clearInterval(interval);
      }
    }, 40);
  }, 4000);
});

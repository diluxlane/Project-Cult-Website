(function () {
  const STORAGE_KEY = "cult-crazy-mode";

  function gatherVideos() {
    return document.querySelectorAll(
      ".lead__video, .footer-vid, .leadpop__video, .policy__ye-video, .error__bg"
    );
  }

  function setVideosCrazy(on) {
    gatherVideos().forEach(function (video) {
      var src = video.getAttribute("data-src") || video.getAttribute("src") || "";
      var poster = video.getAttribute("poster") || "";
      if (on) {
        if (src.indexOf("-Black") !== -1) {
          if (window.CultMedia) CultMedia.setSource(video, src.replace("-Black", "-Green"));
          else video.src = src.replace("-Black", "-Green");
          // Motto: переключаем постер для preload="none"
          if (poster.indexOf("motto-poster.webp") !== -1) {
            video.setAttribute("poster", "/Project-Cult-Website/img/motto/motto-poster-green.webp?v=cult192-exp02-earth225");
          }
          // fallback, если poster задан без точного имени
          else if (video.classList.contains("motto__video")) {
            video.setAttribute("poster", "/Project-Cult-Website/img/motto/motto-poster-green.webp?v=cult192-exp02-earth225");
          }
          // Lead: в crazy используем альтернативный постер
          if (poster.indexOf("lead-poster.webp") !== -1) {
            video.setAttribute("poster", "/Project-Cult-Website/img/lead/lead-poster-alt.webp?v=cult192-exp02-earth225");
          } else if (video.classList.contains("lead__video")) {
            video.setAttribute("poster", "/Project-Cult-Website/img/lead/lead-poster-alt.webp?v=cult192-exp02-earth225");
          }
          if (!window.CultMedia) video.load();
        }
      } else if (src.indexOf("-Green") !== -1) {
        if (window.CultMedia) CultMedia.setSource(video, src.replace("-Green", "-Black"));
        else video.src = src.replace("-Green", "-Black");
        if (poster.indexOf("motto-poster-green.webp") !== -1) {
          video.setAttribute("poster", "/Project-Cult-Website/img/motto/motto-poster.webp?v=cult192-exp02-earth225");
        }
        else if (video.classList.contains("motto__video")) {
          video.setAttribute("poster", "/Project-Cult-Website/img/motto/motto-poster.webp?v=cult192-exp02-earth225");
        }
        if (poster.indexOf("lead-poster-alt.webp") !== -1) {
          video.setAttribute("poster", "/Project-Cult-Website/img/lead/lead-poster.webp?v=cult192-exp02-earth225");
        } else if (video.classList.contains("lead__video")) {
          video.setAttribute("poster", "/Project-Cult-Website/img/lead/lead-poster.webp?v=cult192-exp02-earth225");
        }
        if (!window.CultMedia) video.load();
      }
    });
  }

  function syncMainAltVideo(crazyOn) {
    if (window.CultMedia) { CultMedia.refresh(); return; }
    var v = document.querySelector(".main__alt-video");
    if (!v || v.nodeName !== "VIDEO") return;
    if (crazyOn) {
      v.setAttribute("playsinline", "");
      v.setAttribute("webkit-playsinline", "");
      v.setAttribute("muted", "");
      v.muted = true;
      v.defaultMuted = true;
      if (!v.hasAttribute("loop")) v.setAttribute("loop", "");
      v.preload = "auto";
      v.setAttribute("preload", "auto");
      try {
        if (typeof v.load === "function") v.load();
      } catch (e) {}
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    } else {
      try {
        v.pause();
      } catch (e) {}
      try {
        v.currentTime = 0;
      } catch (e) {}
      v.preload = "none";
      v.setAttribute("preload", "none");
    }
  }

  function syncServicesAltVideo(crazyOn) {
    if (window.CultMedia) { CultMedia.refresh(); return; }
    var v = document.querySelector(".services__video-alt");
    if (!v || v.nodeName !== "VIDEO") return;
    if (crazyOn) {
      function kick() {
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      }
      function scheduleKick() {
        kick();
        requestAnimationFrame(kick);
        setTimeout(kick, 150);
      }
      if (v.readyState >= 2) scheduleKick();
      else v.addEventListener("loadeddata", scheduleKick, { once: true });
    } else {
      v.pause();
    }
  }

  function bindServicesAltVideoResume() {
    if (window.CultMedia) return;
    var v = document.querySelector(".services__video-alt");
    if (!v || v.nodeName !== "VIDEO" || v.dataset.cultResumeBound === "1") return;
    v.dataset.cultResumeBound = "1";
    function tryPlay() {
      if (!document.body.classList.contains("crazy-mode") || document.hidden) return;
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    }
    document.addEventListener("visibilitychange", tryPlay);
    window.addEventListener("pageshow", tryPlay);
  }

  function applyCrazyMode(on) {
    var body = document.body;
    if (!body) return;
    var modeLink = document.getElementById("header-nav-link-mode");
    if (on) {
      body.classList.add("crazy-mode");
      if (modeLink) modeLink.textContent = "[crazy]";
      setVideosCrazy(true);
      syncMainAltVideo(true);
      syncServicesAltVideo(true);
    } else {
      body.classList.remove("crazy-mode");
      if (modeLink) modeLink.textContent = "[saint]";
      setVideosCrazy(false);
      syncMainAltVideo(false);
      syncServicesAltVideo(false);
    }
  }

  function initFromStorage() {
    try {
      applyCrazyMode(localStorage.getItem(STORAGE_KEY) === "1");
    } catch (e) {
      applyCrazyMode(false);
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initFromStorage();
    bindServicesAltVideoResume();

    var modeLink = document.getElementById("header-nav-link-mode");
    if (modeLink) {
      modeLink.addEventListener("click", function (e) {
        e.preventDefault();
        var next = !document.body.classList.contains("crazy-mode");
        applyCrazyMode(next);
        try {
          localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
        } catch (err) {
          /* private mode */
        }
      });
    }
  });
})();

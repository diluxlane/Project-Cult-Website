/* Test-host diagnostics, enabled only with ?loadcheck=1. No telemetry is sent. */
(function () {
  'use strict';
  if (new URLSearchParams(location.search).get('loadcheck') !== '1') return;
  var report = { userAgent: navigator.userAgent, nativePalette: !!window.CultNativePalette?.enabled, url: location.pathname, samples: [], mediaEvents: [], marks: {}, errors: [] };
  var output;
  function ms() { return Math.round(performance.now()); }
  function paint() { if (output) output.textContent = JSON.stringify(report, null, 2); }
  function snapshot(label) {
    var resources = performance.getEntriesByType('resource');
    report.samples.push({
      label: label, atMs: ms(),
      completedRequests: resources.length,
      measuredTransferBytes: resources.reduce(function (n, e) { return n + (e.transferSize || 0); }, 0),
      measuredBodyBytes: resources.reduce(function (n, e) { return n + (e.encodedBodySize || 0); }, 0),
      videos: Array.from(document.querySelectorAll('video'), function (v) {
        var ranges = [];
        for (var i = 0; i < v.buffered.length; i++) ranges.push([v.buffered.start(i), v.buffered.end(i)]);
        return { name: v.className, src: v.currentSrc || v.getAttribute('src'), ready: v.readyState,
          duration: Number.isFinite(v.duration) ? v.duration : null, buffered: ranges, paused: v.paused,
          error: v.error ? v.error.code : null };
      }),
      images: Array.from(document.images, function (i) { return { src: i.currentSrc || i.src, ready: i.complete && i.naturalWidth > 0 }; })
    });
    report.navigation = performance.getEntriesByType('navigation').map(function (e) { return e.toJSON(); });
    report.resources = resources.map(function (e) {
      return { url: e.name, type: e.initiatorType, startMs: Math.round(e.startTime), endMs: Math.round(e.responseEnd),
        transferBytes: e.transferSize || 0, bodyBytes: e.encodedBodySize || 0 };
    });
    paint();
  }
  ['DOMContentLoaded','cult:loader-finished','cult:visuals-ready'].forEach(function (name) {
    document.addEventListener(name, function () { report.marks[name] = ms(); snapshot(name); });
  });
  window.addEventListener('load', function () { report.marks.load = ms(); snapshot('load'); });
  window.addEventListener('error', function (e) { if (e.message) { report.errors.push(e.message); paint(); } });
  document.addEventListener('DOMContentLoaded', function () {
    var panel = document.createElement('details'); panel.id = 'cult-load-check';
    panel.style.cssText = 'position:fixed;top:80px;left:20px;max-width:92vw;max-height:70vh;overflow:auto;z-index:2147483647;background:white;color:black;padding:10px;font:12px/1.4 monospace;text-shadow:none;';
    var summary = document.createElement('summary'); summary.textContent = 'Load check — timings & buffers';
    output = document.createElement('pre'); output.id = 'cult-load-report'; output.style.cssText = 'font:inherit;color:inherit;text-shadow:none;';
    panel.appendChild(summary); panel.appendChild(output); document.body.appendChild(panel);
    document.querySelectorAll('video').forEach(function (v) {
      ['loadstart','loadeddata','canplaythrough','error'].forEach(function (name) {
        v.addEventListener(name, function () { report.mediaEvents.push({ atMs: ms(), name: v.className, event: name, src: v.currentSrc }); paint(); });
      });
    });
    if (document.fonts) document.fonts.ready.then(function () { report.marks.fontsReady = ms(); paint(); });
    paint();
  });
  setTimeout(function () { snapshot('7s'); }, 7000);
  setTimeout(function () { snapshot('15s'); }, 15000);
  setTimeout(function () { snapshot('30s'); }, 30000);
})();

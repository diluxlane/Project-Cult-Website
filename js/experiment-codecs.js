/* EXP02: choose once before media loading. Never replace a playing stream
   because of a late capability result or a Saint/Crazy palette change. */
(function () {
  'use strict';
  var entries = (window.CULT_MEDIA || {}).sources || {};
  var recipes = {}, choices = {}, locked = false;
  Object.keys(entries).forEach(function (url) {
    var entry = entries[url];
    if (entry.asciiKey) recipes[entry.asciiKey] = entry;
  });
  var probe = document.createElement('video');
  var canVP9 = !!probe.canPlayType('video/webm; codecs="vp9"');
  var jobs = Object.keys(recipes).map(function (key) {
    var entry = recipes[key];
    choices[key] = entry.mp4;
    if (!canVP9 || !navigator.mediaCapabilities || !navigator.mediaCapabilities.decodingInfo) return Promise.resolve();
    return navigator.mediaCapabilities.decodingInfo({
      type: 'file',
      video: { contentType: 'video/webm; codecs="vp9"', width: entry.width,
        height: entry.height, bitrate: entry.vp9Bitrate, framerate: 30 }
    }).then(function (result) {
      if (!locked && result.supported && result.smooth && result.powerEfficient) choices[key] = entry.preferred;
    }).catch(function () {});
  });
  var timer;
  var deadline = new Promise(function (done) { timer = setTimeout(done, 200); });
  var ready = Promise.race([Promise.all(jobs), deadline]).then(function () {
    locked = true; clearTimeout(timer);
  });
  window.CultAsciiCodecs = {
    ready: ready,
    resolve: function (entry) { return choices[entry.asciiKey] || entry.mp4; },
    fallback: function (entry) { choices[entry.asciiKey] = entry.mp4; }
  };
})();

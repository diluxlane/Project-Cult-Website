/* One explicit submission, one request. No automatic network retries. */
(function () {
  'use strict';
  var states = new WeakMap();
  function failure(message, uncertain) { var e = new Error(message); e.uncertain = !!uncertain; return e; }
  function requestId(text) {
    var hash = 2166136261;
    for (var i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
    var key = 'cult-form-id-' + (hash >>> 0).toString(16) + '-' + text.length;
    var now = Date.now(), saved;
    try { saved = JSON.parse(sessionStorage.getItem(key)); } catch (e) {}
    if (saved && now - saved.time < 86400000) return saved.id;
    var id = window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'cult-' + now.toString(36) + '-' + Math.random().toString(36).slice(2);
    try { sessionStorage.setItem(key, JSON.stringify({id:id,time:now})); } catch (e) {}
    return id;
  }
  function notice(form, text, error) {
    var el = form.querySelector('.cult-form-status');
    if (!el) { el = document.createElement('p'); el.className = 'cult-form-status'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); form.appendChild(el); }
    el.textContent = text; el.hidden = !text; el.classList.toggle('is-error', !!error);
    form.classList.toggle('cult-form-feedback', !!text);
    if (error) {
      var link = document.createElement('a'); link.href = 'https://zyberlane.com';
      link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = ' [zyberlane]'; el.appendChild(link);
    }
  }
  function send(form, text) {
    var previous = states.get(form);
    if (previous && previous.pending) return previous.promise;
    if (previous && previous.text === text && previous.result) return Promise.resolve(previous.result);
    if (previous && previous.text === text && previous.uncertain) {
      notice(form, previous.error.message, true); return Promise.reject(previous.error);
    }
    var state = {text:text, pending:true}, buttons = Array.from(form.querySelectorAll('button[type="submit"],button:not([type]),input[type="submit"]'));
    var labels = buttons.map(function (b) { return {disabled:b.disabled, text:b.tagName === 'INPUT' ? b.value : b.textContent}; });
    states.set(form, state); form.setAttribute('aria-busy', 'true'); notice(form, 'Sending…');
    buttons.forEach(function (b) { b.disabled = true; });
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 35000);
    state.promise = Promise.resolve().then(function () {
      if (window.CULT_CONCEPT_FORM === true) {
        var conceptError = failure('This is a concept project: the contact form is not connected.');
        state.error = conceptError; notice(form, conceptError.message, true); throw conceptError;
      }
      var endpoint = window.TELEGRAM_SEND_PROXY || '/api/telegram-send.php';
      return fetch(endpoint, {method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({text:text, request_id:requestId(text)}), signal:controller.signal});
    }).then(async function (response) {
      var contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) throw failure('We couldn’t send your request. Please contact us in Telegram.');
      var data = await response.json();
      if (!response.ok || data.ok !== true) {
        if (data.uncertain || data.code === 'pending') throw failure('We couldn’t confirm delivery. Please check with us in Telegram before sending again.', true);
        throw failure('We couldn’t send your request. Please try again or contact us in Telegram.');
      }
      state.result = data; notice(form, 'Sent. Thank you.'); return data;
    }).catch(function (error) {
      if (error.name === 'AbortError' || error instanceof TypeError) error = failure('We couldn’t confirm delivery. Please check with us in Telegram before sending again.', true);
      state.uncertain = !!error.uncertain; state.error = error;
      notice(form, error.message || 'We couldn’t send your request. Please try again.', true);
      throw error;
    }).finally(function () {
      clearTimeout(timer); state.pending = false; form.removeAttribute('aria-busy');
      buttons.forEach(function (b, i) { b.disabled = labels[i].disabled; });
    });
    return state.promise;
  }
  window.CultForms = {send:send};
})();

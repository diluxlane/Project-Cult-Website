'use strict';

(function () {
  var HOVER_DELAY_MS = 3000;
  var SPEED = 80;

  function initPlaygMarquee() {
    var container = document.querySelector('.playg__card-container');
    if (!container || !window.gsap) return;

    var states = Array.from(container.querySelectorAll('.playg__card-wrapper')).map(function (wrapper) {
      return {
        wrapper: wrapper,
        originals: Array.from(wrapper.children),
        copies: [],
        direction: wrapper.classList.contains('el2') ? 'right' : 'left',
        distance: 0,
        loop: null,
        entrance: null,
        entered: false
      };
    }).filter(function (state) { return state.originals.length; });

    var delayElapsed = false;
    var hoverEnabled = false;
    var paused = false;
    var resizeFrame = 0;

    function setPaused(next) {
      if (!hoverEnabled || paused === next) return;
      paused = next;
      states.forEach(function (state) {
        if (!state.loop) return;
        // Ease the speed of the same repeating tween. Never kill the entrance
        // or start a second position animation when the pointer crosses a card.
        gsap.to(state.loop, {
          timeScale: paused ? 0 : 1,
          duration: paused ? 0.5 : 0.38,
          ease: 'power2.out',
          overwrite: true
        });
      });
    }

    function enableHoverWhenReady() {
      if (hoverEnabled || !delayElapsed || !states.every(function (state) { return state.entered; })) return;
      hoverEnabled = true;
      // Also handle a pointer that has stayed still since the page opened.
      if (window.matchMedia('(hover: hover)').matches) {
        setPaused(Boolean(container.querySelector('.playg__card:hover')));
      }
    }

    function copySet(state) {
      var fragment = document.createDocumentFragment();
      var first;
      state.originals.forEach(function (child, index) {
        var copy = child.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        if (copy.hasAttribute('id')) copy.removeAttribute('id');
        copy.querySelectorAll('[id]').forEach(function (el) { el.removeAttribute('id'); });
        if (index === 0) first = copy;
        state.copies.push(copy);
        fragment.appendChild(copy);
      });
      state.wrapper.appendChild(fragment);
      return first;
    }

    function startLoop(state, progress) {
      var right = state.direction === 'right';
      state.loop = gsap.fromTo(state.wrapper, {
        x: right ? -state.distance : 0
      }, {
        x: right ? 0 : -state.distance,
        duration: state.distance / SPEED,
        ease: 'none',
        repeat: -1,
        paused: true
      });
      state.loop.progress(progress || 0);
      state.loop.timeScale(paused ? 0 : 1).paused(false);
      state.entered = true;
      enableHoverWhenReady();
    }

    function playEntrance(state, enterDistance) {
      var right = state.direction === 'right';
      var target = right ? -state.distance : 0;
      var start = target + (right ? -enterDistance : enterDistance);
      var accelerate = 0.055;
      var decelerate = 1.35;
      var duration = accelerate + decelerate;
      // A 55 ms launch and cubic braking give a stronger initial kick, then a long
      // smooth slowdown. The final derivative is exactly the loop's 80 px/s.
      var peak = (enterDistance - 0.75 * SPEED * decelerate) / (accelerate / 2 + decelerate / 4);
      function travelEase(progress) {
        var time = progress * duration;
        var travelled;
        if (time < accelerate) {
          var u = time / accelerate;
          travelled = peak * accelerate * (u * u * u - 0.5 * u * u * u * u);
        } else {
          var v = Math.min(1, (time - accelerate) / decelerate);
          travelled = peak * accelerate / 2 + decelerate *
            (SPEED * v + (peak - SPEED) * (v - 1.5 * v * v + v * v * v - 0.25 * v * v * v * v));
        }
        return progress >= 1 ? 1 : travelled / enterDistance;
      }
      gsap.set(state.wrapper, { x: start });
      state.entrance = gsap.timeline({ onComplete: function () { startLoop(state, 0); } });
      state.entrance.to(state.wrapper, { x: target, duration: duration, ease: travelEase });
    }

    function layout(state, initial) {
      var progress = state.loop ? state.loop.progress() : 0;
      if (state.loop) {
        gsap.killTweensOf(state.loop);
        state.loop.kill();
      }
      if (state.entrance) state.entrance.kill();
      state.copies.forEach(function (copy) { copy.remove(); });
      state.copies = [];

      var firstCopy = copySet(state);
      // Measure the actual repeat boundary, including gaps and row-reverse.
      // scrollWidth / copies rounds fractional widths and drifts at the seam.
      state.distance = Math.abs(firstCopy.getBoundingClientRect().left - state.originals[0].getBoundingClientRect().left);
      if (!state.distance) return;

      var width = container.getBoundingClientRect().width || window.innerWidth;
      var enterDistance = state.direction === 'right' ? Math.max(width, window.innerWidth * 0.62) : Math.max(width * 0.27, window.innerWidth * 0.62);
      // Cover the viewport, a full loop and the entrance offset. This works
      // even when one set of cards is shorter than a wide viewport.
      var requiredCopies = Math.max(2, Math.ceil((width + state.distance + enterDistance) / state.distance));
      for (var count = 2; count < requiredCopies; count++) copySet(state);

      if (initial) playEntrance(state, enterDistance);
      else startLoop(state, progress);
    }

    states.forEach(function (state) { layout(state, true); });
    setTimeout(function () {
      delayElapsed = true;
      enableHoverWhenReady();
    }, HOVER_DELAY_MS);

    function cardAt(target) {
      var card = target && target.closest && target.closest('.playg__card');
      return card && container.contains(card);
    }

    container.addEventListener('pointerover', function (event) {
      if (event.pointerType !== 'touch' && cardAt(event.target)) setPaused(true);
    });
    container.addEventListener('pointerout', function (event) {
      if (event.pointerType !== 'touch' && !cardAt(event.relatedTarget)) setPaused(false);
    });

    function refreshLayout() {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(function () {
        states.forEach(function (state) { layout(state, false); });
        if (hoverEnabled && window.matchMedia('(hover: hover)').matches) {
          setPaused(Boolean(container.querySelector('.playg__card:hover')));
        }
      });
    }

    window.addEventListener('resize', refreshLayout);
    // Webfonts can change caption widths after the first measurement. Wait
    // for the entrance before refreshing so font loading cannot cancel it.
    if (document.fonts) {
      document.fonts.ready.then(function () {
        function refreshAfterEntrance() {
          if (states.every(function (state) { return state.entered; })) refreshLayout();
          else setTimeout(refreshAfterEntrance, 100);
        }
        refreshAfterEntrance();
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initPlaygMarquee);
  else initPlaygMarquee();
})();

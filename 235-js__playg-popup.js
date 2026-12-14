'use strict';

(function () {

  var cx = 364;
  var cy = 224;
  var cornerCenterX = 360;
  var cornerCenterY = 220;

  function setPopClosedState() {
    var wrapper = document.getElementById('playg-pop-wrapper');
    var cont = document.getElementById('playg-pop-img-cont');
    if (!wrapper || !cont) return;
    gsap.set(['#playg-pop-rect-bg', '#playg-pop-rect-stroke'], {
      attr: { width: 0, height: 0, x: cx, y: cy }
    });
    gsap.set(['#playg-pop-corner-1', '#playg-pop-corner-2', '#playg-pop-corner-3', '#playg-pop-corner-4'], {
      attr: { x: cornerCenterX, y: cornerCenterY }
    });
    cont.classList.add('anim');
  }

  function openPopWithAnimation() {
    var wrapper = document.getElementById('playg-pop-wrapper');
    var cont = document.getElementById('playg-pop-img-cont');
    if (!wrapper || !cont || !window.gsap) return;

    setPopClosedState();

    var tl = gsap.timeline();
    var frameEase = 'power1.out';
    var frameDur = 0.3;
    tl.to(['#playg-pop-rect-bg', '#playg-pop-rect-stroke'], {
      attr: { width: 719, height: 439, x: 4.5, y: 4.5 },
      duration: frameDur,
      ease: frameEase
    }, 0);
    tl.to('#playg-pop-corner-1', { attr: { x: 0, y: 0 }, duration: frameDur, ease: frameEase }, 0);
    tl.to('#playg-pop-corner-2', { attr: { x: 720, y: 0 }, duration: frameDur, ease: frameEase }, 0);
    tl.to('#playg-pop-corner-3', { attr: { x: 0, y: 440 }, duration: frameDur, ease: frameEase }, 0);
    tl.to('#playg-pop-corner-4', { attr: { x: 720, y: 440 }, duration: frameDur, ease: frameEase }, 0);
    tl.call(function () {
      cont.classList.remove('anim');
    }, null, 0);
  }

  function openPopup(cardIndex, popImgSrc) {
    var wrapper = document.getElementById('playg-pop-wrapper');
    var blur = document.querySelector('.playg__pop-blur');
    var img = document.getElementById('playg-pop-img');
    if (!wrapper || !blur) return;

    var src = popImgSrc;
    if (img) img.src = src;

    wrapper.classList.add('is-open');
    wrapper.setAttribute('aria-hidden', 'false');
    blur.classList.add('is-active');

    openPopWithAnimation();
  }

  function closePopup() {
    var wrapper = document.getElementById('playg-pop-wrapper');
    var blur = document.querySelector('.playg__pop-blur');
    if (!wrapper || !blur) return;
    wrapper.classList.remove('is-open');
    wrapper.setAttribute('aria-hidden', 'true');
    blur.classList.remove('is-active');
    setPopClosedState();
  }

  function init() {
    var container = document.querySelector('.playg__card-container');
    var wrapper = document.getElementById('playg-pop-wrapper');
    var blur = document.querySelector('.playg__pop-blur');
    if (!container || !wrapper || !blur) return;

    setPopClosedState();

    container.addEventListener('click', function (e) {
      var card = e.target.closest('.playg__card');
      if (!card) return;
      e.preventDefault();
      var index = parseInt(card.getAttribute('data-card-index'), 10);
      if (isNaN(index)) index = 0;
      var cardImg = card.querySelector('.playg__card-img-wrapper img');
      var imgSrc = card.getAttribute('data-pop-img') || (cardImg ? (cardImg.getAttribute('src') || cardImg.src) : '');
      if (!imgSrc) return;
      openPopup(index, imgSrc);
    });

    blur.addEventListener('click', closePopup);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

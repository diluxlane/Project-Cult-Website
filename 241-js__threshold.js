document.addEventListener('DOMContentLoaded', function () {

    const ua = navigator.userAgent;
    const isSafariBrowser = /Safari/i.test(ua) && !/Chrome|CriOS|Edg|OPR|Firefox|FxiOS/i.test(ua);
    const isDesktopViewport = window.matchMedia("(min-width: 1025px)").matches;
    const isDesktopSafari = isSafariBrowser && isDesktopViewport;

    const thresholdLightMotion =
      isDesktopSafari ||
      window.matchMedia("(max-width: 1024px)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (thresholdLightMotion) {
      [
        "#threshold-main",
        "#threshold-work",
        "#threshold-awards",
        "#threshold-par1",
        "#threshold-par2",
        "#threshold-form",
      ].forEach(function (id) {
        var node = document.querySelector(id + " feGaussianBlur");
        if (node) node.setAttribute("stdDeviation", "1");
      });
      return;
    }

    // MAIN TITLE (таймер)
    setTimeout(() => {
  
      const feBlur = document.querySelector('#threshold-main feGaussianBlur');
      if (!feBlur) return;
  
      function animateBlur(){
        let blur = parseFloat(feBlur.getAttribute('stdDeviation'));
  
        blur *= 0.92;
        if(blur < 1) blur = 1;
  
        feBlur.setAttribute('stdDeviation', blur);
  
        if(blur > 1){
          requestAnimationFrame(animateBlur);
        }
      }
  
      requestAnimationFrame(animateBlur);
  
    }, 7000);
  
  
    // WORK TITLE (scroll trigger)
    let workpar2 = gsap.timeline({
      scrollTrigger:{
        trigger: '.work__container',
        start: '0% center',
        once: true
      }
    });
  
    workpar2.add(() => {
  
      const feBlur = document.querySelector('#threshold-work feGaussianBlur');
      if (!feBlur) return;
  
      function animateBlur(){
        let blur = parseFloat(feBlur.getAttribute('stdDeviation'));
  
        blur *= 0.95;
        if(blur < 1) blur = 1;
  
        feBlur.setAttribute('stdDeviation', blur);
  
        if(blur > 1){
          requestAnimationFrame(animateBlur);
        }
      }
  
      requestAnimationFrame(animateBlur);
  
    });

    let awardpar1 = gsap.timeline({
        scrollTrigger:{
            trigger: '.award__wrapper',
            start: '10% center',
          once: true
        }
      });
    
      awardpar1.add(() => {
    
        const feBlur = document.querySelector('#threshold-awards feGaussianBlur');
      if (!feBlur) return;
    
        function animateBlur2(){
          let blur = parseFloat(feBlur.getAttribute('stdDeviation'));
    
          blur *= 0.95;
          if(blur < 1) blur = 1;
    
          feBlur.setAttribute('stdDeviation', blur);
    
          if(blur > 1){
            requestAnimationFrame(animateBlur2);
          }
        }
    
        requestAnimationFrame(animateBlur2);
    
      });
    
    let mottopar1 = gsap.timeline({
        scrollTrigger:{
            trigger: '#motto-wrapper1',
            start: '0% center',
            once: true
        }
      });
    
      mottopar1.add(() => {
    
        const feBlur = document.querySelector('#threshold-par1 feGaussianBlur');
      if (!feBlur) return;
    
        function animateBlur2(){
          let blur = parseFloat(feBlur.getAttribute('stdDeviation'));
    
          blur *= 0.92;
          if(blur < 1) blur = 1;
    
          feBlur.setAttribute('stdDeviation', blur);
    
          if(blur > 1){
            requestAnimationFrame(animateBlur2);
          }
        }
    
        requestAnimationFrame(animateBlur2);
    
      });

      let mottopar2 = gsap.timeline({
        scrollTrigger:{
            trigger: '#motto-wrapper2',
            start: '10% center',
            once: true
        }
      });
    
      mottopar2.add(() => {
    
        const feBlur = document.querySelector('#threshold-par2 feGaussianBlur');
      if (!feBlur) return;
    
        function animateBlur2(){
          let blur = parseFloat(feBlur.getAttribute('stdDeviation'));
    
          blur *= 0.92;
          if(blur < 1) blur = 1;
    
          feBlur.setAttribute('stdDeviation', blur);
    
          if(blur > 1){
            requestAnimationFrame(animateBlur2);
          }
        }
    
        requestAnimationFrame(animateBlur2);
    
      });


      let formpar = gsap.timeline({
        scrollTrigger:{
            trigger: '.lead__wrapper',
            start: '0% center',
            once: true
        }
      });
    
      formpar.add(() => {
    
        const feBlur = document.querySelector('#threshold-form feGaussianBlur');
      if (!feBlur) return;
    
        function animateBlur2(){
          let blur = parseFloat(feBlur.getAttribute('stdDeviation'));
    
          blur *= 0.95;
          if(blur < 1) blur = 1;
    
          feBlur.setAttribute('stdDeviation', blur);
    
          if(blur > 1){
            requestAnimationFrame(animateBlur2);
          }
        }
    
        requestAnimationFrame(animateBlur2);
    
      });



      
  
  });
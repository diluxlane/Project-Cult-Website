document.addEventListener('DOMContentLoaded', function() {
    const isMobile = window.matchMedia('(max-width: 460px)').matches || window.matchMedia('(pointer: coarse)').matches;
    if (isMobile) return;

    const membersWrapper = document.querySelector('.members__wrapper');

    const elements = [
        { el: document.getElementById('members-img-wrapper1'), speed: 0.5 },
        { el: document.getElementById('members-img-wrapper2'), speed: 1.2 },
        { el: document.getElementById('members-img-wrapper4'), speed: 0.8 },
        { el: document.getElementById('members-img-wrapper5'), speed: 1.5 }
    ].filter(obj => obj.el !== null);

    if (!membersWrapper || elements.length === 0) return;

    elements.forEach(obj => {
        obj.el.style.transition = 'transform 0.3s ease-out';
    });

    membersWrapper.addEventListener('mousemove', function(e) {

        const rect = membersWrapper.getBoundingClientRect();

        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const percentX = x / rect.width;
        const percentY = y / rect.height;

        const moveX = (percentX - 0.5) * 2;
        const moveY = (percentY - 0.5) * 2;

        elements.forEach(obj => {

            const speed = obj.speed;

            obj.el.style.transform =
                `translate(${moveX * speed}vw, ${moveY * speed}vw)`;

        });

    });

    membersWrapper.addEventListener('mouseleave', function() {
        elements.forEach(obj => {
            obj.el.style.transform = 'translate(0,0)';
        });
    });

});
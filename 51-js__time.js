// Реальное время для Москвы и Майами
(function() {
  function formatTime(date) {
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'pm' : 'am';
    hours = hours % 12;
    hours = hours ? hours : 12; // 0 становится 12
    const minutesStr = minutes < 10 ? '0' + minutes : minutes;
    return `${hours}:${minutesStr} ${ampm}`;
  }

  function updateTime() {
    const timeSpan = document.querySelector('.header__inner-el.el4 span:last-child');
    if (!timeSpan) return;

    // Москва: UTC+3
    const moscowTime = new Date(new Date().toLocaleString("en-US", {timeZone: "Europe/Moscow"}));
    // Майами: UTC-4 (America/New_York, EDT)
    const miamiTime = new Date(new Date().toLocaleString("en-US", {timeZone: "America/New_York"}));

    timeSpan.innerHTML = `${formatTime(moscowTime)}<br>${formatTime(miamiTime)}`;
  }

  // Ждем немного, чтобы анимация печати успела начаться, затем обновляем время
  // Обновляем время после небольшой задержки, чтобы не конфликтовать с анимацией
  function initTime() {
    // Задержка, чтобы анимация успела начаться
    setTimeout(() => {
      updateTime();
      setInterval(updateTime, 1000);
    }, 2000); // 2 секунды задержки
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTime);
  } else {
    initTime();
  }
})();


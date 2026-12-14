// Легкий Canvas-based плагин для эффекта texture-blur (как в Figma)
// Рендерится один раз при загрузке, не перерисовывается при скролле
// Быстрее SVG-фильтров для статического текста

(function() {
  'use strict';

  // Простой шум для текстуры (быстрее чем Perlin noise)
  function noise(x, y) {
    const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return n - Math.floor(n);
  }

  // Применяем texture-blur эффект к элементу (рендерится один раз)
  function applyTextureBlur(element, options = {}) {
    const {
      // Делаем эффект заметнее по умолчанию
      textureScale = 0.8,
      displacement = 3,
      blur = 1.2
    } = options;

    // Сохраняем оригинальные стили
    const originalText = element.textContent || element.innerText;
    const styles = window.getComputedStyle(element);
    const fontSize = parseFloat(styles.fontSize);
    const fontWeight = styles.fontWeight;
    const fontFamily = styles.fontFamily;
    const color = styles.color;
    const textAlign = styles.textAlign;

    // Создаем canvas для рендеринга
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: false });
    
    // Устанавливаем размер canvas (с запасом для blur и displacement)
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    const metrics = ctx.measureText(originalText);
    const textWidth = Math.ceil(metrics.width);
    const textHeight = Math.ceil(fontSize * 1.2);
    
    const padding = Math.max(blur * 4, displacement * 2);
    canvas.width = textWidth + padding * 2;
    canvas.height = textHeight + padding * 2;
    
    // Рисуем текст на canvas
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    ctx.fillStyle = color;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    // Имитация -webkit-text-stroke из CSS (жирный контур у h1)
    // Под твой текущий дизайн: красный контур 14px
    ctx.lineWidth = 14;
    ctx.strokeStyle = color;
    ctx.strokeText(originalText, padding, padding);

    // Заливка текста поверх контура
    ctx.fillText(originalText, padding, padding);
    
    // Получаем imageData текста
    const textImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const output = ctx.createImageData(canvas.width, canvas.height);
    
    // Применяем displacement (искажение) используя шум
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        // Генерируем шум для этого пикселя
        const noiseValue = noise(x * textureScale, y * textureScale);
        
        // Вычисляем смещение
        const offsetX = (noiseValue - 0.5) * displacement;
        const offsetY = (noiseValue - 0.5) * displacement;
        
        const srcX = Math.floor(x + offsetX);
        const srcY = Math.floor(y + offsetY);
        
        const outIdx = (y * canvas.width + x) * 4;
        
        if (srcX >= 0 && srcX < canvas.width && srcY >= 0 && srcY < canvas.height) {
          const srcIdx = (srcY * canvas.width + srcX) * 4;
          
          output.data[outIdx] = textImageData.data[srcIdx];
          output.data[outIdx + 1] = textImageData.data[srcIdx + 1];
          output.data[outIdx + 2] = textImageData.data[srcIdx + 2];
          output.data[outIdx + 3] = textImageData.data[srcIdx + 3];
        } else {
          // Прозрачный пиксель если вышли за границы
          output.data[outIdx + 3] = 0;
        }
      }
    }
    
    ctx.putImageData(output, 0, 0);
    
    // Применяем blur через canvas filter (если поддерживается)
    if (blur > 0) {
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = canvas.width;
      tempCanvas.height = canvas.height;
      const tempCtx = tempCanvas.getContext('2d');
      
      if (tempCtx.filter !== undefined) {
        tempCtx.filter = `blur(${blur}px)`;
        tempCtx.drawImage(canvas, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(tempCanvas, 0, 0);
      }
    }
    
    // Заменяем содержимое элемента на canvas
    element.innerHTML = '';
    element.appendChild(canvas);
    canvas.style.display = 'block';
    canvas.style.maxWidth = '100%';
    canvas.style.height = 'auto';
    
    // Сохраняем выравнивание текста
    if (textAlign === 'right') {
      canvas.style.marginLeft = 'auto';
    } else if (textAlign === 'center') {
      canvas.style.marginLeft = 'auto';
      canvas.style.marginRight = 'auto';
    }
  }

  // Инициализация для всех элементов с data-texture-blur
  function init() {
    if (window.matchMedia("(max-width: 768px)").matches) return;

    const elements = document.querySelectorAll('[data-texture-blur]');
    elements.forEach(el => {
      const options = {
        textureScale: parseFloat(el.dataset.textureScale) || 0.4,
        displacement: parseFloat(el.dataset.displacement) || 1.2,
        blur: parseFloat(el.dataset.blur) || 0.5
      };
      applyTextureBlur(el, options);
    });
  }

  // Запускаем после загрузки всех ресурсов (шрифты должны быть загружены)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      // Ждем загрузки шрифтов
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(init);
      } else {
        setTimeout(init, 500);
      }
    });
  } else {
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(init);
    } else {
      setTimeout(init, 500);
    }
  }

  // Экспортируем для ручного использования
  window.TextureBlur = {
    apply: applyTextureBlur,
    init: init
  };
})();


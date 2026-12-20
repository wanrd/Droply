(() => {
  const clamp = (val, min = 0, max = 1) => Math.min(max, Math.max(min, val));
  const lerp = (start, end, t) => start + (end - start) * t;

  const elements = {
    siteMeteors: document.getElementById('siteMeteors'),
    topDock: document.getElementById('topDock'),
    text3dFlip: document.getElementById('text3dFlip')
  };

  function syncDetectedDeviceClass() {
    const ua = navigator.userAgent || '';
    const isMobileUA = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
    const isCoarseSmall = window.matchMedia && window.matchMedia('(pointer: coarse) and (max-width: 900px)').matches;
    const isMobile = isMobileUA || isCoarseSmall || window.innerWidth <= 560;
    document.documentElement.classList.toggle('device-mobile', isMobile);
    document.documentElement.classList.toggle('device-desktop', !isMobile);
  }

  syncDetectedDeviceClass();
  window.addEventListener('resize', syncDetectedDeviceClass, { passive: true });

  const revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          revealObserver.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.14 }
  );
  document.querySelectorAll('[data-reveal]').forEach((el) => revealObserver.observe(el));

  // Magic UI TextAnimate ("blurInUp" by character)
  const textAnimateEls = document.querySelectorAll('[data-text-animate]');
  if (textAnimateEls.length) {
    textAnimateEls.forEach((el) => {
      const text = el.textContent || '';
      el.setAttribute('aria-label', text);
      el.setAttribute('data-ta-ready', '1');
      el.textContent = '';
      const frag = document.createDocumentFragment();
      let charIdx = 0;
      text.split(/(\s+)/).forEach((token) => {
        if (!token) return;
        if (/^\s+$/.test(token)) {
          frag.appendChild(document.createTextNode(token));
          charIdx += token.length;
          return;
        }
        const wordWrap = document.createElement('span');
        wordWrap.style.display = 'inline-block';
        wordWrap.style.whiteSpace = 'nowrap';
        wordWrap.setAttribute('aria-hidden', 'true');
        Array.from(token).forEach((ch) => {
          const span = document.createElement('span');
          span.className = 'ta-char';
          span.style.setProperty('--ta-i', String(charIdx++));
          span.textContent = ch;
          wordWrap.appendChild(span);
        });
        frag.appendChild(wordWrap);
      });
      el.appendChild(frag);
    });

    const textAnimObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-animated');
            textAnimObserver.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.2 }
    );
    textAnimateEls.forEach((el) => textAnimObserver.observe(el));
  }

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const supportsHoverMagnify = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Keep the spring's velocity when the pointer changes direction mid-animation.
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('.pill-cta').forEach(button => {
    let scale = 1, velocity = 0, target = 1;
    let frame = 0, lastTime = 0, touchTimer;
    let hovered = false;

    function step(now) {
      const dt = Math.max(0, now - lastTime) / 1000;
      lastTime = now;
      // Exact damped spring, independent of the display refresh rate.
      const offset = scale - target;
      const decay = Math.exp(-13 * dt);
      const cos = Math.cos(14 * dt);
      const sin = Math.sin(14 * dt);
      const slope = (velocity + 13 * offset) / 14;
      scale = target + decay * (offset * cos + slope * sin);
      velocity = decay * (velocity * cos - (14 * offset + 13 * slope) * sin);
      if (Math.abs(scale - target) < 0.0001 && Math.abs(velocity) < 0.002) {
        scale = target;
        velocity = frame = 0;
      } else {
        frame = requestAnimationFrame(step);
      }
      button.style.transform = scale === 1 ? '' : `scale(${scale})`;
    }

    function animateTo(next) {
      if (reducedMotion.matches || target === next) return;
      target = next;
      if (!frame) {
        lastTime = performance.now();
        frame = requestAnimationFrame(step);
      }
    }

    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      hovered = true;
      animateTo(1.05);
    });
    button.addEventListener('pointerleave', event => {
      if (event.pointerType === 'touch') return;
      hovered = false;
      animateTo(1);
    });
    button.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'touch') return;
      clearTimeout(touchTimer);
      animateTo(1.05);
      touchTimer = setTimeout(() => animateTo(hovered ? 1.05 : 1), 155);
    });
    reducedMotion.addEventListener('change', () => {
      cancelAnimationFrame(frame);
      clearTimeout(touchTimer);
      scale = target = 1;
      velocity = frame = 0;
      button.style.transform = '';
    });
  });

  // =========================================================
  // SITE-WIDE MAGIC UI METEORS SHOWER (LIGHTWEIGHT COUNT)
  // =========================================================
  (() => {
    const container = elements.siteMeteors;
    if (!container || prefersReducedMotion) return;

    const METEOR_COUNT = window.innerWidth < 768 ? 4 : 8;
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < METEOR_COUNT; i++) {
      const meteor = document.createElement('span');
      meteor.className = 'site-meteor';

      const baseLeft = ((i + 0.5) / METEOR_COUNT) * 116;
      const jitterLeft = (Math.random() - 0.5) * (100 / METEOR_COUNT);
      const duration = 3.2 + Math.random() * 4.4;
      const delay = -(Math.random() * duration);
      const tailLen = 48 + Math.random() * 32;

      meteor.style.left = `${(baseLeft + jitterLeft).toFixed(2)}%`;
      meteor.style.setProperty('--angle', '110deg');
      meteor.style.setProperty('--meteor-duration', `${duration.toFixed(2)}s`);
      meteor.style.setProperty('--meteor-delay', `${delay.toFixed(2)}s`);
      meteor.style.setProperty('--meteor-tail', `${tailLen.toFixed(0)}px`);

      fragment.appendChild(meteor);
    }

    container.appendChild(fragment);
  })();

  // =========================================================
  // TOP DOCK (ON-DEMAND SPRING MAGNIFICATION, 0% IDLE CPU)
  // =========================================================
  (() => {
    const dock = elements.topDock;
    if (!dock || !supportsHoverMagnify || prefersReducedMotion) return;

    const items = Array.from(dock.querySelectorAll('.dock-item'));
    if (!items.length) return;

    const BASE_SIZE = 40;
    const MAG_SIZE = 56;
    const DISTANCE = 130;
    const sizes = items.map(() => BASE_SIZE);
    let mouseX = Infinity;
    let rafId = 0;
    let lastTime = 0;

    function startDockLoop() {
      if (rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(stepDock);
    }

    dock.addEventListener(
      'pointermove',
      (e) => {
        mouseX = e.clientX;
        startDockLoop();
      },
      { passive: true }
    );
    dock.addEventListener('pointerleave', () => {
      mouseX = Infinity;
      startDockLoop();
    });

    function stepDock(now) {
      const dt = clamp((now - lastTime) / 1000, 0.001, 0.05);
      lastTime = now;
      const lerpRate = clamp(dt * 16, 0, 1);
      let anyMoving = false;
      const centers = Number.isFinite(mouseX)
        ? items.map((el) => {
            const rect = el.getBoundingClientRect();
            return rect.left + rect.width * 0.5;
          })
        : null;

      for (let i = 0; i < items.length; i++) {
        const el = items[i];
        let target = BASE_SIZE;
        if (centers) {
          const dist = Math.abs(mouseX - centers[i]);
          if (dist < DISTANCE) {
            const weight = 0.5 + 0.5 * Math.cos((Math.PI * dist) / DISTANCE);
            target = lerp(BASE_SIZE, MAG_SIZE, weight);
          }
        }
        const diff = target - sizes[i];
        if (Math.abs(diff) > 0.04) {
          sizes[i] += diff * lerpRate;
          anyMoving = true;
        } else {
          sizes[i] = target;
        }
        const px = `${sizes[i].toFixed(2)}px`;
        el.style.width = px;
        el.style.height = px;
      }

      if (Number.isFinite(mouseX) || anyMoving) {
        rafId = requestAnimationFrame(stepDock);
      } else {
        rafId = 0;
      }
    }
  })();

  // =========================================================
  // MAGIC UI TEXT 3D FLIP (STAGGERED PER-CHARACTER CUBE FLIP)
  // =========================================================
  (() => {
    const flipEl = elements.text3dFlip;
    if (!flipEl) return;

    const words = (flipEl.dataset.flipWords || '')
      .split(',')
      .map((w) => w.trim())
      .filter(Boolean);
    if (words.length < 2) return;

    let currentIdx = 0;
    let isFlipping = false;
    let flipFinishTimer = 0;
    let autoTimer = 0;
    let isInView = false;

    function createWordLayer(word, extraClass) {
      const layer = document.createElement('span');
      layer.className = extraClass ? `text-3d-flip-layer ${extraClass}` : 'text-3d-flip-layer';
      layer.setAttribute('aria-hidden', 'true');
      Array.from(word).forEach((ch, idx) => {
        const span = document.createElement('span');
        span.className = 'text-3d-flip-ch';
        span.style.setProperty('--flip-d', `${idx * 32}ms`);
        span.textContent = ch;
        layer.appendChild(span);
      });
      return layer;
    }

    let activeLayer = createWordLayer(words[0]);
    flipEl.textContent = '';
    flipEl.appendChild(activeLayer);

    function triggerFlip() {
      if (isFlipping) return;
      const nextIdx = (currentIdx + 1) % words.length;
      if (prefersReducedMotion) {
        currentIdx = nextIdx;
        activeLayer = createWordLayer(words[currentIdx]);
        flipEl.textContent = '';
        flipEl.appendChild(activeLayer);
        return;
      }

      isFlipping = true;
      const outgoing = activeLayer;
      outgoing.classList.add('text-3d-flip-layer--leaving');

      const nextWord = words[nextIdx];
      const incoming = createWordLayer(nextWord, 'text-3d-flip-layer--incoming text-3d-flip-layer--entering');
      flipEl.appendChild(incoming);

      const maxChars = Math.max(words[currentIdx].length, nextWord.length);
      const totalMs = 540 + Math.max(0, maxChars - 1) * 32;
      clearTimeout(flipFinishTimer);
      flipFinishTimer = window.setTimeout(() => {
        outgoing.remove();
        incoming.classList.remove('text-3d-flip-layer--incoming', 'text-3d-flip-layer--entering');
        activeLayer = incoming;
        currentIdx = nextIdx;
        isFlipping = false;
      }, totalMs);
    }

    const parentHeadline = flipEl.closest('.manifesto-text') || flipEl;
    parentHeadline.addEventListener('mouseenter', () => {
      if (!isFlipping) triggerFlip();
    });

    function startAutoCycle() {
      if (autoTimer || prefersReducedMotion) return;
      autoTimer = window.setInterval(() => {
        if (isInView && !document.hidden) triggerFlip();
      }, 2600);
    }

    function stopAutoCycle() {
      if (!autoTimer) return;
      clearInterval(autoTimer);
      autoTimer = 0;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        isInView = entries.some((entry) => entry.isIntersecting);
        if (isInView) {
          startAutoCycle();
        } else {
          stopAutoCycle();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(flipEl);
  })();
})();

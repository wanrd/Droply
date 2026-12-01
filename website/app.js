(() => {
  const clamp = (val, min = 0, max = 1) => Math.min(max, Math.max(min, val));
  const lerp = (start, end, t) => start + (end - start) * t;
  const smootherstep = (x) => x * x * x * (x * (x * 6 - 15) + 10);

  const elements = {
    siteMeteors: document.getElementById('siteMeteors'),
    topDock: document.getElementById('topDock'),
    smoothCursor: document.getElementById('smoothCursor'),
    edgeFadeTop: document.getElementById('edgeFadeTop'),
    edgeFadeBottom: document.getElementById('edgeFadeBottom'),
    marqueeSection: document.querySelector('.marquee-section')
  };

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
      Array.from(text).forEach((ch, idx) => {
        const span = document.createElement('span');
        span.className = 'ta-char';
        span.style.setProperty('--ta-i', String(idx));
        span.setAttribute('aria-hidden', 'true');
        span.textContent = ch;
        frag.appendChild(span);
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

  document.querySelectorAll('[data-spotlight]').forEach((row) => {
    let rowRect = null;
    row.addEventListener(
      'pointerenter',
      () => {
        rowRect = row.getBoundingClientRect();
      },
      { passive: true }
    );
    row.addEventListener(
      'pointermove',
      (e) => {
        if (!rowRect) rowRect = row.getBoundingClientRect();
        row.style.setProperty('--mx', `${(e.clientX - rowRect.left).toFixed(0)}px`);
        row.style.setProperty('--my', `${(e.clientY - rowRect.top).toFixed(0)}px`);
      },
      { passive: true }
    );
  });

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const supportsHoverMagnify = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // =========================================================
  // SITE-WIDE MAGIC UI METEORS SHOWER (LIGHTWEIGHT COUNT)
  // =========================================================
  (() => {
    const container = elements.siteMeteors;
    if (!container || prefersReducedMotion) return;

    const METEOR_COUNT = window.innerWidth < 768 ? 5 : 11;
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
  // CUSTOM CURSOR (INSTANT 1:1 POINTER TRACKING, MAGIC UI LOOK)
  // =========================================================
  (() => {
    const cursorEl = elements.smoothCursor;
    if (!cursorEl) return;

    const desktopPointerQuery = window.matchMedia('(any-hover: hover) and (any-pointer: fine)');
    let isEnabled = false;
    let isVisible = false;

    function syncEnabled() {
      const nextEnabled = desktopPointerQuery.matches;
      if (nextEnabled === isEnabled) return;
      isEnabled = nextEnabled;
      document.documentElement.classList.toggle('has-smooth-cursor', isEnabled);
      if (!isEnabled) {
        isVisible = false;
        cursorEl.classList.remove('is-visible');
      }
    }

    syncEnabled();
    if (desktopPointerQuery.addEventListener) {
      desktopPointerQuery.addEventListener('change', syncEnabled);
    }

    window.addEventListener(
      'pointermove',
      (e) => {
        if (!isEnabled || e.pointerType === 'touch') return;
        cursorEl.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -10%)`;
        if (!isVisible) {
          isVisible = true;
          cursorEl.classList.add('is-visible');
        }
      },
      { passive: true }
    );

    document.addEventListener('pointerleave', () => {
      isVisible = false;
      cursorEl.classList.remove('is-visible');
    });

    window.addEventListener('blur', () => {
      isVisible = false;
      cursorEl.classList.remove('is-visible');
    });
  })();

  // =========================================================
  // MARQUEE VISIBILITY PAUSE (0% OFF-SCREEN GPU WORK)
  // =========================================================
  if (elements.marqueeSection) {
    const marqueeObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          elements.marqueeSection.classList.toggle('is-paused', !entry.isIntersecting);
        }
      },
      { rootMargin: '120px' }
    );
    marqueeObserver.observe(elements.marqueeSection);
  }

  // =========================================================
  // LIGHTWEIGHT EDGE SCRIM VISIBILITY ON SCROLL
  // =========================================================
  let cachedMaxScroll = 0;
  let lastTopVisible = null;
  let lastBottomVisible = null;
  let scrollRafId = 0;

  function measureLayout() {
    const vh = window.innerHeight || 900;
    cachedMaxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
    applyEdgeFades(window.scrollY);
  }

  function applyEdgeFades(scrollY) {
    if (elements.edgeFadeTop) {
      const showTop = scrollY > 36;
      if (showTop !== lastTopVisible) {
        lastTopVisible = showTop;
        elements.edgeFadeTop.style.opacity = showTop ? '1' : '0';
      }
    }
    if (elements.edgeFadeBottom) {
      const showBottom = cachedMaxScroll > 80 && cachedMaxScroll - scrollY > 72;
      if (showBottom !== lastBottomVisible) {
        lastBottomVisible = showBottom;
        elements.edgeFadeBottom.style.opacity = showBottom ? '1' : '0';
      }
    }
  }

  function scheduleScrollSync() {
    if (scrollRafId) return;
    scrollRafId = requestAnimationFrame(() => {
      scrollRafId = 0;
      applyEdgeFades(window.scrollY);
    });
  }

  window.addEventListener('scroll', scheduleScrollSync, { passive: true });
  measureLayout();
  window.addEventListener('load', measureLayout);
  window.addEventListener('resize', measureLayout, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measureLayout);
  }
})();

(() => {
  const clamp = (val, min = 0, max = 1) => Math.min(max, Math.max(min, val));
  const lerp = (start, end, t) => start + (end - start) * t;
  const smootherstep = (x) => x * x * x * (x * (x * 6 - 15) + 10);

  const elements = {
    heroSection: document.getElementById('hero'),
    siteMeteors: document.getElementById('siteMeteors'),
    heroCenterpiece: document.getElementById('heroCenterpiece'),
    heroWordmark: document.getElementById('heroWordmark'),
    heroBottomBar: document.getElementById('heroBottomBar'),
    topDock: document.getElementById('topDock'),
    smoothCursor: document.getElementById('smoothCursor'),
    progressiveBlurTop: document.getElementById('progressiveBlurTop'),
    progressiveBlurBottom: document.getElementById('progressiveBlurBottom'),
    marqueeLeft: document.getElementById('marqueeLeft'),
    marqueeRight: document.getElementById('marqueeRight'),
    footerMonument: document.getElementById('footerMonument'),
    footerWordmark: document.getElementById('footerWordmark'),
    footerDitherCanvas: document.getElementById('footerDitherCanvas')
  };

  let currentScroll = window.scrollY;
  let smoothScroll = currentScroll;
  let lastFrameTime = performance.now();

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
    row.addEventListener('pointermove', (e) => {
      const rect = row.getBoundingClientRect();
      row.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      row.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });

  // =========================================================
  // BLOCK 01: ARCHITECTURAL HERO SCROLL RESPONSE
  // =========================================================
  function updateHeroStage(scrollY) {
    if (!elements.heroSection) return;
    const total = Math.max(1, elements.heroSection.offsetHeight * 0.75);
    const p = clamp(scrollY / total, 0, 1);
    const ease = smootherstep(p);

    if (elements.heroCenterpiece) {
      elements.heroCenterpiece.style.transform = `translate3d(0, ${lerp(0, -28, ease).toFixed(1)}px, 0)`;
      elements.heroCenterpiece.style.opacity = `${clamp(1 - ease * 0.72, 0.28, 1).toFixed(3)}`;
    }

    if (elements.heroBottomBar) {
      elements.heroBottomBar.style.transform = `translate3d(0, ${lerp(0, -18, ease).toFixed(1)}px, 0)`;
      elements.heroBottomBar.style.opacity = `${clamp(1 - ease * 0.9, 0.1, 1).toFixed(3)}`;
    }
  }

  // =========================================================
  // SITE-WIDE MAGIC UI METEORS SHOWER
  // =========================================================
  (() => {
    const container = elements.siteMeteors;
    if (!container) return;

    const METEOR_COUNT = window.innerWidth < 768 ? 16 : 28;
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < METEOR_COUNT; i++) {
      const meteor = document.createElement('span');
      meteor.className = 'site-meteor';

      // Spread evenly across viewport + slight right overshoot for diagonal fall
      const baseLeft = ((i + 0.5) / METEOR_COUNT) * 118;
      const jitterLeft = (Math.random() - 0.5) * (110 / METEOR_COUNT);
      const duration = 3.0 + Math.random() * 4.5;
      const delay = -(Math.random() * duration);
      const tailLen = 48 + Math.random() * 34;

      meteor.style.left = `${(baseLeft + jitterLeft).toFixed(2)}%`;
      meteor.style.setProperty('--angle', '110deg');
      meteor.style.setProperty('--meteor-duration', `${duration.toFixed(2)}s`);
      meteor.style.setProperty('--meteor-delay', `${delay.toFixed(2)}s`);
      meteor.style.setProperty('--meteor-tail', `${tailLen.toFixed(0)}px`);

      fragment.appendChild(meteor);
    }

    container.appendChild(fragment);
  })();

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const supportsHoverMagnify = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // =========================================================
  // TOP DOCK (MAGIC UI SPRING MAGNIFICATION, IDLE-SLEEPING)
  // =========================================================
  const topDockController = (() => {
    const dock = elements.topDock;
    if (!dock) return null;

    const items = Array.from(dock.querySelectorAll('.dock-item'));
    if (!items.length) return null;

    const BASE_SIZE = 40;
    const MAG_SIZE = 56;
    const DISTANCE = 130;
    const sizes = items.map(() => BASE_SIZE);
    let mouseX = Infinity;
    let isActive = false;

    if (supportsHoverMagnify && !prefersReducedMotion) {
      dock.addEventListener(
        'pointermove',
        (e) => {
          mouseX = e.clientX;
          isActive = true;
        },
        { passive: true }
      );
      dock.addEventListener('pointerleave', () => {
        mouseX = Infinity;
        isActive = true;
      });
    }

    function step(dt) {
      if (!supportsHoverMagnify || prefersReducedMotion || !isActive) return;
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

      if (!Number.isFinite(mouseX) && !anyMoving) {
        isActive = false;
      }
    }

    return { step };
  })();

  // =========================================================
  // CUSTOM CURSOR (INSTANT 1:1 POINTER TRACKING, MAGIC UI LOOK)
  // =========================================================
  const smoothCursorController = (() => {
    const cursorEl = elements.smoothCursor;
    if (!cursorEl) return null;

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

    return null;
  })();

  let marqueeLeftPeriod = 0;
  let marqueeRightPeriod = 0;
  let cachedVh = window.innerHeight || 900;
  let cachedMaxScroll = 0;
  let cachedHeroHeight = 860;
  let cachedFooterTop = 0;
  let cachedFooterHeight = 320;
  let lastRenderedScroll = -1;

  function measureLayout() {
    cachedVh = window.innerHeight || 900;
    cachedMaxScroll = Math.max(0, document.documentElement.scrollHeight - cachedVh);
    if (elements.heroSection) {
      cachedHeroHeight = Math.max(1, elements.heroSection.offsetHeight);
    }
    if (elements.footerMonument) {
      cachedFooterTop = elements.footerMonument.offsetTop;
      cachedFooterHeight = Math.max(1, elements.footerMonument.offsetHeight);
    }
    marqueeLeftPeriod = elements.marqueeLeft?.firstElementChild?.getBoundingClientRect().width || 0;
    marqueeRightPeriod = elements.marqueeRight?.firstElementChild?.getBoundingClientRect().width || 0;
  }

  measureLayout();
  window.addEventListener('load', measureLayout);
  window.addEventListener('resize', measureLayout, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measureLayout);
  }

  function updateMarquee(scrollY, nowMs) {
    const progress = scrollY * 0.22 + (prefersReducedMotion ? 0 : nowMs * 0.032);
    if (elements.marqueeLeft && marqueeLeftPeriod > 0) {
      const offset = ((progress % marqueeLeftPeriod) + marqueeLeftPeriod) % marqueeLeftPeriod;
      elements.marqueeLeft.style.transform = `translate3d(${-offset}px, 0, 0)`;
    }
    if (elements.marqueeRight && marqueeRightPeriod > 0) {
      const offset = ((progress % marqueeRightPeriod) + marqueeRightPeriod) % marqueeRightPeriod;
      elements.marqueeRight.style.transform = `translate3d(${offset - marqueeRightPeriod}px, 0, 0)`;
    }
  }

  function updateProgressiveBlur(scrollY) {
    if (elements.progressiveBlurTop) {
      const topOpacity = clamp(scrollY / 80, 0, 1);
      elements.progressiveBlurTop.style.opacity = topOpacity.toFixed(3);
    }
    if (elements.progressiveBlurBottom) {
      const remaining = Math.max(0, cachedMaxScroll - scrollY);
      const bottomOpacity = cachedMaxScroll > 80 ? clamp(remaining / 140, 0, 1) : 0;
      elements.progressiveBlurBottom.style.opacity = bottomOpacity.toFixed(3);
    }
  }

  function updateFooterMonument(scrollY) {
    if (!elements.footerMonument || !elements.footerWordmark) return;
    const rectTop = cachedFooterTop - scrollY;
    const p = clamp((cachedVh - rectTop) / Math.max(1, cachedFooterHeight * 0.78), 0, 1);
    elements.footerWordmark.style.transform = `translate3d(0, ${lerp(18, 0, p)}px, 0) scaleX(0.82)`;
    elements.footerWordmark.style.opacity = `${lerp(0.45, 1.0, p)}`;
  }

  function tick(now) {
    const dt = clamp((now - lastFrameTime) / 1000, 0.001, 0.05);
    lastFrameTime = now;

    currentScroll = window.scrollY;
    const delta = currentScroll - smoothScroll;
    const alpha = 1 - Math.exp(-5.6 * dt);
    smoothScroll = Math.abs(delta) < 0.2 ? currentScroll : smoothScroll + delta * alpha;

    if (Math.abs(smoothScroll - lastRenderedScroll) > 0.05) {
      lastRenderedScroll = smoothScroll;
      if (smoothScroll <= cachedHeroHeight + 120) {
        updateHeroStage(smoothScroll);
      }
      updateProgressiveBlur(smoothScroll);
      if (smoothScroll + cachedVh >= cachedFooterTop - 80) {
        updateFooterMonument(smoothScroll);
      }
    }

    if (topDockController) topDockController.step(dt);
    updateMarquee(smoothScroll, now);
    if (footerDitherController) footerDitherController.step(now);

    requestAnimationFrame(tick);
  }

  // =========================================================
  // FOOTER BAYER DITHER HORIZON (MAGIC UI STYLE, IDLE-PAUSED)
  // =========================================================
  const footerDitherController = (() => {
    const canvas = elements.footerDitherCanvas;
    const footer = elements.footerMonument;
    if (!canvas || !footer) return null;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return null;

    // 4x4 ordered Bayer threshold matrix (normalized 0..1)
    const BAYER = [
      0, 8, 2, 10,
      12, 4, 14, 6,
      3, 11, 1, 9,
      15, 7, 13, 5
    ].map((v) => (v + 0.5) / 16);

    // Prepacked ABGR little-endian Uint32 palette: transparent -> deep indigo -> cobalt -> azure -> ice white
    const PALETTE = [
      [8, 8, 8, 0],
      [20, 44, 102, 128],
      [37, 99, 235, 190],
      [96, 165, 250, 224],
      [226, 232, 240, 240]
    ].map(([r, g, b, a]) => ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255));

    const DOT_SIZE = 3;
    const FRAME_MS = 1000 / 24;
    let cols = 0;
    let rows = 0;
    let imgData = null;
    let pixels32 = null;
    let isVisible = false;
    let lastDraw = 0;
    let hasRenderedStatic = false;
    let ptrX = -1;
    let ptrY = -1;
    let ptrOn = 0;

    function resize() {
      const w = footer.clientWidth || window.innerWidth || 900;
      const h = footer.clientHeight || 320;
      cols = Math.max(40, Math.round(w / DOT_SIZE));
      rows = Math.max(24, Math.round(h / DOT_SIZE));
      canvas.width = cols;
      canvas.height = rows;
      imgData = ctx.createImageData(cols, rows);
      pixels32 = new Uint32Array(imgData.data.buffer);
      hasRenderedStatic = false;
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    footer.addEventListener(
      'pointermove',
      (e) => {
        const rect = footer.getBoundingClientRect();
        ptrX = (e.clientX - rect.left) / Math.max(1, rect.width);
        ptrY = (e.clientY - rect.top) / Math.max(1, rect.height);
        ptrOn = 1;
      },
      { passive: true }
    );
    footer.addEventListener('pointerleave', () => {
      ptrOn = 0;
    });

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          isVisible = entry.isIntersecting;
        }
      },
      { rootMargin: '120px' }
    );
    io.observe(footer);

    function renderFrame(t) {
      if (!pixels32 || cols <= 0 || rows <= 0) return;
      const aspectX = cols / Math.max(1, rows);
      const maxLevel = PALETTE.length - 1;

      for (let y = 0; y < rows; y++) {
        // Flip vertical axis so horizon rises from the bottom edge
        const vNorm = (rows - 1 - y) / Math.max(1, rows - 1);
        const bRow = (y & 3) << 2;

        for (let x = 0; x < cols; x++) {
          const uNorm = x / Math.max(1, cols - 1);
          const dx = (uNorm - 0.5) * aspectX * 1.1;
          const dy = vNorm + 0.14;
          const rim = Math.hypot(dx, dy);

          // Procedural horizon sun + drifting haze waves
          const sun = Math.exp(-3.2 * Math.max(rim - 0.34, 0)) * 0.85;
          const drift = Math.sin(uNorm * 7.5 + t * 0.38) * 0.28 + Math.cos(uNorm * 13.0 - t * 0.25) * 0.14;
          const band = 0.5 + 0.5 * Math.sin(Math.log(1 + 7 * vNorm) * 7.5 - t * 0.65 + drift);
          const haze = Math.max(0, band - 0.15) * Math.exp(-2.1 * vNorm) * 0.56;
          const ground = Math.exp(-vNorm * 7.5) * 0.42;
          const sideFade = clamp(uNorm * 5, 0, 1) * clamp((1 - uNorm) * 5, 0, 1);

          let field = (sun * (1 + haze * 0.8) + haze * 0.45 + ground) * sideFade;

          if (ptrOn) {
            const px = (uNorm - ptrX) * aspectX;
            const py = (y / Math.max(1, rows - 1)) - ptrY;
            field += Math.exp(-(px * px + py * py) * 26) * 0.42;
          }

          const scaled = clamp(field, 0, 1) * maxLevel;
          const threshold = BAYER[bRow | (x & 3)];
          const idx = Math.min(maxLevel, Math.floor(scaled + threshold));
          pixels32[y * cols + x] = PALETTE[idx];
        }
      }

      ctx.putImageData(imgData, 0, 0);
    }

    function step(nowMs) {
      if (!isVisible) return;
      if (prefersReducedMotion) {
        if (!hasRenderedStatic) {
          renderFrame(0);
          hasRenderedStatic = true;
        }
        return;
      }
      if (nowMs - lastDraw < FRAME_MS) return;
      lastDraw = nowMs;
      renderFrame(nowMs * 0.001);
    }

    return { step };
  })();

  requestAnimationFrame(tick);
})();

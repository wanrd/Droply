(() => {
  const clamp = (val, min = 0, max = 1) => Math.min(max, Math.max(min, val));
  const lerp = (start, end, t) => start + (end - start) * t;
  const smootherstep = (x) => x * x * x * (x * (x * 6 - 15) + 10);

  const elements = {
    heroSection: document.getElementById('hero'),
    heroColorCanvas: document.getElementById('heroColorCanvas'),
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
    footerWordmark: document.getElementById('footerWordmark')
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

    if (elements.heroWordmark) {
      elements.heroWordmark.style.letterSpacing = `${lerp(-0.04, 0.04, ease).toFixed(3)}em`;
    }

    if (elements.heroBottomBar) {
      elements.heroBottomBar.style.transform = `translate3d(0, ${lerp(0, -18, ease).toFixed(1)}px, 0)`;
      elements.heroBottomBar.style.opacity = `${clamp(1 - ease * 0.9, 0.1, 1).toFixed(3)}`;
    }
  }

  // =========================================================
  // HERO LIVELY BLUE & WHITE WANDERING LUMINOUS FIELD
  // =========================================================
  const heroColorField = (() => {
    const canvas = elements.heroColorCanvas;
    const section = elements.heroSection;
    if (!canvas || !section) return null;

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    let width = 0;
    let height = 0;
    const look = { x: 0, y: 0, tx: 0, ty: 0 };

    // Shades of blue + luminous ice/white orbs with broad Gaussian diffusion
    const orbs = [
      {
        fx: 0.44,
        fy: 0.34,
        px: 0.3,
        py: 1.1,
        pulseFreq: 1.35,
        radiusFactor: 0.56,
        rgb: [22, 92, 255], // deep cobalt blue
        alpha: 0.48
      },
      {
        fx: 0.36,
        fy: 0.48,
        px: 2.1,
        py: 0.4,
        pulseFreq: 1.75,
        radiusFactor: 0.50,
        rgb: [72, 174, 255], // electric azure blue
        alpha: 0.40
      },
      {
        fx: 0.52,
        fy: 0.39,
        px: 4.2,
        py: 2.6,
        pulseFreq: 1.55,
        radiusFactor: 0.46,
        rgb: [196, 226, 255], // cool ice-white tint
        alpha: 0.26
      },
      {
        fx: 0.62,
        fy: 0.46,
        px: 1.4,
        py: 3.9,
        pulseFreq: 2.05,
        radiusFactor: 0.36,
        rgb: [255, 255, 255], // pure soft white light
        alpha: 0.22
      }
    ];

    section.addEventListener('pointermove', (e) => {
      const rect = section.getBoundingClientRect();
      look.tx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 140;
      look.ty = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 90;
    });

    section.addEventListener('pointerleave', () => {
      look.tx = 0;
      look.ty = 0;
    });

    function resize() {
      const rect = section.getBoundingClientRect();
      width = Math.max(320, Math.round(rect.width));
      height = Math.max(320, Math.round(rect.height));
      canvas.width = Math.round(width * 0.5);
      canvas.height = Math.round(height * 0.5);
      ctx.setTransform(0.5, 0, 0, 0.5, 0, 0);
    }

    resize();
    window.addEventListener('resize', resize);

    function step(timeSec, dt) {
      if (width <= 0 || height <= 0) return;
      look.x += (look.tx - look.x) * clamp(dt * 4, 0, 1);
      look.y += (look.ty - look.y) * clamp(dt * 4, 0, 1);

      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, width, height);

      ctx.globalCompositeOperation = 'lighter';
      const baseDim = Math.max(width, height);

      for (let i = 0; i < orbs.length; i++) {
        const o = orbs[i];
        const wanderX = Math.sin(timeSec * o.fx + o.px) * 0.36 + Math.cos(timeSec * 0.29 + i) * 0.08;
        const wanderY = Math.cos(timeSec * o.fy + o.py) * 0.22 + Math.sin(timeSec * 0.33 + i) * 0.05;
        const cx = width * (0.5 + wanderX) + look.x * (0.45 + i * 0.16);
        const cy = height * (0.40 + wanderY) + look.y * (0.35 + i * 0.12);

        const breath = 1 + 0.15 * Math.sin(timeSec * o.pulseFreq + o.px);
        const r = baseDim * o.radiusFactor * breath;

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        const [red, green, blue] = o.rgb;
        const stops = 10;
        for (let s = 0; s <= stops; s++) {
          const t = s / stops;
          // Smooth Gaussian decay avoids visible gradient inflection rings
          const weight = s === stops ? 0 : Math.exp(-t * t * 4.4);
          grad.addColorStop(t, `rgba(${red}, ${green}, ${blue}, ${(o.alpha * weight).toFixed(4)})`);
        }

        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }
    }

    return { step };
  })();

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const supportsHoverMagnify = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // =========================================================
  // TOP DOCK (MAGIC UI SPRING MAGNIFICATION)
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

    if (supportsHoverMagnify && !prefersReducedMotion) {
      dock.addEventListener('pointermove', (e) => {
        mouseX = e.clientX;
      });
      dock.addEventListener('pointerleave', () => {
        mouseX = Infinity;
      });
    }

    function step(dt) {
      if (!supportsHoverMagnify || prefersReducedMotion) return;
      const lerpRate = clamp(dt * 16, 0, 1);
      for (let i = 0; i < items.length; i++) {
        const el = items[i];
        let target = BASE_SIZE;
        if (Number.isFinite(mouseX)) {
          const rect = el.getBoundingClientRect();
          const centerX = rect.left + rect.width * 0.5;
          const dist = Math.abs(mouseX - centerX);
          if (dist < DISTANCE) {
            const weight = 0.5 + 0.5 * Math.cos((Math.PI * dist) / DISTANCE);
            target = lerp(BASE_SIZE, MAG_SIZE, weight);
          }
        }
        sizes[i] += (target - sizes[i]) * lerpRate;
        const px = `${sizes[i].toFixed(2)}px`;
        el.style.width = px;
        el.style.height = px;
      }
    }

    return { step };
  })();

  // =========================================================
  // SMOOTH CURSOR (MAGIC UI SPRING PHYSICS & ROTATION)
  // =========================================================
  const smoothCursorController = (() => {
    const cursorEl = elements.smoothCursor;
    if (!cursorEl) return null;

    const desktopPointerQuery = window.matchMedia('(any-hover: hover) and (any-pointer: fine)');

    function createSpring(initial, config) {
      return {
        value: initial,
        target: initial,
        velocity: 0,
        stiffness: config.stiffness,
        damping: config.damping,
        mass: config.mass || 1
      };
    }

    function stepSpring(spring, dt) {
      const substeps = Math.max(1, Math.ceil(dt / 0.008));
      const h = dt / substeps;
      for (let s = 0; s < substeps; s++) {
        const force = -spring.stiffness * (spring.value - spring.target) - spring.damping * spring.velocity;
        spring.velocity += (force / spring.mass) * h;
        spring.value += spring.velocity * h;
      }
      if (
        Math.abs(spring.value - spring.target) < 0.001 &&
        Math.abs(spring.velocity) < 0.001
      ) {
        spring.value = spring.target;
        spring.velocity = 0;
      }
    }

    const posX = createSpring(0, { damping: 45, stiffness: 400, mass: 1 });
    const posY = createSpring(0, { damping: 45, stiffness: 400, mass: 1 });
    const rotation = createSpring(0, { damping: 60, stiffness: 300, mass: 1 });
    const scale = createSpring(1, { damping: 35, stiffness: 500, mass: 1 });

    let isEnabled = false;
    let isVisible = false;
    let hasMovedOnce = false;
    let lastMousePos = { x: 0, y: 0 };
    let lastUpdateTime = performance.now();
    let previousAngle = 0;
    let accumulatedRotation = 0;
    let scaleTimeout = null;

    function syncEnabled() {
      const nextEnabled = desktopPointerQuery.matches && !prefersReducedMotion;
      if (nextEnabled === isEnabled) return;
      isEnabled = nextEnabled;
      document.documentElement.classList.toggle('has-smooth-cursor', isEnabled);
      if (!isEnabled) {
        isVisible = false;
        hasMovedOnce = false;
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

        const now = performance.now();
        const currentPos = { x: e.clientX, y: e.clientY };

        if (!hasMovedOnce) {
          posX.value = currentPos.x;
          posX.target = currentPos.x;
          posY.value = currentPos.y;
          posY.target = currentPos.y;
          lastMousePos = currentPos;
          lastUpdateTime = now;
          hasMovedOnce = true;
        } else {
          const deltaTime = now - lastUpdateTime;
          if (deltaTime > 0) {
            const vx = (currentPos.x - lastMousePos.x) / deltaTime;
            const vy = (currentPos.y - lastMousePos.y) / deltaTime;
            const speed = Math.hypot(vx, vy);

            if (speed > 0.1) {
              const currentAngle = Math.atan2(vy, vx) * (180 / Math.PI) + 90;
              let angleDiff = currentAngle - previousAngle;
              if (angleDiff > 180) angleDiff -= 360;
              if (angleDiff < -180) angleDiff += 360;
              accumulatedRotation += angleDiff;
              rotation.target = accumulatedRotation;
              previousAngle = currentAngle;

              scale.target = 0.95;
              if (scaleTimeout !== null) clearTimeout(scaleTimeout);
              scaleTimeout = setTimeout(() => {
                scale.target = 1;
              }, 150);
            }
          }
          lastMousePos = currentPos;
          lastUpdateTime = now;
          posX.target = currentPos.x;
          posY.target = currentPos.y;
        }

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

    function step(dt) {
      if (!isEnabled || !hasMovedOnce) return;
      stepSpring(posX, dt);
      stepSpring(posY, dt);
      stepSpring(rotation, dt);
      stepSpring(scale, dt);
      cursorEl.style.transform = `translate3d(${posX.value.toFixed(2)}px, ${posY.value.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${rotation.value.toFixed(2)}deg) scale(${scale.value.toFixed(4)})`;
    }

    return { step };
  })();
  let marqueeLeftPeriod = 0;
  let marqueeRightPeriod = 0;

  function measureMarqueePeriods() {
    marqueeLeftPeriod = elements.marqueeLeft?.firstElementChild?.getBoundingClientRect().width || 0;
    marqueeRightPeriod = elements.marqueeRight?.firstElementChild?.getBoundingClientRect().width || 0;
  }

  measureMarqueePeriods();
  window.addEventListener('load', measureMarqueePeriods);
  window.addEventListener('resize', measureMarqueePeriods);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measureMarqueePeriods);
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
      const vh = window.innerHeight || 900;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
      const remaining = Math.max(0, maxScroll - scrollY);
      const bottomOpacity = maxScroll > 80 ? clamp(remaining / 140, 0, 1) : 0;
      elements.progressiveBlurBottom.style.opacity = bottomOpacity.toFixed(3);
    }
  }

  function updateFooterMonument() {
    if (!elements.footerMonument || !elements.footerWordmark) return;
    const vh = window.innerHeight || 900;
    const rect = elements.footerMonument.getBoundingClientRect();
    const p = clamp((vh - rect.top) / Math.max(1, rect.height * 0.78), 0, 1);
    elements.footerWordmark.style.transform = `translate3d(0, ${lerp(18, 0, p)}px, 0) scaleX(0.82)`;
    elements.footerWordmark.style.opacity = `${lerp(0.45, 1.0, p)}`;
  }

  function tick(now) {
    const dt = clamp((now - lastFrameTime) / 1000, 0.001, 0.05);
    lastFrameTime = now;

    currentScroll = window.scrollY;
    const delta = currentScroll - smoothScroll;
    // Slower, gentler scroll damping for calmer animation
    const alpha = 1 - Math.exp(-4.2 * dt);
    smoothScroll = Math.abs(delta) < 0.15 ? currentScroll : smoothScroll + delta * alpha;

    updateHeroStage(smoothScroll);
    if (heroColorField) heroColorField.step(now * 0.001, dt);
    if (topDockController) topDockController.step(dt);
    if (smoothCursorController) smoothCursorController.step(dt);
    updateProgressiveBlur(smoothScroll);
    updateMarquee(smoothScroll, now);
    updateFooterMonument();

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();

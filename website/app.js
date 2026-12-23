(() => {
  const clamp = (val, min = 0, max = 1) => Math.min(max, Math.max(min, val));
  const lerp = (start, end, t) => start + (end - start) * t;

  const elements = {
    siteMeteors: document.getElementById('siteMeteors'),
    topDock: document.getElementById('topDock'),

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
    { threshold: 0.04 }
  );
  document.querySelectorAll('[data-reveal]').forEach((el) => revealObserver.observe(el));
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

  const play = document.querySelector('#play');
  const progress = document.querySelector('progress');
  const percent = document.querySelector('#percent');
  const pulse = document.querySelector('.wire span');
  play.addEventListener('click', () => {
    const start = performance.now();
    play.disabled = true;
    play.textContent = 'Идёт передача…';
    function update(now) {
      const t = reducedMotion.matches ? 1 : clamp((now - start) / 3200);
      progress.value = Math.floor(t * 100);
      pulse.style.left = percent.textContent = progress.value + '%';
      if (t < 1) requestAnimationFrame(update);
      else {
        play.textContent = 'Повторить пример';
        play.disabled = false;
      }
    }
    requestAnimationFrame(update);
  });

  // Two bundles of light carry packets along the same paths in opposite directions.
  const canvas = document.querySelector('#stream');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let w, h, frame = 0, visible = false, previous = -100;
  const colors = ['255,63,75', '103,97,255'];
  function draw(time) {
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    const mobile = w < 770;
    const t = time / 1000;
    const center = h * (mobile ? .85 : .83);
    for (let side = 0; side < 2; side++) {
      ctx.save();
      if (side) { ctx.translate(w,0); ctx.scale(-1,1); }
      const color = colors[side];
      const phase = t * .38 + side * 2;
      const rise = h * (mobile ? .24 : .54);
      const start = center - rise * (.92 + .12 * Math.sin(phase));
      const glow = ctx.createRadialGradient(0,start,0,0,start,.43*w);
      glow.addColorStop(0,'rgba('+color+',.22)');
      glow.addColorStop(1,'rgba('+color+',0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0,0,w,h);
      const ramp = ctx.createLinearGradient(0,0,w*.78,0);
      ramp.addColorStop(0,side ? '#2884ff' : '#ff4128');
      ramp.addColorStop(.38,side ? '#764eff' : '#ff1952');
      ramp.addColorStop(.64,side ? '#ae54ff' : '#fc348b');
      ramp.addColorStop(1,'rgba('+color+',0)');
      ctx.strokeStyle = ramp;
      // The control points fan apart at the edges and cross below the wordmark.
      function point(x, f) {
        const a = 1-x;
        return a*a*a*(start + rise*f*.57) +
          3*a*a*x*(center + rise*(.09 - f*.9 + .09*Math.cos(phase))) +
          3*a*x*x*(center + rise*(f*.64 + .14*Math.sin(phase))) +
          x*x*x*(center + rise*(.18 + f*.66));
      }
      const count = mobile ? 52 : 88;
      for (let i=0; i<count; i++) {
        const f = i/count - .5;
        ctx.globalAlpha = .05 + .28 * Math.pow(Math.cos(f*3.14), 12);
        ctx.lineWidth = i%7 ? .65 : 1.25;
        ctx.beginPath();
        for (let k=0;k<=90;k++) {
          const x = k/90;
          ctx.lineTo(x*w*.78, point(x,f));
        }
        ctx.stroke();
        const x = (i*.618 + t*(.07 + (i%6)*.008))%1;
        ctx.globalAlpha = Math.pow(1-x,1.3)*.95;
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(x*w*.78,point(x,f), i%7 ? .7 : 1.5, 0,Math.PI*2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  function tick(now) {
    if (now - previous >= 32) { draw(now); previous = now; }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden) return;
    if (reducedMotion.matches) draw(0);
    else frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(() => {
    const ratio = Math.min(2, devicePixelRatio);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    draw(0);
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);
  document.addEventListener('visibilitychange',sync);
  reducedMotion.addEventListener('change',sync);
})();

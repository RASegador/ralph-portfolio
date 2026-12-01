/* ============================================================
   Drifting white dust behind the whole site.
   Near specks are bigger, brighter and faster; far ones are faint.
   They wander, twinkle, drift a little with scrolling, and ease
   away from the mouse. Tweak the numbers in SETTINGS to taste.
   ============================================================ */
(() => {
  const canvas = document.getElementById("dust");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const SETTINGS = {
    density: 1 / 6000,     // specks per square pixel of screen
    max: 240,              // upper limit on big screens
    min: 70,               // lower limit on phones
    speed: 1,              // overall drift speed
    brightness: 1,         // overall opacity
  };

  // soft round glow, drawn once and reused for every speck
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  const sctx = sprite.getContext("2d");
  const g = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.22, "rgba(255,255,255,.95)");
  g.addColorStop(0.5, "rgba(255,255,255,.3)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  sctx.fillStyle = g;
  sctx.fillRect(0, 0, 64, 64);

  let W = 0, H = 0, parts = [];
  const rand = (a, b) => a + Math.random() * (b - a);

  const make = () => {
    const z = Math.pow(Math.random(), 1.6);          // depth: most specks are far away
    return {
      x: rand(0, W), y: rand(0, H), z,
      size: 3 + z * 9,                              // glow diameter in px
      alpha: Math.min(1, (0.45 + z * 0.55) * SETTINGS.brightness),
      speed: (7 + z * 22) * SETTINGS.speed,          // px per second
      angle: rand(0, Math.PI * 2),
      phase: rand(0, Math.PI * 2),
      twinkle: rand(0.6, 1.8),
      px: 0, py: 0,                                 // push from the mouse
    };
  };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const target = Math.round(Math.max(SETTINGS.min, Math.min(SETTINGS.max, W * H * SETTINGS.density)));
    while (parts.length < target) parts.push(make());
    parts.length = target;
  };

  const draw = (t) => {
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      const tw = 0.7 + 0.3 * Math.sin(t * p.twinkle + p.phase);
      ctx.globalAlpha = p.alpha * tw;
      const s = p.size * (0.85 + 0.15 * tw);
      ctx.drawImage(sprite, p.x + p.px - s / 2, p.y + p.py - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  };

  resize();
  window.addEventListener("resize", resize);

  if (reduceMotion) {                 // a still field of dust, no movement
    draw(0);
    window.addEventListener("resize", () => draw(0));
    return;
  }

  // mouse: specks ease away from the pointer (desktop only)
  let mx = -9999, my = -9999;
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") { mx = e.clientX; my = e.clientY; }
  }, { passive: true });
  document.addEventListener("pointerleave", () => { mx = my = -9999; });

  let lastScroll = window.scrollY;
  let last = performance.now();

  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    // scrolling nudges the dust, nearer specks more (parallax)
    const sc = window.scrollY;
    const dScroll = sc - lastScroll;
    lastScroll = sc;

    for (const p of parts) {
      p.angle += rand(-1, 1) * 0.9 * dt;           // gentle wandering
      p.x += Math.cos(p.angle) * p.speed * dt;
      p.y += Math.sin(p.angle) * p.speed * dt - (4 + p.z * 6) * dt - dScroll * p.z * 0.18;

      // ease away from the mouse
      const dx = p.x - mx, dy = p.y - my;
      const d2 = dx * dx + dy * dy;
      const R = 140;
      if (d2 < R * R) {
        const d = Math.sqrt(d2) || 1;
        const f = (1 - d / R) * 38 * (0.4 + p.z);
        p.px += ((dx / d) * f - p.px) * 0.12;
        p.py += ((dy / d) * f - p.py) * 0.12;
      } else {
        p.px *= 0.94;
        p.py *= 0.94;
      }

      // wrap around the screen edges
      const m = 12;
      if (p.x < -m) p.x = W + m; else if (p.x > W + m) p.x = -m;
      if (p.y < -m) p.y = H + m; else if (p.y > H + m) p.y = -m;
    }

    draw(now / 1000);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();

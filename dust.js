/* ============================================================
   Particle lights behind the whole site, in RAS blue.
   Four layers, back to front:
     1. bokeh   – a few huge, very soft blue glows drifting slowly
     2. stars   – tiny white/ice points that twinkle
     3. motes   – glowing blue lights rising gently; near the mouse
                  they brighten, ease away and link up like a
                  constellation
     4. sparks  – a short trail of light behind the mouse, and an
                  occasional shooting star
   Each layer moves at its own speed when you scroll (depth).
   Tweak the numbers in SETTINGS to taste.
   ============================================================ */
(() => {
  const canvas = document.getElementById("dust");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const SETTINGS = {
    stars: 1 / 5200,       // stars per square pixel
    motes: 1 / 22000,      // rising lights per square pixel
    bokeh: 7,              // big soft glows
    linkRadius: 170,       // how close to the mouse lights start linking up
    shootingEvery: [5, 11],// seconds between shooting stars (min, max)
    brightness: 1,
  };

  const COLORS = {
    star: ["255,255,255", "214,228,255", "180,206,255"],
    mote: ["37,119,255", "106,163,255", "150,195,255", "90,200,255"],
    bokeh: ["37,119,255", "60,90,220", "20,70,190"],
  };

  // one soft round glow, drawn once and tinted per colour
  const sprites = {};
  const sprite = (rgb, hard = 0.22) => {
    const key = rgb + hard;
    if (sprites[key]) return sprites[key];
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const s = c.getContext("2d");
    const g = s.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, `rgba(255,255,255,1)`);
    g.addColorStop(hard * 0.6, `rgba(${rgb},1)`);
    g.addColorStop(0.5, `rgba(${rgb},.28)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    s.fillStyle = g;
    s.fillRect(0, 0, 64, 64);
    return (sprites[key] = c);
  };
  const bokehSprite = (rgb) => {
    const key = "b" + rgb;
    if (sprites[key]) return sprites[key];
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const s = c.getContext("2d");
    const g = s.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `rgba(${rgb},.55)`);
    g.addColorStop(0.45, `rgba(${rgb},.18)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    s.fillStyle = g;
    s.fillRect(0, 0, 128, 128);
    return (sprites[key] = c);
  };

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];

  let W = 0, H = 0, dpr = 1;
  let stars = [], motes = [], bokeh = [], sparks = [], shooters = [];
  let scrollY = window.scrollY, mouse = { x: -9999, y: -9999, active: false, lx: 0, ly: 0 };

  const makeStar = () => {
    const z = Math.pow(Math.random(), 2);
    return {
      x: rand(0, W), y: rand(0, H), z,
      r: 0.5 + z * 1.6,
      a: (0.25 + z * 0.75) * SETTINGS.brightness,
      tw: rand(0.5, 2.2), ph: rand(0, 6.28),
      rgb: pick(COLORS.star),
      depth: 0.03 + z * 0.08,
    };
  };
  const makeMote = (anywhere = true) => {
    const z = Math.pow(Math.random(), 1.4);
    return {
      x: rand(0, W), y: anywhere ? rand(0, H) : H + 20, z,
      size: 5 + z * 16,
      a: (0.35 + z * 0.55) * SETTINGS.brightness,
      vy: -(6 + z * 18),                       // rises, px per second
      sway: rand(8, 26), swaySpeed: rand(0.15, 0.5), ph: rand(0, 6.28),
      rgb: pick(COLORS.mote),
      depth: 0.12 + z * 0.22,
      px: 0, py: 0, glow: 0,
    };
  };
  const makeBokeh = () => ({
    x: rand(0, W), y: rand(0, H),
    size: rand(220, 520),
    a: rand(0.18, 0.4) * SETTINGS.brightness,
    vx: rand(-6, 6), vy: rand(-4, 4),
    ph: rand(0, 6.28), pulse: rand(0.08, 0.2),
    rgb: pick(COLORS.bokeh),
    depth: rand(0.3, 0.5),
  });

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const area = W * H;
    const nStars = Math.round(Math.max(60, Math.min(320, area * SETTINGS.stars)));
    const nMotes = Math.round(Math.max(18, Math.min(70, area * SETTINGS.motes)));
    const nBokeh = W < 760 ? Math.ceil(SETTINGS.bokeh / 2) : SETTINGS.bokeh;
    while (stars.length < nStars) stars.push(makeStar());
    stars.length = nStars;
    while (motes.length < nMotes) motes.push(makeMote());
    motes.length = nMotes;
    while (bokeh.length < nBokeh) bokeh.push(makeBokeh());
    bokeh.length = nBokeh;
  };

  // wrap a position into the screen, shifted by scroll for depth
  const wrap = (v, size, pad) => {
    const span = size + pad * 2;
    return ((((v + pad) % span) + span) % span) - pad;
  };

  let nextShoot = rand(...SETTINGS.shootingEvery);
  const spawnShooter = () => {
    const fromLeft = Math.random() < 0.5;
    const speed = rand(900, 1400);
    const ang = fromLeft ? rand(0.25, 0.5) : Math.PI - rand(0.25, 0.5);
    shooters.push({
      x: fromLeft ? rand(-50, W * 0.4) : rand(W * 0.6, W + 50),
      y: rand(-20, H * 0.35),
      vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
      life: 0, max: rand(0.7, 1.1), len: rand(120, 220),
    });
  };

  const draw = (t, dt) => {
    ctx.clearRect(0, 0, W, H);
    const sy = scrollY;

    // 1. bokeh
    ctx.globalCompositeOperation = "lighter";
    for (const b of bokeh) {
      if (dt) { b.x += b.vx * dt; b.y += b.vy * dt; }
      const x = wrap(b.x, W, b.size / 2);
      const y = wrap(b.y - sy * b.depth, H, b.size / 2);
      ctx.globalAlpha = b.a * (0.75 + 0.25 * Math.sin(t * b.pulse + b.ph));
      ctx.drawImage(bokehSprite(b.rgb), x - b.size / 2, y - b.size / 2, b.size, b.size);
    }

    // 2. stars
    for (const s of stars) {
      const x = s.x, y = wrap(s.y - sy * s.depth, H, 4);
      const tw = 0.55 + 0.45 * Math.sin(t * s.tw + s.ph);
      ctx.globalAlpha = s.a * tw;
      ctx.fillStyle = `rgb(${s.rgb})`;
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, 6.283);
      ctx.fill();
      if (s.z > 0.75 && tw > 0.9) {            // brightest stars get a tiny cross flare
        ctx.globalAlpha = s.a * (tw - 0.9) * 6;
        ctx.fillRect(x - s.r * 4, y - 0.4, s.r * 8, 0.8);
        ctx.fillRect(x - 0.4, y - s.r * 4, 0.8, s.r * 8);
      }
    }

    // 3. motes, pushed by the mouse and linked near it
    const R = SETTINGS.linkRadius;
    const near = [];
    for (const m of motes) {
      if (dt) {
        m.y += m.vy * dt;
        if (m.y < -40) Object.assign(m, makeMote(false), { y: H + 30 + sy * m.depth });
      }
      let x = m.x + Math.sin(t * m.swaySpeed + m.ph) * m.sway;
      let y = wrap(m.y - sy * m.depth, H, 40);
      if (mouse.active) {
        const dx = x - mouse.x, dy = y - mouse.y;
        const d = Math.hypot(dx, dy);
        if (d < R) {
          const f = (1 - d / R);
          m.px += (dx / (d || 1)) * f * 40 * (dt || 0.016) * 6;
          m.py += (dy / (d || 1)) * f * 40 * (dt || 0.016) * 6;
          m.glow = Math.min(1, m.glow + (dt || 0.016) * 4);
        }
      }
      m.px *= 0.94; m.py *= 0.94;
      m.glow *= 0.97;
      x += m.px; y += m.py;
      const s = m.size * (1 + m.glow * 0.6);
      ctx.globalAlpha = Math.min(1, m.a + m.glow * 0.5);
      ctx.drawImage(sprite(m.rgb), x - s / 2, y - s / 2, s, s);
      if (mouse.active && Math.hypot(x - mouse.x, y - mouse.y) < R * 1.25) near.push([x, y]);
    }
    // constellation lines between lights near the mouse, and to the mouse itself
    if (near.length) {
      ctx.globalCompositeOperation = "source-over";
      ctx.lineWidth = 1;
      for (let i = 0; i < near.length; i++) {
        const [ax, ay] = near[i];
        const dm = Math.hypot(ax - mouse.x, ay - mouse.y);
        ctx.strokeStyle = `rgba(106,163,255,${0.5 * (1 - dm / (R * 1.25))})`;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        for (let j = i + 1; j < near.length; j++) {
          const [bx, by] = near[j];
          const d = Math.hypot(ax - bx, ay - by);
          if (d < 150) {
            ctx.strokeStyle = `rgba(150,195,255,${0.35 * (1 - d / 150)})`;
            ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
          }
        }
      }
      ctx.globalCompositeOperation = "lighter";
    }

    // 4a. sparks trailing the mouse
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.life += dt;
      if (p.life > p.max) { sparks.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 30 * dt;
      const k = 1 - p.life / p.max;
      ctx.globalAlpha = k * 0.9;
      const s = p.size * k;
      ctx.drawImage(sprite(p.rgb, 0.4), p.x - s / 2, p.y - s / 2, s, s);
    }

    // 4b. shooting stars
    for (let i = shooters.length - 1; i >= 0; i--) {
      const sh = shooters[i];
      sh.life += dt;
      if (sh.life > sh.max) { shooters.splice(i, 1); continue; }
      sh.x += sh.vx * dt; sh.y += sh.vy * dt;
      const k = Math.sin((sh.life / sh.max) * Math.PI);
      const sp = Math.hypot(sh.vx, sh.vy);
      const tx = sh.x - (sh.vx / sp) * sh.len, ty = sh.y - (sh.vy / sp) * sh.len;
      const g = ctx.createLinearGradient(sh.x, sh.y, tx, ty);
      g.addColorStop(0, `rgba(255,255,255,${0.95 * k})`);
      g.addColorStop(0.25, `rgba(150,195,255,${0.6 * k})`);
      g.addColorStop(1, "rgba(37,119,255,0)");
      ctx.globalAlpha = 1;
      ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.globalAlpha = k;
      ctx.drawImage(sprite("150,195,255", 0.4), sh.x - 7, sh.y - 7, 14, 14);
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  };

  resize();
  window.addEventListener("resize", resize);

  if (reduceMotion) {                  // a still sky, no movement
    draw(0, 0);
    window.addEventListener("resize", () => draw(0, 0));
    return;
  }

  window.addEventListener("scroll", () => { scrollY = window.scrollY; }, { passive: true });

  if (finePointer) {
    window.addEventListener("pointermove", (e) => {
      const moved = Math.hypot(e.clientX - mouse.lx, e.clientY - mouse.ly);
      mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true;
      // a few sparks when the mouse travels
      if (moved > 14 && sparks.length < 60) {
        mouse.lx = e.clientX; mouse.ly = e.clientY;
        sparks.push({
          x: e.clientX + rand(-4, 4), y: e.clientY + rand(-4, 4),
          vx: rand(-25, 25), vy: rand(-40, 5),
          life: 0, max: rand(0.5, 0.9), size: rand(5, 11), rgb: pick(COLORS.mote),
        });
      }
    }, { passive: true });
    document.addEventListener("pointerleave", () => { mouse.active = false; });
  }

  let last = performance.now(), running = true;
  const frame = (now) => {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    nextShoot -= dt;
    if (nextShoot <= 0) { spawnShooter(); nextShoot = rand(...SETTINGS.shootingEvery); }
    draw(now / 1000, dt);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  // rest when the tab is hidden
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) running = false;
    else if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  });
})();

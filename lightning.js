/* ============================================================
   Red lightning from the eyes of the hero photo.
   Hover over Ralph (the person, not the empty space around him):
     1. the eyes charge up with a crimson glow,
     2. arcs discharge from the eyes, branching and flickering,
     3. the longer you stay, the further they reach, until the
        surge runs across the whole page and along its edges.
   Move away and it dies down. On phones, a tap on the photo
   sets off a short surge.
   Drawn on one full-screen canvas with layered strokes (no
   blur filters), and only while something is on screen.
   ============================================================ */
(() => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const SETTINGS = {
    // where the eyes are in img/ralph.webp, as fractions of its width and height
    eyes: [[0.458, 0.1935], [0.569, 0.1874]],
    chargeUp: 0.55,      // how fast it builds while hovering (per second)
    coolDown: 0.9,       // how fast it fades after leaving (per second)
    maxBolts: 26,        // most arcs on screen at once
  };

  const canvas = document.createElement("canvas");
  canvas.className = "bolts";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, dpr = 1;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener("resize", resize);

  const rand = (a, b) => a + Math.random() * (b - a);

  // ---- the person's outline, so only hovering over him counts ----
  let img = null, mask = null, mw = 0, mh = 0;
  const findImg = () => {
    const el = document.querySelector("#heroPortrait img");
    if (el && el !== img) {
      img = el; mask = null;
      const build = () => {
        try {
          mw = 160; mh = Math.round((160 * img.naturalHeight) / img.naturalWidth);
          const c = document.createElement("canvas"); c.width = mw; c.height = mh;
          const cx = c.getContext("2d"); cx.drawImage(img, 0, 0, mw, mh);
          mask = cx.getImageData(0, 0, mw, mh).data;
        } catch (e) { mask = null; }
      };
      if (img.complete && img.naturalWidth) build(); else img.addEventListener("load", build, { once: true });
    }
    return img;
  };
  const overPerson = (x, y) => {
    if (!findImg()) return false;
    const r = img.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return false;
    if (!mask) return true;
    const u = Math.floor(((x - r.left) / r.width) * mw), v = Math.floor(((y - r.top) / r.height) * mh);
    return mask[(v * mw + u) * 4 + 3] > 90;
  };
  const eyePoints = () => {
    if (!findImg()) return [];
    const r = img.getBoundingClientRect();
    if (r.width < 10) return [];
    return SETTINGS.eyes.map(([fx, fy]) => ({ x: r.left + fx * r.width, y: r.top + fy * r.height, s: r.width }));
  };
  // the hero is only "live" at the top of the page, before the wipe begins
  const heroLive = () => window.scrollY < 60 && !document.documentElement.classList.contains("film-on");

  // ---- places the surge can reach: page edges and the corners of things on screen ----
  const targets = () => {
    const pts = [];
    document.querySelectorAll(".hero-card, .nav-pill, .nav-cta, .nav-mark, .hero-ctas a, .hero-stats li, .dock-btn, .brand-card, .hero-role")
      .forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width && r.bottom > 0 && r.top < H) pts.push({ x: r.left, y: r.top }, { x: r.right, y: r.top }, { x: r.left, y: r.bottom }, { x: r.right, y: r.bottom });
      });
    for (let i = 0; i < 10; i++) { pts.push({ x: rand(0, W), y: 0 }, { x: rand(0, W), y: H }, { x: 0, y: rand(0, H) }, { x: W, y: rand(0, H) }); }
    return pts;
  };

  // ---- one bolt: a jagged path by midpoint displacement, with branches ----
  const jag = (x0, y0, x1, y1, rough, depth) => {
    let pts = [[x0, y0], [x1, y1]];
    let off = Math.hypot(x1 - x0, y1 - y0) * rough;
    for (let d = 0; d < depth; d++) {
      const next = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
        const mx = (ax + bx) / 2, my = (ay + by) / 2;
        const nx = -(by - ay), ny = bx - ax, nl = Math.hypot(nx, ny) || 1;
        const k = rand(-off, off);
        next.push([mx + (nx / nl) * k, my + (ny / nl) * k], pts[i + 1]);
      }
      pts = next; off *= 0.52;
    }
    return pts;
  };
  const makeBolt = (x0, y0, x1, y1, width, branchy) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const depth = len > 600 ? 7 : len > 250 ? 6 : 5;
    const main = jag(x0, y0, x1, y1, 0.2, depth);
    const paths = [{ pts: main, w: width }];
    if (branchy) {
      const n = Math.floor(rand(1, 4) + len / 260);
      for (let i = 0; i < n; i++) {
        const at = main[Math.floor(rand(0.15, 0.85) * main.length)];
        const ang = Math.atan2(y1 - y0, x1 - x0) + rand(-1.1, 1.1);
        const bl = len * rand(0.15, 0.4);
        paths.push({ pts: jag(at[0], at[1], at[0] + Math.cos(ang) * bl, at[1] + Math.sin(ang) * bl, 0.25, depth - 2), w: width * 0.45 });
      }
    }
    return { paths, life: 0, max: rand(0.2, 0.5), seed: Math.random() };
  };

  const stroke = (pts, w, color, alpha) => {
    ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  };

  // ---- state ----
  let hovering = false, energy = 0, charge = 0, flash = 0, spawnT = 0;
  let bolts = [], pts = null, ptsAt = 0, running = false, last = 0, touchTimer = 0;

  const draw = (dt, now) => {
    ctx.clearRect(0, 0, W, H);
    const eyes = eyePoints();
    const live = heroLive();
    // build up while hovering (and the hero is still on screen), die down otherwise
    const want = hovering && live;
    energy = want ? Math.min(1, energy + SETTINGS.chargeUp * dt) : Math.max(0, energy - SETTINGS.coolDown * dt);
    charge = want ? Math.min(1, charge + 2.2 * dt) : Math.max(0, charge - 1.6 * dt);
    flash = Math.max(0, flash - 4 * dt);

    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round"; ctx.lineJoin = "round";

    // the page takes on a faint red glow as the surge grows, plus brief flashes
    const glowA = 0.05 * energy + 0.1 * flash;
    if (glowA > 0.003 && eyes.length) {
      const e = eyes[0];
      const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, Math.max(W, H) * (0.4 + energy * 0.8));
      g.addColorStop(0, `rgba(255,40,70,${glowA * 2})`);
      g.addColorStop(1, "rgba(120,0,20,0)");
      ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }

    // new arcs: they start once the eyes are charged, come faster and reach further with energy
    if (live && eyes.length && charge > 0.6 && energy > 0.08) {
      spawnT -= dt;
      if (spawnT <= 0 && bolts.length < SETTINGS.maxBolts) {
        spawnT = 0.22 - 0.19 * energy + rand(0, 0.03);
        if (!pts || now - ptsAt > 500) { pts = targets(); ptsAt = now; }
        const e = eyes[Math.random() < 0.5 ? 0 : 1];
        const reach = 60 + energy * energy * Math.hypot(W, H) * 1.05;
        const near = pts.filter((p) => Math.hypot(p.x - e.x, p.y - e.y) < reach);
        let tx, ty;
        if (near.length && Math.random() < 0.75) { const p = near[Math.floor(Math.random() * near.length)]; tx = p.x; ty = p.y; }
        else { const a = rand(0, Math.PI * 2); tx = e.x + Math.cos(a) * reach * rand(0.5, 1); ty = e.y + Math.sin(a) * reach * rand(0.5, 1); }
        const w = 1.6 + energy * 2.2;
        bolts.push(makeBolt(e.x, e.y, tx, ty, w, true));
        // a strong surge jumps on from where it lands, travelling further across the page
        if (energy > 0.45 && Math.random() < energy * 0.7 && bolts.length < SETTINGS.maxBolts) {
          const a2 = rand(0, Math.PI * 2), d2 = rand(200, 520) * energy;
          bolts.push(makeBolt(tx, ty, Math.min(W, Math.max(0, tx + Math.cos(a2) * d2)), Math.min(H, Math.max(0, ty + Math.sin(a2) * d2)), w * 0.75, true));
        }
        if (energy > 0.55 && Math.random() < 0.35) flash = Math.min(1, flash + 0.6);
        // a strong surge also crawls along the edges of the screen
        if (energy > 0.5 && Math.random() < 0.55 && bolts.length < SETTINGS.maxBolts) {
          const side = Math.floor(rand(0, 4)), L = rand(240, 620);
          const s = side % 2 === 0 ? rand(0, W - L) : rand(0, H - L);
          const b = side === 0 ? makeBolt(s, 2, s + L, 2, 1.3, false)
                  : side === 1 ? makeBolt(W - 2, s, W - 2, s + L, 1.3, false)
                  : side === 2 ? makeBolt(s, H - 2, s + L, H - 2, 1.3, false)
                  :              makeBolt(2, s, 2, s + L, 1.3, false);
          bolts.push(b);
        }
      }
    }

    // draw the arcs: a wide faint glow, a scarlet body and a hot pale core, flickering as they live
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      b.life += dt;
      if (b.life > b.max) { bolts.splice(i, 1); continue; }
      const k = 1 - b.life / b.max;
      const flick = Math.random() < 0.22 ? 0.35 : 1;
      const a = k * flick;
      for (const p of b.paths) {
        stroke(p.pts, p.w * 9, "rgb(200,10,40)", 0.09 * a);
        stroke(p.pts, p.w * 3.2, "rgb(255,35,70)", 0.38 * a);
        stroke(p.pts, p.w, "rgb(255,215,222)", 0.95 * a);
      }
    }

    // the eyes: a crimson glow that charges before anything discharges
    if (charge > 0.01) {
      for (const e of eyes) {
        const pulse = 0.85 + 0.15 * Math.sin(now / 40 + e.x) + (Math.random() < 0.1 ? 0.2 : 0);
        const r = e.s * (0.006 + 0.011 * charge + 0.007 * energy) * pulse;   // small and hot, so the face stays visible
        const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, r * 3.2);
        g.addColorStop(0, `rgba(255,235,238,${0.95 * charge})`);
        g.addColorStop(0.18, `rgba(255,50,80,${0.9 * charge})`);
        g.addColorStop(0.5, `rgba(230,10,45,${0.35 * charge})`);
        g.addColorStop(1, "rgba(150,0,25,0)");
        ctx.globalAlpha = 1; ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(e.x, e.y, r * 3.2, 0, Math.PI * 2); ctx.fill();
        // a thin horizontal flare across each eye
        const fl = ctx.createLinearGradient(e.x - r * 6, e.y, e.x + r * 6, e.y);
        fl.addColorStop(0, "rgba(255,40,70,0)"); fl.addColorStop(0.5, `rgba(255,120,140,${0.55 * charge})`); fl.addColorStop(1, "rgba(255,40,70,0)");
        ctx.fillStyle = fl; ctx.fillRect(e.x - r * 6, e.y - Math.max(1, r * 0.12), r * 12, Math.max(2, r * 0.24));
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  };

  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    draw(dt, now);
    if (hovering || energy > 0 || charge > 0 || bolts.length || flash > 0) requestAnimationFrame(frame);
    else { running = false; ctx.clearRect(0, 0, W, H); }
  };
  const wake = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };

  // mouse: hovering over the person charges it, leaving lets it die down
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const over = heroLive() && overPerson(e.clientX, e.clientY);
    if (over !== hovering) { hovering = over; if (over) wake(); }
  }, { passive: true });
  document.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hovering = false; });   // a finger lifting also "leaves"; ignore that
  // touch: a tap on the person sets off a short surge
  window.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" || !heroLive() || !overPerson(e.clientX, e.clientY)) return;
    hovering = true; wake();
    clearTimeout(touchTimer);
    touchTimer = setTimeout(() => { hovering = false; }, 2200);
  }, { passive: true });
  window.addEventListener("scroll", () => { if (!heroLive()) hovering = false; }, { passive: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { hovering = false; } });
})();

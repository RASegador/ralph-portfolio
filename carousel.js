/* =====================================================================
   "More projects": spinning 3D carousel of website thumbnails.
   Each thumbnail has its own theme (background, toolbar, frame, type).
   Clicking never leaves the page: the front card opens a preview,
   any other card turns the carousel to it.
   ===================================================================== */
(() => {
  const root = document.getElementById("cx");
  if (!root || typeof CONCEPTS === "undefined") return;

  /* one collection of 20: the three featured projects first, then the 17 website concepts */
  const slugOf = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const ITEMS = [
    ...(typeof PROJECTS !== "undefined" ? PROJECTS : []).map((p) => ({
      featured: true, theme: "p-" + slugOf(p.name), name: p.name, category: p.label, image: p.image, full: p.image,
      imagePos: p.imagePos, desc: p.desc, features: p.features, link: p.link || null, private: !!p.private,
      status: p.private ? "Private" : p.link ? "Live" : p.label, tech: p.tech, platforms: p.platforms,
    })),
    ...CONCEPTS.map((c) => ({
      featured: false, theme: c.image.split("/").pop().replace(/\.\w+$/, ""), name: c.name, category: c.category,
      image: c.image, full: c.image.replace("img/concepts/", "img/concepts/full/"), desc: c.desc, features: c.features,
      link: null, private: false, status: c.status || "",
    })),
  ];
  const N = ITEMS.length;
  const STEP = 360 / N;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const idOf = (c) => c.theme;
  const esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));

  /* ---------- small icons for the toolbars ---------- */
  const I = {
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/></svg>',
    cart: '<svg viewBox="0 0 24 24"><path d="M3 4h2l2.4 11h10.2L20 8H6.3"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/></svg>',
    cup: '<svg viewBox="0 0 24 24"><path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z"/><path d="M16 10h2a2.5 2.5 0 0 1 0 5h-2"/><path d="M8 3v3M12 3v3"/></svg>',
    plane: '<svg viewBox="0 0 24 24"><path d="M2 13l20-6-6 14-3-6-6-2Z"/></svg>',
    cal: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
    scissors: '<svg viewBox="0 0 24 24"><circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="M8 8.5 20 18M8 15.5 20 6"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7Z"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7Z"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2Z"/><path d="M4 19V5"/></svg>',
    home: '<svg viewBox="0 0 24 24"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/></svg>',
  };

  /* ---------- one unique toolbar per website ---------- */
  const slug = (c) => c.name.toLowerCase().replace(/[^a-z0-9]+/g, "");
  const TOOLBAR = {
    "flowdesk": (c) => `<i class="tl r"></i><i class="tl y"></i><i class="tl g"></i><span class="url">${I.lock}app.${slug(c)}</span><span class="tabs"><b></b><b></b></span>`,
    "sizzle-salt": () => `<span class="rec">REC</span><span class="ep">${I.play}EP. 24</span><span class="tc">00:12:48</span>`,
    "haven-stays": (c) => `<span class="pill">${I.lock}${slug(c)}</span><span class="dots"><i></i><i></i><i></i></span>`,
    "kape-corner": () => `${I.cup}<span>Menu · Order ahead</span><span class="no">No. 07</span>`,
    "gadget-bay": () => `<span class="sf">${I.search}<em>Search gadgets…</em></span><span class="cart">${I.cart}<b>3</b></span>`,
    "islas-travel": () => `<span class="bp">${I.plane}Boarding</span><span class="gate">Gate 07 · Seat 2A</span>`,
    "northpoint": (c) => `<span class="ico"></span><span class="ttl">${esc(c.name)}</span><span class="wbtn">&#8212;</span><span class="wbtn">&#9633;</span><span class="wbtn x">&#10005;</span>`,
    "mira-santos": () => `<span>Index</span><span>Work</span><span>Info</span><span class="idx">08 — 17</span>`,
    "keystone": () => `<i class="rule"></i><span>Keystone ${I.star} Realty</span><i class="rule"></i>`,
    "snip-style": () => `${I.scissors}<span class="chip">${I.cal}Mon 12</span><span class="chip on">10:30 AM ✓</span>`,
    "daily-ledger": (c) => `<span class="mast">${esc(c.name)}</span><span class="ed"><em>Morning edition</em><em>Read · Listen</em></span>`,
    "pulse-fitness": () => `<span class="live">Live class</span><svg class="ecg" viewBox="0 0 120 20" preserveAspectRatio="none"><path d="M0 10h34l5-8 6 16 5-12 4 4h66"/></svg>`,
    "learnloop": () => `${I.book}<span class="les">Lesson 3 / 8</span><span class="prog"><b></b></span>`,
    "torque-motors": () => `<svg class="tach" viewBox="0 0 60 30"><path d="M5 28a25 25 0 0 1 50 0"/><path class="ndl" d="M30 28 46 12"/></svg><span>RPM ×1000</span><span class="gear">D</span>`,
    "neon-nights": () => `<span class="eq"><i></i><i></i><i></i><i></i><i></i></span><span class="np">Now playing</span>`,
    "bytecraft": (c) => `<span class="pr">~/${slug(c)}</span><span class="cmd">$ deploy --prod</span><span class="cur"></span>`,
    "maison-lune": () => `${I.moon}<span>Maison Lune</span>`,
  };
  // the three featured projects use a plain browser bar showing their real address (or "private")
  const plainBar = (x) => `<i class="tl r"></i><i class="tl y"></i><i class="tl g"></i><span class="url">${x.link ? I.lock + esc(x.link.replace(/^https?:\/\//, "").replace(/\/$/, "")) : I.lock + "private client system"}</span>`;
  const toolbar = (c) => (TOOLBAR[idOf(c)] || plainBar)(c);

  /* ---------- build ---------- */
  root.innerHTML = `
    <div class="cx-viewbar">
    <p class="cx-viewhint">Switch between a 3D carousel and a grid</p>
    <div class="cx-views" role="group" aria-label="How to show the projects">
      <button type="button" class="cx-view on" data-view="carousel" aria-pressed="true"><svg viewBox="0 0 24 24"><rect x="8" y="5" width="8" height="14" rx="1.5"/><path d="M5 7v10M19 7v10M2.5 9v6M21.5 9v6"/></svg>3D carousel</button>
      <button type="button" class="cx-view" data-view="grid" aria-pressed="false"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>Grid</button>
      <i class="cx-view-pill" aria-hidden="true"></i>
    </div>
    </div>
    <div class="cx-mode cx-mode-carousel">
    <div class="cx-stage" tabindex="0" role="region" aria-roledescription="carousel" aria-label="More projects: drag or use the arrow keys to spin">
      <div class="cx-ring">
        ${ITEMS.map((c, i) => `
          <button type="button" class="cv-card v-${idOf(c)}" data-i="${i}" aria-label="${esc(c.name)}, ${esc(c.category)}: open the preview">
            <span class="cv-img"><img src="${c.image}"${c.imagePos ? ` style="object-position:${c.imagePos}"` : ""} alt="" loading="lazy" decoding="async" draggable="false"></span>
            <span class="cv-cap"><strong class="cv-name">${esc(c.name)}</strong><em class="cv-cat">${esc(c.category)}</em></span>
          </button>`).join("")}
      </div>
    </div>

    <div class="cx-info">
      <div class="cx-detail" aria-live="polite">
        <div class="cx-meta"><span class="cx-num"></span><span class="cx-icat"></span><span class="cx-badge"></span></div>
        <h4 class="cx-iname"></h4>
        <p class="cx-idesc"></p>
        <ul class="cx-ifeat"></ul>
        <a class="cx-live cx-live-inline" target="_blank" rel="noopener" hidden>Visit the live site <svg viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8"/></svg></a>
      </div>
      <div class="cx-ctrl">
        <button type="button" class="cx-btn cx-prev" aria-label="Previous project"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
        <button type="button" class="cx-btn cx-play" aria-label="Pause rotation"><svg class="i-pause" viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg><svg class="i-play" viewBox="0 0 24 24"><path d="M8 5v14l11-7Z"/></svg></button>
        <button type="button" class="cx-btn cx-next" aria-label="Next project"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
        <button type="button" class="cx-open">Preview</button>
      </div>
    </div>

    <div class="cx-rail-wrap">
      <div class="cx-rail" tabindex="0" aria-label="All projects">
        ${ITEMS.map((c, i) => `
          <button type="button" class="cx-chip t-${idOf(c)}" data-i="${i}">
            <span class="cx-chip-img"><img src="${c.image}" alt="" loading="lazy" decoding="async" draggable="false"></span>
            <span class="cx-chip-txt"><b>${esc(c.name)}</b><em>${esc(c.category)}</em></span>
          </button>`).join("")}
      </div>
      <div class="cx-track"><i></i></div>
    </div>
    </div>
    <div class="cx-mode cx-mode-grid" hidden>
      <div class="cg-grid">
        ${ITEMS.map((c, i) => `
          <article class="cg-card v-${idOf(c)}" data-i="${i}">
            <button type="button" class="cg-shot" data-i="${i}" aria-label="Preview ${esc(c.name)}">
              <img src="${c.image}"${c.imagePos ? ` style="object-position:${c.imagePos}"` : ""} alt="${esc(c.name)} preview" loading="lazy" decoding="async">
              <span class="cg-hover">Preview</span>
            </button>
            <div class="cg-body">
              <div class="cg-meta"><span class="cg-num">${String(i + 1).padStart(2, "0")}</span><span class="cg-cat">${esc(c.category)}</span>${c.status ? `<span class="cx-badge cg-badge${c.private ? " is-private" : c.link ? " is-live" : ""}">${c.private ? I.lock : ""}${esc(c.status)}</span>` : ""}</div>
              <h4 class="cg-name">${esc(c.name)}</h4>
              <p class="cg-desc">${esc(c.desc)}</p>
              <ul class="cg-feat">${c.features.slice(0, 3).map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
              <div class="cg-foot">
                <button type="button" class="cg-open" data-i="${i}">Preview</button>
                ${c.link ? `<a class="cg-live" href="${c.link}" target="_blank" rel="noopener">Visit site <svg viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8"/></svg></a>` : ""}
              </div>
            </div>
          </article>`).join("")}
      </div>
    </div>`;

  // preview window (kept inside the page, never a link)
  const box = document.createElement("div");
  box.className = "cx-box";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", "Project preview");
  box.innerHTML = `
    <div class="cx-box-bg"></div>
    <div class="cx-box-panel">
      <div class="cx-box-win">
        <div class="cx-tb cx-box-tb" aria-hidden="true"></div>
        <div class="cx-box-view"><img alt=""></div>
      </div>
      <aside class="cx-box-side">
        <div class="cx-meta"><span class="cx-num"></span><span class="cx-icat"></span><span class="cx-badge"></span></div>
        <h4 class="cx-iname"></h4>
        <p class="cx-idesc"></p>
        <ul class="cx-ifeat"></ul>
        <p class="cx-box-note"></p>
        <a class="cx-live btn-light" target="_blank" rel="noopener" hidden>Visit the live site</a>
        <div class="cx-box-nav">
          <button type="button" class="cx-btn cx-bprev" aria-label="Previous project"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
          <button type="button" class="cx-btn cx-bnext" aria-label="Next project"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
        </div>
      </aside>
      <button type="button" class="cx-close" aria-label="Close preview"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    </div>`;
  document.body.appendChild(box);

  const stage = root.querySelector(".cx-stage");
  const ring = root.querySelector(".cx-ring");
  const cards = [...root.querySelectorAll(".cv-card")];
  const chips = [...root.querySelectorAll(".cx-chip")];
  const rail = root.querySelector(".cx-rail");
  const thumb = root.querySelector(".cx-track i");

  /* ---------- layout: a curved "cover-flow" ring ----------
     pos is the (fractional) index at the front. Each card sits at an offset k from it;
     the front card is flat and largest, side cards turn inward with their outer edge
     towards you, and cards further out fade into the back. The ring loops forever. */
  let mobile = false, W = 290;
  // knots along |k| (0 = front): x (× card width), z (px), turn (deg), opacity.
  // At |k| = 0.5, where a card leaving the front meets the one arriving, the two sit
  // side by side with a gap, so they never overlap at the moment they swap places.
  const KEY = [
    [0,   0,    0,    0,  1],
    [0.5, 0.6,  -70,  22, 1],
    [1,   0.88, -160, 38, 1],
    [2,   1.44, -350, 52, 0.92],
    [3,   1.86, -570, 60, 0.55],
    [4,   2.14, -770, 64, 0],
  ];
  const lerpKey = (t) => {
    let i = 0;
    while (i < KEY.length - 2 && t > KEY[i + 1][0]) i++;
    const a = KEY[i], b = KEY[i + 1], f = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
    return [1, 2, 3, 4].map((j) => a[j] + (b[j] - a[j]) * f);
  };
  const measure = () => {
    mobile = stage.clientWidth < 700;
    W = cards[0].offsetWidth || 290;
    ring.style.perspective = (mobile ? 900 : 1400) + "px";
  };

  /* ---------- state ---------- */
  const SPEED = 0.22;                  // cards per second while spinning on its own
  let pos = 0, target = null, vel = 0;
  let front = -1, playing = !reduce, visible = false, hovered = false, open = -1;
  let dragging = false, lastInput = -1e9, railTouched = -1e9;
  const wrap = (v) => ((v % N) + N) % N;
  const offset = (i, p) => { let k = wrap(i - p); if (k > N / 2) k -= N; return k; };   // -N/2..N/2
  const goTo = (i, instant) => {
    target = pos + offset(i, pos);
    if (instant) { pos = target; target = null; }
    vel = 0; lastInput = performance.now();
  };
  const step = (dir) => goTo(wrap(Math.round(target ?? pos) + dir));

  /* ---------- details under the carousel ---------- */
  const fill = (scope, i) => {
    const c = ITEMS[i];
    scope.querySelector(".cx-num").textContent = `${String(i + 1).padStart(2, "0")} / ${N}`;
    scope.querySelector(".cx-icat").textContent = c.category;
    const b = scope.querySelector(".cx-badge");
    b.textContent = c.status || ""; b.hidden = !c.status;
    const live = scope.querySelector(".cx-live");
    if (live) { live.hidden = !c.link; if (c.link) live.href = c.link; }
    scope.querySelector(".cx-iname").textContent = c.name;
    scope.querySelector(".cx-idesc").textContent = c.desc;
    scope.querySelector(".cx-ifeat").innerHTML = c.features.map((f) => `<li>${esc(f)}</li>`).join("");
  };
  const detail = root.querySelector(".cx-detail");
  const setFront = (i) => {
    if (i === front && detail.dataset.ready) return;
    front = i; detail.dataset.ready = 1;
    detail.classList.remove("swap"); void detail.offsetWidth; detail.classList.add("swap");
    fill(detail, i);
    cards.forEach((c, k) => c.classList.toggle("is-front", k === i));
    chips.forEach((c, k) => c.classList.toggle("on", k === i));
    // keep the active chip in view on the rail (without moving the page)
    const ch = chips[i];
    if (ch && !railDrag && performance.now() - railTouched > 4000) {
      const left = ch.offsetLeft - (rail.clientWidth - ch.offsetWidth) / 2;
      rail.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
    }
  };

  /* ---------- render loop ---------- */
  let last = performance.now(), raf = 0;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!dragging) {
      if (target !== null) {
        pos += (target - pos) * (reduce ? 1 : 1 - Math.pow(0.0015, dt));
        if (Math.abs(target - pos) < 0.002) { pos = target; target = null; }
      } else if (Math.abs(vel) > 0.02) {
        pos += vel * dt; vel *= Math.pow(0.05, dt);
        if (Math.abs(vel) <= 0.02) target = Math.round(pos);
      } else if (playing && open < 0 && now - lastInput > 2600) {
        pos += (hovered ? SPEED * 0.25 : SPEED) * dt;     // turns on its own, slower under the mouse
      }
    }
    const reach = mobile ? 2.6 : 3.8;
    for (let i = 0; i < N; i++) {
      const k = offset(i, pos), ak = Math.abs(k), c = cards[i];
      if (ak > reach) { if (!c._off) { c.style.visibility = "hidden"; c._off = true; } continue; }
      if (c._off) { c.style.visibility = ""; c._off = false; }
      const [x, z, turn, op] = lerpKey(ak);
      const sg = Math.sign(k);
      const lift = Math.max(0, 1 - ak) ** 2;                 // front card comes forward a little
      c.style.transform = `translate(-50%, -50%) translate3d(${(sg * x * W).toFixed(1)}px, 0, ${(z + lift * 40).toFixed(1)}px) rotateY(${(-sg * turn).toFixed(2)}deg)`;
      c.style.opacity = op.toFixed(3);
      // strict stacking: nearer the front is always on top; the left card wins a tie
      c.style.zIndex = 1000 - Math.round(ak * 200) - (k > 0 ? 1 : 0);
    }
    setFront(wrap(Math.round(pos)));
    if (visible || dragging || target !== null) raf = requestAnimationFrame(frame);
    else raf = 0;
  };
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) kick(); }, { rootMargin: "80px" }).observe(stage);
  stage.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hovered = true; });
  stage.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hovered = false; });

  /* ---------- drag to spin (mouse, pen and touch) ---------- */
  let sx = 0, sy = 0, sp = 0, moved = false, pid = null, lx = 0, lt = 0, downCard = null, dvel = 0;
  const perPx = () => 1 / (W * 0.8);                      // one card width of drag = one card
  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    pid = e.pointerId; sx = lx = e.clientX; sy = e.clientY; sp = pos; lt = performance.now(); moved = false; dvel = 0; vel = 0;
    downCard = e.target.closest(".cv-card");
  });
  window.addEventListener("pointermove", (e) => {
    if (pid !== e.pointerId) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!moved) {
      if (Math.abs(dx) < 7) { if (Math.abs(dy) > 10) pid = null; return; }   // vertical: let the page scroll
      moved = dragging = true; target = null; stage.classList.add("is-drag");
      try { stage.setPointerCapture(pid); } catch (_) {}
    }
    pos = sp - dx * perPx();
    const now = performance.now();
    dvel = (-(e.clientX - lx) * perPx()) / Math.max(0.001, (now - lt) / 1000);
    lx = e.clientX; lt = now; lastInput = now; kick();
  });
  const release = (e) => {
    if (pid !== e.pointerId) return;
    pid = null;
    if (moved) {
      dragging = false; stage.classList.remove("is-drag");
      vel = performance.now() - lt < 80 ? Math.max(-6, Math.min(6, dvel)) : 0;
      if (!vel) target = Math.round(pos);
      lastInput = performance.now(); kick();
    } else if (downCard && e.type === "pointerup") {
      const i = +downCard.dataset.i;
      if (i === front) openBox(i); else goTo(i);
      kick();
    }
    downCard = null;
  };
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  cards.forEach((c) => c.addEventListener("click", (e) => { if (e.detail === 0) { const i = +c.dataset.i; i === front ? openBox(i) : goTo(i); kick(); } }));

  stage.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    target = null; pos += e.deltaX * perPx() * 0.5; lastInput = performance.now();
    clearTimeout(stage._wt); stage._wt = setTimeout(() => { target = Math.round(pos); kick(); }, 140);
    kick();
  }, { passive: false });

  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { step(1); kick(); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { step(-1); kick(); e.preventDefault(); }
    else if (e.key === "Enter" || e.key === " ") { if (e.target === stage) { openBox(front); e.preventDefault(); } }
  });

  /* ---------- controls ---------- */
  const playBtn = root.querySelector(".cx-play");
  const setPlaying = (p) => {
    playing = p; playBtn.classList.toggle("paused", !p);
    playBtn.setAttribute("aria-label", p ? "Pause rotation" : "Play rotation");
  };
  setPlaying(playing);
  playBtn.addEventListener("click", () => { setPlaying(!playing); lastInput = -1e9; kick(); });
  root.querySelector(".cx-prev").addEventListener("click", () => { step(-1); kick(); });
  root.querySelector(".cx-next").addEventListener("click", () => { step(1); kick(); });
  root.querySelector(".cx-open").addEventListener("click", () => openBox(front));

  /* ---------- rail: scroll through the whole collection ---------- */
  let railDrag = false;
  const railBar = () => {
    const max = rail.scrollWidth - rail.clientWidth;
    const w = rail.clientWidth / rail.scrollWidth;
    thumb.style.width = (w * 100).toFixed(2) + "%";
    thumb.style.transform = `translateX(${max > 0 ? (rail.scrollLeft / max) * (1 / w - 1) * 100 : 0}%)`;
  };
  rail.addEventListener("scroll", railBar, { passive: true });
  ["pointerdown", "wheel", "touchstart"].forEach((ev) => rail.addEventListener(ev, () => { railTouched = performance.now(); }, { passive: true }));
  // mouse users can drag the rail sideways; a short click picks a project
  let rx0 = 0, rs0 = 0, rpid = null, rmoved = false;
  rail.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    rpid = e.pointerId; rx0 = e.clientX; rs0 = rail.scrollLeft; rmoved = false;
  });
  rail.addEventListener("pointermove", (e) => {
    if (rpid !== e.pointerId) return;
    const dx = e.clientX - rx0;
    if (!rmoved && Math.abs(dx) < 6) return;
    if (!rmoved) { rmoved = railDrag = true; rail.classList.add("is-drag"); rail.setPointerCapture(rpid); }
    rail.scrollLeft = rs0 - dx;
  });
  const rup = (e) => {
    if (rpid !== e.pointerId) return;
    rpid = null; rail.classList.remove("is-drag");
    setTimeout(() => { railDrag = false; }, 0);
  };
  rail.addEventListener("pointerup", rup);
  rail.addEventListener("pointercancel", rup);
  // vertical wheel over the rail scrolls it sideways once it can move, then hands back to the page
  rail.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const max = rail.scrollWidth - rail.clientWidth;
    const goingOn = (e.deltaY > 0 && rail.scrollLeft < max - 1) || (e.deltaY < 0 && rail.scrollLeft > 1);
    if (!goingOn || !e.shiftKey) return;
    e.preventDefault(); rail.scrollLeft += e.deltaY;
  }, { passive: false });
  chips.forEach((c) => c.addEventListener("click", (e) => {
    if (rmoved) { e.preventDefault(); rmoved = false; return; }
    goTo(+c.dataset.i); kick();
    stage.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
  }));

  /* ---------- preview window ---------- */
  const view = box.querySelector(".cx-box-view");
  const bimg = view.querySelector("img");
  const btb = box.querySelector(".cx-box-tb");
  const side = box.querySelector(".cx-box-side");
  const note = box.querySelector(".cx-box-note");
  let lastFocus = null;
  const showIn = (i) => {
    const c = ITEMS[i];
    open = i;
    box.className = `cx-box is-open t-${idOf(c)}`;
    btb.innerHTML = toolbar(c);
    // the small long thumbnail shows at once; the sharp full page swaps in when it has loaded
    bimg.src = c.image; bimg.alt = `${c.name}: ${c.featured ? "screenshot" : "full homepage design"}`;
    const full = c.full;
    note.textContent = c.featured
      ? (c.private ? "A private client system, so there is no public link." : `Built with ${(c.tech || []).join(", ")} · ${c.platforms || ""}`)
      : "Scroll the page on the left to see the whole homepage.";
    const hi = new Image(); hi.decoding = "async";
    hi.onload = () => { if (open === i) bimg.src = full; };
    hi.src = full;
    view.scrollTop = 0;
    fill(side, i);
  };
  function openBox(i) {
    lastFocus = document.activeElement;
    // reset the custom cursor so the "Preview" bubble doesn't stay stuck over the preview
    const cur = document.getElementById("cursor");
    if (cur) { cur.classList.remove("is-view", "is-link", "is-hidden"); const l = document.getElementById("cursorLabel"); if (l) l.textContent = ""; }
    showIn(i);
    goTo(i);
    document.documentElement.classList.add("cx-lock");
    window.__lenis && window.__lenis.stop();
    requestAnimationFrame(() => box.querySelector(".cx-close").focus({ preventScroll: true }));
    kick();
  }
  const closeBox = () => {
    if (open < 0) return;
    open = -1;
    box.classList.remove("is-open");
    document.documentElement.classList.remove("cx-lock");
    window.__lenis && window.__lenis.start();
    lastInput = performance.now();
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  };
  const move = (dir) => { const i = (open + dir + N) % N; showIn(i); goTo(i); kick(); };
  box.querySelector(".cx-close").addEventListener("click", closeBox);
  box.querySelector(".cx-box-bg").addEventListener("click", closeBox);
  box.querySelector(".cx-bprev").addEventListener("click", () => move(-1));
  box.querySelector(".cx-bnext").addEventListener("click", () => move(1));
  document.addEventListener("keydown", (e) => {
    if (open < 0) return;
    if (e.key === "Escape") closeBox();
    else if (e.key === "ArrowRight") move(1);
    else if (e.key === "ArrowLeft") move(-1);
    else if (e.key === "Tab") {      // keep keyboard focus inside the preview
      const f = [...box.querySelectorAll("button")];
      const a = f.indexOf(document.activeElement);
      if (e.shiftKey && a <= 0) { f[f.length - 1].focus(); e.preventDefault(); }
      else if (!e.shiftKey && a === f.length - 1) { f[0].focus(); e.preventDefault(); }
    }
  });
  // the preview's own scroll wheel shouldn't move the page behind it
  view.addEventListener("wheel", (e) => e.stopPropagation(), { passive: true });

  /* ---------- grid view and the carousel / grid switch ---------- */
  const modeC = root.querySelector(".cx-mode-carousel"), modeG = root.querySelector(".cx-mode-grid");
  const vBtns = [...root.querySelectorAll(".cx-view")];
  const pill = root.querySelector(".cx-view-pill");
  let mode = "carousel";
  const placePill = () => { const b = vBtns.find((x) => x.dataset.view === mode); pill.style.width = b.offsetWidth + "px"; pill.style.transform = `translateX(${b.offsetLeft - 4}px)`; };
  // switching views changes how tall the work section is, so every scroll animation below has to be re-measured
  // (ScrollTrigger.refresh). That re-measuring moves the page, and could drop you back into the middle of the
  // section swipe above, leaving it stuck half-done. So: note where the section sits on screen first, and put it
  // back in exactly that spot afterwards.
  const section = root.closest("section") || root;
  let anchor = null;
  const refreshInPlace = () => {
    if (!window.ScrollTrigger) return;
    const a = anchor ?? section.getBoundingClientRect().top;
    anchor = null;
    ScrollTrigger.refresh();
    const dy = section.getBoundingClientRect().top - a;
    if (Math.abs(dy) > 0.5) {
      const y = window.scrollY + dy;
      if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
      ScrollTrigger.update();
    }
  };
  const swap = (out, inn, after) => {
    anchor = section.getBoundingClientRect().top;
    if (reduce) { out.hidden = true; inn.hidden = false; after && after(); refreshInPlace(); return; }
    out.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(14px) scale(.985)" }], { duration: 260, easing: "ease-in" }).onfinish = () => {
      out.hidden = true; inn.hidden = false; after && after();
      inn.animate([{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], { duration: 460, easing: "cubic-bezier(.2,.7,.2,1)" });
      if (inn === modeG) [...modeG.querySelectorAll(".cg-card")].forEach((el, k) =>
        el.animate([{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], { duration: 520, delay: Math.min(k, 11) * 40, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" }));
      refreshInPlace();
    };
  };
  const setMode = (m) => {
    if (m === mode) return;
    mode = m;
    vBtns.forEach((b) => { const on = b.dataset.view === m; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    placePill();
    try { localStorage.setItem("rasWorkView", m); } catch (_) {}
    if (m === "grid") { visible = false; swap(modeC, modeG); }
    else swap(modeG, modeC, () => { measure(); railBar(); visible = true; kick(); });
  };
  vBtns.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.view)));
  modeG.addEventListener("click", (e) => {
    const t = e.target.closest(".cg-shot, .cg-open");
    if (t) openBox(+t.dataset.i);
  });

  /* ---------- start ---------- */
  measure(); railBar();
  window.addEventListener("resize", () => { measure(); railBar(); kick(); });
  goTo(0, true);
  kick();
  placePill(); window.addEventListener("resize", placePill);
  try { if (localStorage.getItem("rasWorkView") === "grid") { mode = "carousel"; modeC.hidden = true; modeG.hidden = false; mode = "grid";
    vBtns.forEach((b) => { const on = b.dataset.view === "grid"; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); placePill(); visible = false; } } catch (_) {}
})();

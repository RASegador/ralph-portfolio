/* ============================================================
   RALPH ANTHONY — scroll choreography
   1. The name sits centered in two lines.
   2. On scroll, the letters glide into a list.
   3. Each letter opens out into its word, one after another.
   ============================================================ */

(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion) document.documentElement.classList.add("js");

  /* ---------------- build the intro DOM ---------------- */
  const nameGhost = $("#nameGhost");
  const list = $("#list");
  const movers = $("#movers");
  const flat = NAME.flat();
  const listInner = document.createElement("div");
  listInner.className = "list-inner";
  list.appendChild(listInner);

  NAME.forEach((line) => {
    const ghostLine = document.createElement("div");
    ghostLine.className = "name-line";
    const col = document.createElement("div");
    col.className = "list-col";

    line.forEach(({ letter, rest }) => {
      const g = document.createElement("span");
      g.className = "glyph";
      g.textContent = letter;
      ghostLine.appendChild(g);

      const row = document.createElement("div");
      row.className = "row";
      row.innerHTML = `<span class="row-initial">${letter}</span><span class="row-rest">${rest}</span>`;
      col.appendChild(row);

      const m = document.createElement("span");
      m.className = "mover";
      m.innerHTML = `<span class="mover-in">${letter}</span>`;
      movers.appendChild(m);
    });

    nameGhost.appendChild(ghostLine);
    listInner.appendChild(col);
  });

  const acro = $("#acro");
  acro.innerHTML = BRAND.map((b, i) =>
    (i ? '<span class="asp"></span>' : "") +
    `<span class="ag"><span class="ai">${b.initial}</span><span class="an">${b.name}</span><span class="aw">${b.word}</span></span>`
  ).join("");
  const acroGroups = [...acro.querySelectorAll(".ag")];

  const glyphs = [...nameGhost.querySelectorAll(".glyph")];
  const initials = [...list.querySelectorAll(".row-initial")];
  const rests = [...list.querySelectorAll(".row-rest")];
  const moverEls = [...movers.querySelectorAll(".mover")];
  const moverIns = [...movers.querySelectorAll(".mover-in")];

  /* ---------------- build the sections below ---------------- */
  $("#projects").innerHTML = PROJECTS.map((p) => `
    <a class="project reveal" href="${p.link}" target="_blank" rel="noopener">
      <span class="project-index">${p.index}</span>
      <div class="project-body">
        <h3 class="project-name">${p.name}</h3>
        <p class="project-kind">${p.kind}</p>
      </div>
      <div class="project-detail">
        <p class="project-desc">${p.desc}</p>
        <ul class="project-features">${p.features.map((f) => `<li>${f}</li>`).join("")}</ul>
        <p class="project-meta"><b>${p.tech.join(" · ")}</b><br>${p.platforms}</p>
      </div>
      <span class="project-arrow" aria-hidden="true">↗</span>
    </a>`).join("");

  $("#caps").innerHTML = CAPABILITIES.map((c) => `
    <div class="cap reveal">
      <h3>${c.title}</h3>
      <p class="cap-intro">${c.intro}</p>
      <ul>${c.items.map((i) => `<li>${i}</li>`).join("")}</ul>
    </div>`).join("");

  $("#aboutCopy").innerHTML = ABOUT.map((p) => `<p>${p}</p>`).join("");

  $("#journeyList").innerHTML = JOURNEY.map((s) => `
    <li class="step reveal">
      <span class="step-year">${s.year}</span>
      <h3 class="step-title">${s.title}</h3>
      <p class="step-desc">${s.desc}</p>
    </li>`).join("");

  $("#stack").innerHTML = STACK.map((s) => `<span class="stack-item">${s}</span>`).join(' <span class="sep">/</span> ');

  const email = $("#email");
  email.textContent = EMAIL;
  email.href = `mailto:${EMAIL}`;

  $("#contactLinks").innerHTML = CONTACTS.map((c) =>
    `<li><a href="${c.href}" target="_blank" rel="noopener">${c.label}</a></li>`).join("");

  $("#year").textContent = new Date().getFullYear();

  if (reduceMotion || !window.gsap || !window.ScrollTrigger) return;

  /* ---------------- motion ---------------- */
  gsap.registerPlugin(ScrollTrigger);

  // smooth scrolling
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 3), smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // in-page links glide instead of jumping
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      const target = id === "#top" ? 0 : $(id);
      if (target === null) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { duration: 1.6 });
      else window.scrollTo({ top: target === 0 ? 0 : target.offsetTop, behavior: "smooth" });
    });
  });

  const stage = $("#stage");
  const caption = $("#caption");
  const captionKey = $(".caption-key", caption);
  const captionText = $(".caption-text", caption);
  const MUTED = "#5c5c5c";
  const FG = "#f5f5f5";

  // positions of every letter in the name layout and in the list layout,
  // measured from static elements that never move
  let from = [];
  let to = [];
  const measure = () => {
    const s = stage.getBoundingClientRect();
    from = glyphs.map((g) => {
      const r = g.getBoundingClientRect();
      return { x: r.left - s.left, y: r.top - s.top, h: r.height };
    });
    to = initials.map((el, i) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - s.left, y: r.top - s.top, scale: r.height / from[i].h };
    });
    // resting place of each letter is set directly, so it is always right after a resize;
    // the scroll animation only moves letters relative to it
    // final act: each part's width in em (independent of size), then the three
    // font sizes that make the full name, RAS and the brand fit the screen
    const em = (el) => {
      el.style.maxWidth = "none";
      const w = el.getBoundingClientRect().width / parseFloat(getComputedStyle(el).fontSize);
      el.style.maxWidth = "";
      return w;
    };
    let nameEm = 0.56, rasEm = 0, brandEm = 0.56;
    acroGroups.forEach((g) => {
      const ini = em($(".ai", g)), nm = em($(".an", g)), wd = em($(".aw", g));
      $(".an", g).style.setProperty("--w", nm + "em");
      $(".aw", g).style.setProperty("--w", wd + "em");
      nameEm += ini + nm; rasEm += ini; brandEm += ini + wd;
    });
    const vw = s.width, vh = s.height;
    acro.style.setProperty("--f1", Math.min((vw * 0.88) / nameEm, vh * 0.14) + "px");
    acro.style.setProperty("--f2", Math.min((vw * 0.62) / rasEm, vh * 0.34) + "px");
    acro.style.setProperty("--f3", Math.min((vw * 0.88) / brandEm, vh * 0.13) + "px");

    moverEls.forEach((el, i) => {
      const st = el.style;
      st.setProperty("--fx", from[i].x + "px");
      st.setProperty("--fy", from[i].y + "px");
      st.setProperty("--dx", (to[i].x - from[i].x) + "px");
      st.setProperty("--dy", (to[i].y - from[i].y) + "px");
      st.setProperty("--s", to[i].scale);
    });
  };

  const start = () => {
    measure();

    movers.classList.add("on");

    // load-in: letters rise into place
    gsap.from(moverIns, {
      yPercent: 105, opacity: 0, duration: 1.1, ease: "power4.out",
      stagger: 0.045, delay: 0.1,
    });
    gsap.from("#heroPhoto img", { opacity: 0, yPercent: 4, duration: 1.6, ease: "power3.out" });
    gsap.from("#hint", { opacity: 0, duration: 1, delay: 0.9 });
    gsap.from(".nav", { opacity: 0, duration: 1, delay: 0.6 });

    // timeline units: 0 → 1.4 letters travel; then 0.6 per word
    const MOVE_END = 1.4;
    const STEP = 0.5;
    const WORDS_START = MOVE_END + 0.2;
    const WORDS_END = WORDS_START + flat.length * STEP;

    const tl = gsap.timeline({ defaults: { ease: "none" } });

    tl.to("#hint", { opacity: 0, duration: 0.3 }, 0);
    tl.to("#heroPhoto", { opacity: 0, y: "8svh", scale: 0.94, duration: 0.9, ease: "power2.in" }, 0);

    // each letter's journey is a single 0→1 value (--p); the CSS turns it into
    // movement using the measured distances, so a resize only has to re-measure
    tl.fromTo(moverEls,
      { "--p": 0 },
      { "--p": 1, duration: 1.1, ease: "power3.inOut", stagger: { each: 0.025 } }, 0.05);

    tl.to(caption, { opacity: 1, duration: 0.3 }, MOVE_END - 0.1);

    flat.forEach((_, i) => {
      const t = WORDS_START + i * STEP;
      tl.fromTo(rests[i],
        { clipPath: "inset(0 100% 0 0)", opacity: 0, x: "-0.25em" },
        { clipPath: "inset(0 0% 0 0)", opacity: 1, x: 0, duration: STEP * 0.85, ease: "power2.out" }, t);
      if (i > 0) {
        tl.to([rests[i - 1], moverEls[i - 1]], { color: MUTED, duration: STEP * 0.5 }, t);
      }
    });

    // finale: the whole list lights up and reads as one statement
    tl.to([...rests, ...moverEls], { color: FG, duration: 0.5, stagger: 0.02 }, WORDS_END);
    tl.to(caption, { opacity: 0, duration: 0.4 }, WORDS_END);

    // final act: list gives way to the full name, which folds into RAS,
    // and RAS opens out into Reliable Automation Solutions
    const ACT = WORDS_END + 1.1;
    tl.to(["#list", "#movers"], { opacity: 0, y: "-4svh", duration: 0.5, ease: "power2.in" }, ACT);
    tl.fromTo(acro, { opacity: 0, y: "4svh" }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, ACT + 0.6);
    tl.to(acro, { "--a": 1, duration: 1.1, ease: "power3.inOut" }, ACT + 1.1);
    tl.to(acroGroups, { "--ga": 1, duration: 0.9, ease: "power3.inOut", stagger: 0.1 }, ACT + 1.1);
    tl.to(acro, { "--b": 1, duration: 1.3, ease: "power3.inOut" }, ACT + 2.6);
    tl.to(acroGroups, { "--gb": 1, duration: 1.0, ease: "power3.out", stagger: 0.15 }, ACT + 2.75);
    tl.to({}, { duration: 0.7 }); // hold

    // caption follows the word that is opening
    let active = -2;
    const setCaption = (idx) => {
      if (idx === active) return;
      active = idx;
      const item = flat[Math.max(0, idx)];
      gsap.fromTo(caption.children, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.35, ease: "power2.out", overwrite: true });
      captionKey.textContent = item.letter + item.rest;
      captionText.textContent = item.line;
    };

    ScrollTrigger.create({
      trigger: stage,
      start: "top top",
      end: () => "+=" + Math.round(window.innerHeight * tl.duration() * 0.62),
      pin: true,
      scrub: 0.6,
      animation: tl,
      invalidateOnRefresh: true,
    });
    // follows the scrubbed timeline itself, so it never lags behind the words
    tl.eventCallback("onUpdate", () => {
      const idx = Math.floor((tl.time() - WORDS_START) / STEP);
      setCaption(Math.max(0, Math.min(flat.length - 1, idx)));
    });
    setCaption(0);

    // after every resize ScrollTrigger re-lays out the pinned stage; measure again then
    ScrollTrigger.addEventListener("refresh", measure);

    // page progress line
    gsap.to("#progressBar", {
      scaleY: 1, ease: "none",
      scrollTrigger: { start: 0, end: "max", scrub: 0.3 },
    });

    // gentle reveals for everything below the intro
    gsap.utils.toArray(".reveal").forEach((el) => {
      gsap.to(el, {
        opacity: 1, y: 0, duration: 1.1, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 88%", once: true },
      });
    });

    ScrollTrigger.refresh();
  };

  // wait for the display font so the letters are measured at their real size
  const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([ready, new Promise((r) => setTimeout(r, 2500))]).then(start);
})();

/* ============================================================
   RALPH ANTHONY SEGADOR — scroll choreography
   1. Photo with the name in two equal-width lines.
   2. On scroll, everything but R, A and S fades away.
   3. R, A and S glide together into RAS.
   4. RAS opens out into Reliable Automation Solutions.
   ============================================================ */

(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion) document.documentElement.classList.add("js");

  /* ---------------- build the intro DOM ---------------- */
  const nameEl = $("#name");
  const lineEls = [$("#nameL1"), $("#nameL2")];
  // the first letter of every word in the name is an initial (R, A, S)
  NAME_LINES.forEach((text, li) => {
    let wordStart = true;
    lineEls[li].innerHTML = [...text].map((ch) => {
      if (ch === " ") { wordStart = true; return '<span class="ch space"></span>'; }
      const cls = wordStart ? "ch ini" : "ch";
      wordStart = false;
      return `<span class="${cls}"><span class="chi">${ch}</span></span>`;
    }).join("");
  });
  const iniEls = [...nameEl.querySelectorAll(".ch.ini")];
  const restEls = [...nameEl.querySelectorAll(".ch:not(.ini):not(.space)")];

  const rasGhost = $("#rasGhost");
  rasGhost.innerHTML = BRAND.map((b) => `<span class="rg">${b.initial}</span>`).join("");
  const ghostEls = [...rasGhost.querySelectorAll(".rg")];

  const movers = $("#movers");
  movers.innerHTML = iniEls.map((el) => `<span class="mover"><span class="mover-in">${el.textContent}</span></span>`).join("");
  const moverEls = [...movers.querySelectorAll(".mover")];
  const moverIns = [...movers.querySelectorAll(".mover-in")];

  const acro = $("#acro");
  acro.innerHTML = BRAND.map((b, i) =>
    (i ? '<span class="asp"></span>' : "") +
    `<span class="ag"><span class="ai">${b.initial}</span><span class="aw">${b.word}</span></span>`
  ).join("");
  const acroGroups = [...acro.querySelectorAll(".ag")];

  // width of an element in em, whatever its current size
  const emWidth = (el, unclip) => {
    if (unclip) el.style.maxWidth = "none";
    const w = el.getBoundingClientRect().width / parseFloat(getComputedStyle(el).fontSize);
    if (unclip) el.style.maxWidth = "";
    return w;
  };

  // size the two name lines so they are exactly the same width
  const sizeName = () => {
    const vw = window.innerWidth, vh = window.innerHeight;
    const w1 = emWidth(lineEls[0]), w2 = emWidth(lineEls[1]);
    const share = vw < 760 ? 0.84 : 0.6;
    const fb = Math.min((vw * share) / w2, vh * 0.2);
    nameEl.style.setProperty("--fb", fb + "px");
    nameEl.style.setProperty("--fa", (fb * w2) / w1 + "px");
  };

  /* ---------------- build the sections below ---------------- */
  $("#projects").innerHTML = PROJECTS.map((p) => `
    <a class="project reveal" href="${p.link}" target="_blank" rel="noopener">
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
    `<li><a href="${c.href}" target="_blank" rel="noopener"><svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[c.icon] || ""}</svg>${c.label}</a></li>`).join("");

  $("#year").textContent = new Date().getFullYear();

  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  const whenFonts = Promise.race([fontsReady, new Promise((r) => setTimeout(r, 2500))]);

  if (reduceMotion || !window.gsap || !window.ScrollTrigger) {
    whenFonts.then(sizeName);
    window.addEventListener("resize", sizeName);
    return;
  }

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

  // measure everything from layouts that never move, so a resize only needs a re-measure
  const measure = () => {
    sizeName();
    const s = stage.getBoundingClientRect();
    const vw = s.width, vh = s.height;

    // RAS size and brand-line size
    let rasEm = 0, brandEm = 0.56;
    acroGroups.forEach((g) => {
      const ini = emWidth($(".ai", g));
      const aw = $(".aw", g);
      const wd = emWidth(aw, true);
      aw.style.setProperty("--w", wd + "em");
      rasEm += ini; brandEm += ini + wd;
    });
    const f2 = Math.min((vw * (vw < 760 ? 0.8 : 0.6)) / rasEm, vh * 0.34);
    const f3 = Math.min((vw * 0.9) / brandEm, vh * 0.13);
    [rasGhost, acro].forEach((el) => {
      el.style.setProperty("--f2", f2 + "px");
      el.style.setProperty("--f3", f3 + "px");
    });

    // each initial: where it sits in the name, and where it lands in RAS
    iniEls.forEach((src, i) => {
      const a = src.getBoundingClientRect();
      const b = ghostEls[i].getBoundingClientRect();
      const st = moverEls[i].style;
      st.fontSize = getComputedStyle(src).fontSize;
      st.setProperty("--fx", a.left - s.left + "px");
      st.setProperty("--fy", a.top - s.top + "px");
      st.setProperty("--dx", b.left - a.left + "px");
      st.setProperty("--dy", b.top - a.top + "px");
      st.setProperty("--s", b.height / a.height);
    });
  };

  const start = () => {
    measure();
    movers.classList.add("on");

    // load-in: photo settles, letters rise into place
    gsap.from("#heroPhoto img", { opacity: 0, yPercent: 4, duration: 1.6, ease: "power3.out" });
    gsap.from([...nameEl.querySelectorAll(".chi"), ...moverIns].sort(() => 0), {
      yPercent: 110, opacity: 0, duration: 1.1, ease: "power4.out", stagger: 0.03, delay: 0.15,
    });
    gsap.from("#hint", { opacity: 0, duration: 1, delay: 1 });
    gsap.from(".nav", { opacity: 0, duration: 1, delay: 0.6 });

    const tl = gsap.timeline({ defaults: { ease: "none" } });

    // 1. photo and the non-initial letters fade away
    tl.to("#hint", { opacity: 0, duration: 0.3 }, 0);
    tl.to("#heroPhoto", { opacity: 0, y: "8svh", scale: 0.94, duration: 0.9, ease: "power2.in" }, 0);
    tl.to(restEls, {
      opacity: 0, yPercent: -40, duration: 0.6, ease: "power2.in",
      stagger: { each: 0.025, from: "random" },
    }, 0.1);

    // 2. R, A, S glide together into RAS
    tl.fromTo(moverEls, { "--p": 0 }, { "--p": 1, duration: 1.2, ease: "power3.inOut", stagger: 0.08 }, 0.45);

    // 3. hand over to the brand line, which starts out looking exactly like RAS
    tl.set(movers, { autoAlpha: 0 }, 1.9);
    tl.set(acro, { autoAlpha: 1 }, 1.9);

    // 4. RAS opens out into Reliable Automation Solutions
    // the type shrinks early and the words open late, so the line always fits the screen
    tl.to(acro, { "--b": 1, duration: 1.3, ease: "power3.out" }, 2.2);
    tl.to(acroGroups, { "--gb": 1, duration: 1.2, ease: "power2.in", stagger: 0.05 }, 2.2);
    tl.to({}, { duration: 0.6 }); // hold

    ScrollTrigger.create({
      trigger: stage,
      start: "top top",
      end: () => "+=" + Math.round(window.innerHeight * tl.duration() * 0.75),
      pin: true,
      scrub: 0.6,
      animation: tl,
    });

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
  whenFonts.then(start);
})();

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
      ${p.image ? `<figure class="project-shot"><img src="${p.image}" alt="${p.name} screenshot" loading="lazy" onerror="this.parentNode.remove()"></figure>` : ""}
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

  /* ---------------- opening film ---------------- */
  // Plays full screen on arrival, sound on where the browser allows it.
  // When it ends (or is skipped) it fades away and the hero animates in.
  const intro = {};
  intro.done = new Promise((resolve) => (intro.resolve = resolve));
  const filmEl = $("#introFilm");
  const filmVideo = $("#introVideo");
  const filmSound = $("#filmSound");
  const filmLabel = $(".film-sound-label", filmSound);

  const filmOn = document.documentElement.classList.contains("film-on");
  if (!filmOn) {
    filmVideo.removeAttribute("src");
    filmVideo.preload = "none";
    intro.resolve();
  } else {
    let finished = false;
    const showSound = () => {
      filmSound.classList.toggle("is-muted", filmVideo.muted);
      filmSound.setAttribute("aria-pressed", String(filmVideo.muted));
      filmLabel.textContent = filmVideo.muted ? "Unmute" : "Mute";
    };
    // browsers may refuse sound until the visitor interacts; the first click,
    // tap or key press anywhere then turns it on
    const unmuteOnGesture = (e) => {
      if (e.target.closest && e.target.closest("#filmSound, #filmSkip")) return;
      filmVideo.muted = false;
      showSound();
    };
    const cleanup = () => {
      ["pointerdown", "keydown", "touchstart"].forEach((t) => document.removeEventListener(t, unmuteOnGesture, true));
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      cleanup();
      try { sessionStorage.setItem("rasIntroSeen", "1"); } catch (e) {}
      document.documentElement.classList.remove("film-on");
      intro.resolve();                     // hero starts animating in underneath
      const hide = () => { filmEl.hidden = true; filmVideo.pause(); };
      if (window.gsap) {
        gsap.to(filmEl, { opacity: 0, scale: 1.04, duration: 1.1, ease: "power2.inOut", onComplete: hide });
        gsap.to(filmVideo, { volume: 0, duration: 0.9 });
      } else hide();
    };

    filmVideo.addEventListener("timeupdate", () => {
      const d = filmVideo.duration || 15;
      $("#filmBar").style.transform = `scaleX(${filmVideo.currentTime / d})`;
      if (filmVideo.currentTime > d - 0.9) finish();   // start the fade just before the last frame
    });
    filmVideo.addEventListener("ended", finish);
    filmVideo.addEventListener("error", finish);
    $("#filmSkip").addEventListener("click", finish);
    filmSound.addEventListener("click", () => { filmVideo.muted = !filmVideo.muted; showSound(); });

    // try with sound first; if the browser says no, play silently and wait for a gesture
    filmVideo.muted = false;
    filmVideo.play().then(showSound).catch(() => {
      filmVideo.muted = true;
      showSound();
      ["pointerdown", "keydown", "touchstart"].forEach((t) => document.addEventListener(t, unmuteOnGesture, true));
      filmVideo.play().catch(finish);       // can't play at all (e.g. power saving): go straight to the site
    });
    showSound();
    // never keep anyone waiting if the video stalls
    setTimeout(finish, 20000);
  }

  /* ---------------- inquiry form ---------------- */
  const form = $("#inquiry");
  const status = $("#formStatus");
  $("#serviceSelect").innerHTML = '<option value="" disabled selected>Choose one</option>' +
    CONTACT_FORM.services.map((s) => `<option>${s}</option>`).join("");

  const setStatus = (msg, kind) => {
    status.textContent = msg;
    status.dataset.kind = kind || "";
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.classList.add("tried");
      setStatus("Please fill in every field with a valid email.", "error");
      const bad = form.querySelector(":invalid");
      if (bad) bad.focus();
      return;
    }
    const data = Object.fromEntries(new FormData(form));
    if (data.botcheck) return; // spam trap ticked: silently ignore

    const subject = `New inquiry: ${data.service} (from ${data.name})`;

    // no key yet: hand the message to the visitor's email app instead
    if (!CONTACT_FORM.accessKey) {
      const body = `${data.message}\n\n— ${data.name} (${data.email})`;
      window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      setStatus("Opening your email app to send this…", "ok");
      return;
    }

    const btn = form.querySelector(".send");
    btn.disabled = true;
    setStatus("Sending…");
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: CONTACT_FORM.accessKey,
          subject,
          from_name: "Portfolio inquiry",
          replyto: data.email,
          name: data.name,
          email: data.email,
          service: data.service,
          message: data.message,
        }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || out.success === false) throw new Error(out.message || "Send failed");
      form.reset();
      form.classList.remove("tried");
      setStatus("Thanks! Your message is on its way. I'll get back to you soon.", "ok");
    } catch (err) {
      setStatus(`Sorry, that didn't go through. Please email me at ${EMAIL}.`, "error");
    } finally {
      btn.disabled = false;
    }
  });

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
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // the page stays still while the opening film plays
  if (lenis && filmOn) { lenis.stop(); intro.done.then(() => lenis.start()); }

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
  const brandIni = [...acro.querySelectorAll(".ai")];
  const measure = () => {
    sizeName();
    const s = stage.getBoundingClientRect();
    const vw = s.width, vh = s.height;

    // RAS size, and brand-line size that fits the screen
    const rasEm = ghostEls.reduce((t, el) => t + emWidth(el), 0);
    let bEm = 0;
    [...acro.children].forEach((el) => { bEm += emWidth(el); });
    const f2 = Math.min((vw * (vw < 760 ? 0.8 : 0.6)) / rasEm, vh * 0.34);
    const f3 = Math.min((vw * 0.9) / bEm, vh * 0.13);
    rasGhost.style.setProperty("--f2", f2 + "px");
    acro.style.setProperty("--f3", f3 + "px");
    movers.style.setProperty("--f2", f2 + "px");

    // each initial rests in RAS; offsets place it over the name and over the brand line
    iniEls.forEach((src, i) => {
      const n = src.getBoundingClientRect();
      const r = ghostEls[i].getBoundingClientRect();
      const b = brandIni[i].getBoundingClientRect();
      const st = moverEls[i].style;
      st.setProperty("--rx", r.left - s.left + "px");
      st.setProperty("--ry", r.top - s.top + "px");
      st.setProperty("--nx", n.left - r.left + "px");
      st.setProperty("--ny", n.top - r.top + "px");
      st.setProperty("--ns", n.height / r.height);
      st.setProperty("--bx", b.left - r.left + "px");
      st.setProperty("--by", b.top - r.top + "px");
      st.setProperty("--bs", b.height / r.height);
    });
  };

  const start = () => {
    measure();
    movers.classList.add("on");

    // load-in: photo settles, letters rise into place — after the opening film
    const heroIn = gsap.timeline({ paused: true });
    heroIn.from("#heroPhoto img", { opacity: 0, yPercent: 4, scale: 1.04, duration: 1.8, ease: "power3.out" }, 0);
    heroIn.from([...nameEl.querySelectorAll(".chi"), ...moverIns], {
      yPercent: 110, opacity: 0, duration: 1.1, ease: "power4.out", stagger: 0.03,
    }, 0.35);
    heroIn.from("#hint", { opacity: 0, duration: 1 }, 1.2);
    heroIn.from(".nav", { opacity: 0, duration: 1 }, 0.8);
    intro.done.then(() => heroIn.play());

    const tl = gsap.timeline({ defaults: { ease: "none" } });
    const words = [...acro.querySelectorAll(".aw")];

    // 1. the photo and every letter except R, A, S drift away
    tl.to("#hint", { opacity: 0, duration: 0.3 }, 0);
    tl.to("#heroPhoto", { opacity: 0, y: "6svh", scale: 0.96, duration: 1.0, ease: "power1.inOut" }, 0);
    tl.to(restEls, {
      opacity: 0, yPercent: -25, duration: 0.7, ease: "power1.in",
      stagger: { each: 0.02, from: "edges" },
    }, 0.05);

    // 2. R, A, S glide together into RAS
    tl.to(moverEls, { "--p1": 1, duration: 1.3, ease: "power2.inOut", stagger: 0.06 }, 0.3);

    // 3. RAS spreads into place and the words wipe in behind each initial
    tl.to(moverEls, { "--p2": 1, duration: 1.2, ease: "power2.inOut", stagger: 0.05 }, 2.0);
    tl.fromTo(words,
      { clipPath: "inset(0 100% 0 0)", opacity: 0 },
      { clipPath: "inset(0 0% 0 0)", opacity: 1, duration: 0.9, ease: "power2.out", stagger: 0.12 }, 2.9);
    tl.to({}, { duration: 0.6 }); // hold

    ScrollTrigger.create({
      trigger: stage,
      start: "top top",
      end: () => "+=" + Math.round(window.innerHeight * tl.duration() * 0.8),
      pin: true,
      scrub: 1,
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

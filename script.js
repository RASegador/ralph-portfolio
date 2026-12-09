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
  /* ---------------- my services ---------------- */
  const fmt = (s) => {
    s = Math.max(0, Math.floor(s || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };
  const ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>',
    vol: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    full: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    exit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  $("#svcIndex").innerHTML = SERVICES.map((s) => `
    <a class="svc-card reveal" href="#svc-${s.id}" data-id="${s.id}">
      <span class="svc-card-thumb"><img src="${s.poster}" alt="" loading="lazy" decoding="async"></span>
      <span class="svc-card-body">
        <span class="svc-card-num">${s.num}</span>
        <span class="svc-card-title">${s.title}</span>
        <span class="svc-card-short">${s.short}</span>
      </span>
      <span class="svc-card-go" aria-hidden="true">↓</span>
    </a>`).join("");

  $("#svcList").innerHTML = SERVICES.map((s) => `
    <article class="svc" id="svc-${s.id}" data-id="${s.id}" aria-labelledby="svc-${s.id}-title">
      <div class="svc-media">
        <div class="svc-tilt">
          <div class="player" style="--ratio:${s.ratio}" tabindex="-1">
            <video preload="none" playsinline aria-label="${s.title} — promo video">
              <source src="${s.video}" type="video/mp4">
            </video>
            <img class="player-poster" src="${s.poster}" alt="" loading="lazy" decoding="async">
            <div class="player-shade" aria-hidden="true"></div>
            <button class="player-big" type="button" aria-label="Play ${s.title} video">
              <span class="player-big-icon">${ICON.play}</span>
              <span class="player-big-label">Watch <span class="player-big-time">${s.duration}</span></span>
            </button>
            <div class="player-bar">
              <button class="pb-btn pb-play" type="button" aria-label="Play">${ICON.play}</button>
              <span class="pb-time"><span class="pb-cur">0:00</span> / <span class="pb-dur">${s.duration}</span></span>
              <div class="pb-track" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
                <span class="pb-buf"></span><span class="pb-fill"></span><span class="pb-knob"></span>
              </div>
              <button class="pb-btn pb-mute" type="button" aria-label="Mute">${ICON.vol}</button>
              <button class="pb-btn pb-full" type="button" aria-label="Full screen">${ICON.full}</button>
            </div>
            <span class="player-glare" aria-hidden="true"></span>
          </div>
        </div>
      </div>
      <div class="svc-copy">
        <span class="svc-num" aria-hidden="true">${s.num}</span>
        <h3 class="svc-title" id="svc-${s.id}-title">${s.title}</h3>
        <p class="svc-desc">${s.description}</p>
        <ul class="svc-tags">${s.tags.map((t) => `<li>${t}</li>`).join("")}</ul>
        <a class="svc-cta" href="#contact" data-form="${s.form}">Start a project <span aria-hidden="true">→</span></a>
      </div>
    </article>`).join("");

  // "Start a project" pre-selects the matching service in the inquiry form
  document.querySelectorAll(".svc-cta").forEach((a) => a.addEventListener("click", () => {
    const sel = $("#serviceSelect");
    if (sel) sel.value = a.dataset.form;
  }));

  // ---- video players: one plays at a time, pause when scrolled away ----
  const players = [...document.querySelectorAll(".player")];
  const pauseOthers = (except) => players.forEach((p) => { if (p !== except) p.querySelector("video").pause(); });

  players.forEach((pl) => {
    const v = pl.querySelector("video");
    const big = pl.querySelector(".player-big");
    const playBtn = pl.querySelector(".pb-play");
    const muteBtn = pl.querySelector(".pb-mute");
    const fullBtn = pl.querySelector(".pb-full");
    const track = pl.querySelector(".pb-track");
    const fill = pl.querySelector(".pb-fill");
    const knob = pl.querySelector(".pb-knob");
    const buf = pl.querySelector(".pb-buf");
    const cur = pl.querySelector(".pb-cur");
    const dur = pl.querySelector(".pb-dur");
    let hideTimer;

    const toggle = () => {
      if (v.paused || v.ended) {
        pauseOthers(pl);
        if (v.ended) v.currentTime = 0;
        pl.classList.add("started");
        v.play().catch(() => {});
      } else v.pause();
    };
    const wake = () => {                  // show controls, hide again after a moment while playing
      pl.classList.add("awake");
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => { if (!v.paused) pl.classList.remove("awake"); }, 2400);
    };
    const paint = () => {
      const p = v.duration ? v.currentTime / v.duration : 0;
      fill.style.transform = `scaleX(${p})`;
      knob.style.left = `${p * 100}%`;
      cur.textContent = fmt(v.currentTime);
      track.setAttribute("aria-valuenow", Math.round(p * 100));
    };

    big.addEventListener("click", toggle);
    playBtn.addEventListener("click", toggle);
    v.addEventListener("click", toggle);
    v.addEventListener("play", () => {
      pl.classList.add("playing", "started");
      pl.closest(".svc").classList.add("is-playing");
      playBtn.innerHTML = ICON.pause; playBtn.setAttribute("aria-label", "Pause");
      wake();
    });
    v.addEventListener("pause", () => {
      pl.classList.remove("playing");
      pl.closest(".svc").classList.remove("is-playing");
      pl.classList.add("awake");
      playBtn.innerHTML = ICON.play; playBtn.setAttribute("aria-label", "Play");
    });
    v.addEventListener("ended", () => { pl.classList.remove("started"); });
    v.addEventListener("timeupdate", paint);
    v.addEventListener("loadedmetadata", () => { dur.textContent = fmt(v.duration); });
    v.addEventListener("progress", () => {
      if (v.duration && v.buffered.length) buf.style.transform = `scaleX(${v.buffered.end(v.buffered.length - 1) / v.duration})`;
    });
    v.addEventListener("waiting", () => pl.classList.add("loading"));
    v.addEventListener("playing", () => pl.classList.remove("loading"));

    muteBtn.addEventListener("click", () => {
      v.muted = !v.muted;
      muteBtn.innerHTML = v.muted ? ICON.mute : ICON.vol;
      muteBtn.setAttribute("aria-label", v.muted ? "Unmute" : "Mute");
    });

    // full screen: the whole player (keeps the controls); iPhone falls back to its own player
    fullBtn.addEventListener("click", () => {
      if (document.fullscreenElement === pl) document.exitFullscreen();
      else if (pl.requestFullscreen) pl.requestFullscreen().catch(() => {});
      else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
    });
    document.addEventListener("fullscreenchange", () => {
      const fs = document.fullscreenElement === pl;
      pl.classList.toggle("is-full", fs);
      fullBtn.innerHTML = fs ? ICON.exit : ICON.full;
      fullBtn.setAttribute("aria-label", fs ? "Exit full screen" : "Full screen");
    });

    // seeking: click or drag along the bar, or arrow keys
    const seekTo = (clientX) => {
      const r = track.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
      if (v.duration) { v.currentTime = p * v.duration; paint(); }
    };
    track.addEventListener("pointerdown", (e) => {
      if (v.preload === "none" && !v.duration) { pl.classList.add("started"); v.preload = "metadata"; v.load(); }
      track.setPointerCapture(e.pointerId);
      seekTo(e.clientX);
      const move = (ev) => seekTo(ev.clientX);
      const up = () => { track.removeEventListener("pointermove", move); track.removeEventListener("pointerup", up); };
      track.addEventListener("pointermove", move);
      track.addEventListener("pointerup", up);
    });
    track.addEventListener("keydown", (e) => {
      if (!v.duration) return;
      if (e.key === "ArrowRight") { v.currentTime = Math.min(v.duration, v.currentTime + 5); e.preventDefault(); }
      if (e.key === "ArrowLeft") { v.currentTime = Math.max(0, v.currentTime - 5); e.preventDefault(); }
    });

    // keyboard shortcuts when the player has focus: space/K play, M mute, F full screen
    pl.addEventListener("keydown", (e) => {
      if (e.target.closest("button") && (e.key === " " || e.key === "Enter")) return;
      const k = e.key.toLowerCase();
      if (k === " " || k === "k") { toggle(); e.preventDefault(); }
      else if (k === "m") muteBtn.click();
      else if (k === "f") fullBtn.click();
    });
    pl.addEventListener("pointermove", wake);
    pl.addEventListener("focusin", wake);
  });

  // pause any video that scrolls mostly out of view
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting && !document.fullscreenElement) en.target.querySelector("video").pause();
    }), { threshold: 0.5 });
    players.forEach((p) => io.observe(p));
  }

  // a project without a link (private client work) is a plain card, not a link
  $("#projects").innerHTML = PROJECTS.map((p) => {
    const tag = p.link ? "a" : "div";
    const attrs = p.link ? ` href="${p.link}" target="_blank" rel="noopener"` : "";
    const media = p.image
      ? `<figure class="project-shot"><img src="${p.image}" alt="${p.name} screenshot" loading="lazy"${p.imagePos ? ` style="object-position:${p.imagePos}"` : ""} onerror="this.parentNode.remove()"></figure>`
      : p.private
        ? `<figure class="project-shot project-private" aria-hidden="true">
             <svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
             <span class="pp-name">Private client system</span>
             <span class="pp-note">Screenshots available on request</span>
           </figure>`
        : "";
    return `
    <${tag} class="project reveal${p.link ? "" : " no-link"}"${attrs}>
      ${media}
      <div class="project-body">
        <h3 class="project-name">${p.name}</h3>
        <p class="project-kind">${p.kind}</p>
      </div>
      <div class="project-detail">
        <p class="project-desc">${p.desc}</p>
        <ul class="project-features">${p.features.map((f) => `<li>${f}</li>`).join("")}</ul>
        <p class="project-meta"><b>${p.tech.join(" · ")}</b><br>${p.platforms}</p>
      </div>
      ${p.link ? '<span class="project-arrow" aria-hidden="true">↗</span>' : '<span class="project-badge">Private</span>'}
    </${tag}>`;
  }).join("");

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

  $("#stack").innerHTML = STACK.map((g) =>
    `<div class="stack-group"><dt>${g.label}</dt><dd>${g.items.map((s) => `<span class="stack-item">${s}</span>`).join("")}</dd></div>`
  ).join("");

  const email = $("#email");
  email.textContent = EMAIL;
  email.href = `mailto:${EMAIL}`;

  /* ---------------- opening film ---------------- */
  // Plays full screen on arrival as the complete intro, with sound wherever the
  // browser allows it. When it ends it fades away and the hero animates in.
  const intro = {};
  intro.done = new Promise((resolve) => (intro.resolve = resolve));
  const filmEl = $("#introFilm");
  const filmVideo = $("#introVideo");
  const filmOn = document.documentElement.classList.contains("film-on");
  if (!filmOn) {
    filmVideo.removeAttribute("src");
    filmVideo.preload = "none";
    intro.resolve();
  } else {
    let finished = false;
    // browsers may refuse sound until the visitor interacts; the first click,
    // tap or key press anywhere then turns it on
    const unmuteOnGesture = () => { filmVideo.muted = false; };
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

    // try with sound first; if the browser says no, play silently and wait for a gesture
    filmVideo.muted = false;
    filmVideo.play().catch(() => {
      filmVideo.muted = true;
      ["pointerdown", "keydown", "touchstart"].forEach((t) => document.addEventListener(t, unmuteOnGesture, true));
      filmVideo.play().catch(finish);       // can't play at all (e.g. power saving): go straight to the site
    });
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

    // ---- My Services motion: card highlight, parallax numbers, gentle 3D tilt ----
    const cards = [...document.querySelectorAll(".svc-card")];
    document.querySelectorAll(".svc").forEach((art) => {
      const id = art.dataset.id;
      ScrollTrigger.create({
        trigger: art, start: "top 60%", end: "bottom 40%",
        onToggle: (st) => cards.forEach((c) => c.classList.toggle("active", st.isActive && c.dataset.id === id)),
      });
      gsap.fromTo(art.querySelector(".svc-num"), { yPercent: 30 }, {
        yPercent: -30, ease: "none",
        scrollTrigger: { trigger: art, start: "top bottom", end: "bottom top", scrub: true },
      });
      gsap.fromTo(art.querySelector(".svc-media"), { y: 40 }, {
        y: -40, ease: "none",
        scrollTrigger: { trigger: art, start: "top bottom", end: "bottom top", scrub: true },
      });
      gsap.from([...art.querySelectorAll(".svc-title, .svc-desc, .svc-tags li, .svc-cta")], {
        opacity: 0, y: 24, duration: 0.9, ease: "power3.out", stagger: 0.05,
        scrollTrigger: { trigger: art, start: "top 72%", once: true },
      });
      gsap.from(art.querySelector(".svc-tilt"), {
        opacity: 0, scale: 0.94, duration: 1.2, ease: "power3.out",
        scrollTrigger: { trigger: art, start: "top 80%", once: true },
      });

      // tilt + light that follows the mouse (desktop, paused while the video plays)
      const tilt = art.querySelector(".svc-tilt");
      const player = art.querySelector(".player");
      if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
      const rx = gsap.quickTo(tilt, "rotationX", { duration: 0.6, ease: "power3.out" });
      const ry = gsap.quickTo(tilt, "rotationY", { duration: 0.6, ease: "power3.out" });
      tilt.addEventListener("pointermove", (e) => {
        const r = tilt.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        player.style.setProperty("--gx", `${(x + 0.5) * 100}%`);
        player.style.setProperty("--gy", `${(y + 0.5) * 100}%`);
        if (art.classList.contains("is-playing") || document.fullscreenElement) { rx(0); ry(0); return; }
        rx(-y * 5); ry(x * 7);
      });
      tilt.addEventListener("pointerleave", () => { rx(0); ry(0); });
    });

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

/* ============================================================
   RALPH ANTHONY SEGADOR — portfolio script
   Builds every section from content.js, runs the opening film,
   the video players, the inquiry form, and the scroll motion.
   ============================================================ */

(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion) document.documentElement.classList.add("js");

  /* ================= HERO ================= */
  const heroName = $("#heroName");
  heroName.innerHTML = [...HERO.name].map((ch) => `<span class="nl"><span class="nli">${ch}</span></span>`).join("");
  $("#heroRole").textContent = HERO.role;
  $("#heroIntro").innerHTML = HERO.intro;
  $("#heroPoints").innerHTML = HERO.points.map((p) => `<li>${p}</li>`).join("");
  $("#heroStats").innerHTML = HERO.stats.map((s) => `<li>${s}</li>`).join("");
  $("#heroAvail").textContent = HERO.available;
  $("#heroAvailNote").textContent = HERO.availableNote;
  $("#footAvail").textContent = `${HERO.available} · ${HERO.availableNote}`;

  // the portrait can be a picture or a looping video (for an animated version)
  const isVideo = /\.(webm|mp4|mov)(\?|$)/i.test(HERO.portrait);
  $("#heroPortrait").innerHTML = isVideo
    ? `<video src="${HERO.portrait}" autoplay muted loop playsinline aria-label="Ralph Anthony Segador"></video>`
    : `<div class="char-tilt" id="charTilt"><div class="char" style="--src:url('${HERO.portrait}')">
         <div class="char-aura" aria-hidden="true"></div>
         <div class="char-rim" aria-hidden="true"></div>
         <img src="${HERO.portrait}" alt="Ralph Anthony Segador" fetchpriority="high">
         <div class="char-sheen" aria-hidden="true"></div>
       </div></div>`;

  // size the big name so its letters span the stage exactly
  const stageEl = $(".hero-stage");
  const sizeName = () => {
    heroName.style.setProperty("--name-size", "100px");
    heroName.style.justifyContent = "flex-start";
    const textW = $$(".nl", heroName).reduce((t, el) => t + el.getBoundingClientRect().width, 0);
    heroName.style.justifyContent = "";
    const avail = heroName.getBoundingClientRect().width;
    const byWidth = (avail / textW) * 100 * 0.995;
    const byHeight = stageEl.getBoundingClientRect().height * 0.46;
    heroName.style.setProperty("--name-size", Math.min(byWidth, byHeight) + "px");
    document.documentElement.style.setProperty("--name-size", Math.min(byWidth, byHeight) + "px");
  };

  /* ================= STATEMENT ================= */
  const words = (t, cls) => t.split(" ").map((w) => `<span class="w">${w}</span>`).join(" ");
  $("#statementText").innerHTML = `${words(STATEMENT.lead)} <span class="end">${words(STATEMENT.end)}</span>`;
  $("#chips").innerHTML = CHIPS.map((c) => `<li class="reveal">${c}</li>`).join("");
  $("#trio").innerHTML = TRIO.map((t) => `<div class="trio-item reveal"><h3>${t.title}</h3><p>${t.text}</p></div>`).join("");

  /* ================= SERVICES ================= */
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
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  };

  $("#svcIndex").innerHTML = SERVICES.map((s) => `
    <a class="svc-card reveal" href="#svc-${s.id}" data-id="${s.id}">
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
        ${[].concat(s.description).map((d) => `<p class="svc-desc">${d}</p>`).join("")}
        <ul class="svc-tags">${s.tags.map((t) => `<li>${t}</li>`).join("")}</ul>
        <a class="svc-cta" href="#contact" data-form="${s.form}">Start a project <span aria-hidden="true">→</span></a>
      </div>
    </article>`).join("");

  // "Start a project" pre-selects the matching service in the inquiry form
  $$(".svc-cta").forEach((a) => a.addEventListener("click", () => {
    const sel = $("#serviceSelect");
    if (sel) sel.value = a.dataset.form;
  }));

  // ---- video players: one plays at a time, pause when scrolled away ----
  const players = $$(".player");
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
    const wake = () => {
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

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting && !document.fullscreenElement) en.target.querySelector("video").pause();
    }), { threshold: 0.5 });
    players.forEach((p) => io.observe(p));
  }

  /* ================= WORK ================= */
  const total = String(PROJECTS.length).padStart(2, "0");
  $("#workCount").textContent = `(${PROJECTS.length + (typeof CONCEPTS !== "undefined" ? CONCEPTS.length : 0)})`;
  /* all 20 projects (carousel and grid) live in carousel.js */


  /* ================= ABOUT ================= */
  $("#aboutCopy").innerHTML = ABOUT.map((p) => `<p>${p}</p>`).join("");
  $("#nowList").innerHTML = NOW.map((n) => `<li><strong>${n.role}</strong><span>${n.org}</span><em>${n.since}</em></li>`).join("");
  $("#eduList").innerHTML = EDUCATION.map((n) => `<li><strong>${n.title}</strong><span>${n.org}</span><em>${n.year}</em></li>`).join("");
  /* Skills & tools are built by tools.js */
  $("#journeyList").innerHTML = JOURNEY.map((s) => `
    <li class="step reveal">
      <span class="step-year">${s.year}</span>
      <h3 class="step-title">${s.title}</h3>
      <p class="step-desc">${s.desc}</p>
    </li>`).join("");

  /* ================= FAQ ================= */
  // two columns, half the questions in each
  const faqItem = (f, i) => `
    <details class="faq-item reveal"${i === 0 ? " open" : ""}>
      <summary>${f.q}<span class="faq-icon" aria-hidden="true"></span></summary>
      <div class="faq-answer"><p>${f.a}</p></div>
    </details>`;
  const faqHalf = Math.ceil(FAQ.length / 2);
  $("#faqList").innerHTML = [FAQ.slice(0, faqHalf), FAQ.slice(faqHalf)]
    .map((col, c) => `<div class="faq-col">${col.map((f, i) => faqItem(f, c * faqHalf + i)).join("")}</div>`).join("");
  // smooth open/close
  $$(".faq-item").forEach((d) => {
    const sum = d.querySelector("summary");
    const body = d.querySelector(".faq-answer");
    sum.addEventListener("click", (e) => {
      if (reduceMotion || !body.animate) return;
      e.preventDefault();
      if (d.open) {
        const h = body.offsetHeight;
        body.animate([{ height: h + "px", opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 320, easing: "cubic-bezier(.2,.7,.2,1)" })
          .onfinish = () => { d.open = false; };
      } else {
        d.open = true;
        const h = body.offsetHeight;
        body.animate([{ height: "0px", opacity: 0 }, { height: h + "px", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.2,.7,.2,1)" });
      }
    });
  });

  /* ================= CONTACT & FOOTER ================= */
  const email = $("#email");
  email.textContent = EMAIL;
  email.href = `mailto:${EMAIL}`;
  const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;
  const ext = (href) => (href.startsWith("http") ? ' target="_blank" rel="noopener"' : "");
  // footer contact links, each with its own icon
  $("#footSocial").innerHTML = CONTACTS.map((c) =>
    `<a class="soc" href="${c.href}"${ext(c.href)}>${icon(c.icon)}<span>${c.label}</span></a>`).join("");
  // floating message buttons on the side
  $("#msgDock").innerHTML = MESSAGE_DOCK.map((d) => {
    const c = CONTACTS.find((x) => x.label === d.contact);
    if (!c) return "";
    return `<a class="dock-btn" href="${c.href}"${ext(c.href)} style="--brand:${d.color}" aria-label="${d.text}">
      ${icon(c.icon)}<span class="dock-tip">${d.text}</span></a>`;
  }).join("");
  // phones: one chat button opens the four options
  const dock = $("#msgDock");
  dock.insertAdjacentHTML("beforeend", `<button class="dock-toggle" type="button" aria-label="Message me" aria-expanded="false">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C6.9 3 3 6.6 3 11.2c0 2.5 1.2 4.8 3.2 6.3V21l3-1.6c.9.2 1.8.4 2.8.4 5.1 0 9-3.6 9-8.4S17.1 3 12 3z" fill="currentColor"/></svg>
    <svg class="x" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>`);
  const dockToggle = dock.querySelector(".dock-toggle");
  dockToggle.addEventListener("click", () => {
    const open = dock.classList.toggle("open");
    dockToggle.setAttribute("aria-expanded", open);
  });
  document.addEventListener("click", (e) => {
    if (!dock.contains(e.target)) { dock.classList.remove("open"); dockToggle.setAttribute("aria-expanded", "false"); }
  });
  // step aside at the footer, where the same links are listed
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([en]) => dock.classList.toggle("at-footer", en.isIntersecting), { threshold: 0.15 })
      .observe($(".footer"));
  }
  $("#year").textContent = new Date().getFullYear();

  /* ================= OPENING FILM ================= */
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
      intro.resolve();
      const hide = () => { filmEl.hidden = true; filmVideo.pause(); };
      if (window.gsap) {
        gsap.to(filmEl, { opacity: 0, scale: 1.04, duration: 1.1, ease: "power2.inOut", onComplete: hide });
        gsap.to(filmVideo, { volume: 0, duration: 0.9 });
      } else hide();
    };
    // Skip intro: stop the film now (sound and download too) and go straight to the site
    const skip = () => {
      if (finished) return;
      filmVideo.pause();
      filmVideo.muted = true;
      finish();
      gsap.set(filmVideo, { volume: 0 });
      // drop the source so the rest of the video stops downloading
      setTimeout(() => { filmVideo.querySelectorAll("source").forEach((so) => so.remove()); filmVideo.removeAttribute("src"); filmVideo.load(); }, 1200);
    };
    const skipBtn = $("#filmSkip");
    if (skipBtn) skipBtn.addEventListener("click", (e) => { e.stopPropagation(); skip(); });
    const onKey = (e) => { if (e.key === "Escape") skip(); };
    document.addEventListener("keydown", onKey);
    intro.done.then(() => document.removeEventListener("keydown", onKey));
    filmVideo.addEventListener("timeupdate", () => {
      const d = filmVideo.duration || 15;
      $("#filmBar").style.transform = `scaleX(${filmVideo.currentTime / d})`;
      if (filmVideo.currentTime > d - 0.9) finish();
    });
    filmVideo.addEventListener("ended", finish);
    filmVideo.addEventListener("error", finish);
    filmVideo.muted = false;
    filmVideo.play().catch(() => {
      filmVideo.muted = true;
      ["pointerdown", "keydown", "touchstart"].forEach((t) => document.addEventListener(t, unmuteOnGesture, true));
      filmVideo.play().catch(finish);
    });
    setTimeout(finish, 20000);
  }

  /* ================= INQUIRY FORM ================= */
  const form = $("#inquiry");
  const status = $("#formStatus");
  $("#serviceSelect").innerHTML = '<option value="" disabled selected>Choose one</option>' +
    CONTACT_FORM.services.map((s) => `<option>${s}</option>`).join("");
  const setStatus = (msg, kind) => { status.textContent = msg; status.dataset.kind = kind || ""; };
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
    if (data.botcheck) return;
    const subject = `New inquiry: ${data.service} (from ${data.name})`;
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
          access_key: CONTACT_FORM.accessKey, subject, from_name: "Portfolio inquiry", replyto: data.email,
          name: data.name, email: data.email, service: data.service, message: data.message,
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

  /* ================= MARQUEE ================= */
  const mqRow = (list) => {
    // each letter is its own span (so it can shimmer), kept together inside one phrase so spaces stay
    const chars = (t) => [...t].map((c) => (c === " " ? '<span class="mq-sp"> </span>' : `<span class="mq-ch">${c}</span>`)).join("");
    const one = list.map((t) => `<span class="mq-item"><span class="mq-txt">${chars(t)}</span><span class="mq-star">✦</span></span>`).join("");
    return `<div class="mq-set">${one}</div><div class="mq-set" aria-hidden="true">${one}</div>`;
  };
  if (typeof MARQUEE !== "undefined") { $("#mqA").innerHTML = mqRow(MARQUEE.a); $("#mqB").innerHTML = mqRow(MARQUEE.b); }


  // cards that get a glowing border following the mouse
  $$(".hero-card, .brand-card, .trio-item, .fact-group, .inquiry, .ccard").forEach((el) => el.classList.add("glow"));

  /* ================= RAS SEQUENCE ================= */
  const ras = $("#ras");
  $("#rasName").innerHTML = BRAND.name.map((line) =>
    `<span class="ras-line">${[...line].map((ch, i) =>
      `<span class="ras-l${i === 0 ? " ini" : ""}"><span class="ras-li">${ch}</span></span>`).join("")}</span>`).join("");
  $("#rasGhost").innerHTML = BRAND.words.map((w) => `<span>${w[0]}</span>`).join("");
  $("#rasFinal").innerHTML = BRAND.words.map((w) =>
    `<div class="ras-row"><span class="ri">${w[0]}</span><span class="rw">${w.slice(1)}</span></div>`).join("");
  $("#rasTag").textContent = BRAND.tagline;
  $("#rasMovers").innerHTML = BRAND.words.map((w) => `<span class="ras-mover">${w[0]}</span>`).join("");

  // size the three layouts (full name, RAS, the acronym) to fit the screen
  const sizeRas = () => {
    const probe = document.createElement("span");
    probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;font-family:var(--display);text-transform:uppercase;font-size:100px;line-height:.9";
    ras.appendChild(probe);
    const w = (txt, ls) => { probe.style.letterSpacing = ls; probe.textContent = txt; return probe.getBoundingClientRect().width; };
    const W = ras.clientWidth, H = ras.clientHeight;
    const wName = Math.max(...BRAND.name.map((l) => w(l, ".01em")));
    const wRas = w(BRAND.words.map((x) => x[0]).join(""), ".02em");
    const wFin = Math.max(...BRAND.words.map((x) => w(x, "0")));
    probe.remove();
    ras.style.setProperty("--rf", Math.min((W * 0.86) / wName * 100, H * 0.25) + "px");
    ras.style.setProperty("--rb", Math.min((W * 0.5) / wRas * 100, H * 0.48) + "px");
    ras.style.setProperty("--rc", Math.min((W * 0.8) / wFin * 100, H * 0.19) + "px");
  };
  // where each initial sits in each layout, relative to the stage
  const M = { A: [], B: [], C: [], kB: 1, kC: 1 };
  const measureRas = () => {
    const base = ras.getBoundingClientRect();
    const rel = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - base.left, y: r.top - base.top }; };
    M.A = $$("#rasName .ras-l.ini").map(rel);
    M.B = $$("#rasGhost span").map(rel);
    M.C = $$("#rasFinal .ri").map(rel);
    const cs = getComputedStyle(ras);
    const rf = parseFloat(cs.getPropertyValue("--rf"));
    M.kB = parseFloat(cs.getPropertyValue("--rb")) / rf;
    M.kC = parseFloat(cs.getPropertyValue("--rc")) / rf;
  };

  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  const whenFonts = Promise.race([fontsReady, new Promise((r) => setTimeout(r, 2500))]);

  // no motion: everything shown as-is
  if (reduceMotion || !window.gsap || !window.ScrollTrigger) {
    $$("#statementText .w").forEach((w) => w.classList.add("lit"));
    const fit = () => { sizeName(); sizeRas(); };
    whenFonts.then(fit);
    window.addEventListener("resize", fit);
    return;
  }

  /* ================= MOTION ================= */
  gsap.registerPlugin(ScrollTrigger);

  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 });
    lenis.on("scroll", ScrollTrigger.update);
    window.__lenis = lenis;   // carousel.js pauses it while a preview is open
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  if (lenis && filmOn) { lenis.stop(); intro.done.then(() => lenis.start()); }

  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      const target = id === "#top" ? 0 : $(id);
      if (target === null) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { duration: 1.6, offset: id === "#top" ? 0 : -20 });
      else window.scrollTo({ top: target === 0 ? 0 : target.offsetTop, behavior: "smooth" });
    });
  });

  const start = () => {
    sizeName();
    ScrollTrigger.addEventListener("refreshInit", sizeName);

    // ---- hero entrance, after the opening film ----
    const heroIn = gsap.timeline({ paused: true, defaults: { ease: "power4.out" } });
    heroIn.from(".nli", { yPercent: 110, duration: 1.2, stagger: 0.06 }, 0.1);
    heroIn.from("#heroPortrait", { y: 80, opacity: 0, duration: 1.6, ease: "power3.out" }, 0.25);
    heroIn.from("#heroCard", { x: 40, opacity: 0, duration: 1.2, ease: "power3.out" }, 0.45);
    heroIn.from(".hero-bottom > *", { y: 20, opacity: 0, duration: 1, stagger: 0.08, ease: "power3.out" }, 0.7);
    heroIn.eventCallback("onComplete", () => ScrollTrigger.refresh());   // re-measure once the hero letters have landed
    intro.done.then(() => {
      heroIn.play();
      setTimeout(() => document.documentElement.classList.add("nav-ready"), 600);
    });

    // ---- hero slides off to the right, then the name breaks down into RAS ----
    sizeRas(); measureRas();
    ScrollTrigger.addEventListener("refreshInit", () => { sizeRas(); measureRas(); });
    const movers = $$(".ras-mover");
    const rnd = gsap.utils.random;
    const breakdown = (tl, t0) => {
      // the other letters drift away
      tl.fromTo("#rasName .ras-l:not(.ini) .ras-li", { opacity: 1, y: 0, rotation: 0, filter: "blur(0px)" }, {
        immediateRender: false,
        opacity: 0, y: () => rnd(60, 170), rotation: () => rnd(-28, 28), filter: "blur(6px)",
        duration: 0.8, ease: "power2.in", stagger: { each: 0.025, from: "random" },
      }, t0);
      // the three initials take over as movers, light up crimson and gather into RAS
      tl.set("#rasName .ras-l.ini .ras-li", { opacity: 0 }, t0 + 0.3);
      tl.set(movers, { opacity: 1 }, t0 + 0.3);
      movers.forEach((m, i) => {
        tl.fromTo(m, { x: () => M.A[i].x, y: () => M.A[i].y, scale: 1 },
          { x: () => M.B[i].x, y: () => M.B[i].y, scale: () => M.kB, duration: 1.1, ease: "power3.inOut", immediateRender: true }, t0 + 0.4);
        tl.to(m, { x: () => M.C[i].x, y: () => M.C[i].y, scale: () => M.kC, duration: 1.1, ease: "power3.inOut" }, t0 + 2.0);
      });
      tl.fromTo(movers, { color: "#ffffff", textShadow: "0 0 0px rgba(184,33,63,0), 0 0 0px rgba(223,127,143,0)" }, { color: "#b8213f", textShadow: "0 0 60px rgba(184,33,63,.55), 0 0 18px rgba(223,127,143,.45)", duration: 0.7 }, t0 + 0.7);
      // the rest of each word unrolls beside its initial
      tl.fromTo("#rasFinal .rw", { clipPath: "inset(0 100% 0 0)", x: -20 },
        { clipPath: "inset(0 0% 0 0)", x: 0, duration: 0.9, stagger: 0.18, ease: "power2.out" }, t0 + 2.95);
      tl.fromTo("#rasTag", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6 }, t0 + 3.4);
      tl.to({}, { duration: 0.7 });                 // hold the finished brand for a moment
    };
    const introMM = gsap.matchMedia();
    introMM.add("(min-width: 861px)", () => {
      const wrap = $("#introWrap");
      wrap.classList.add("layered");
      sizeRas(); measureRas();
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: wrap, start: "top top", end: "+=420%", pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      // where each hero letter sits compared with its twin in the full name (RALPH stays behind)
      const twins = $$("#rasName .ras-line:first-child .ras-li");
      const twinBoxes = $$("#rasName .ras-line:first-child .ras-l");
      const heroLetters = $$("#heroName .nli");
      const F = { d: [] };
      const measureTwins = () => {
        const base = ras.getBoundingClientRect();
        const rf = parseFloat(getComputedStyle(ras).getPropertyValue("--rf"));
        const fh = parseFloat(getComputedStyle(heroName).fontSize);
        F.d = twinBoxes.map((tb, i) => {
          const h = heroLetters[i] ? heroLetters[i].getBoundingClientRect() : null;
          const r = tb.getBoundingClientRect();
          if (!h) return { x: 0, y: 0, k: 1 };
          return { x: h.left - r.left, y: (h.top - base.top) - (r.top - base.top) - 0.04 * fh, k: fh / rf };
        });
      };
      measureTwins();
      ScrollTrigger.addEventListener("refreshInit", measureTwins);
      const sameName = twins.length === heroLetters.length;
      gsap.set(twins, { transformOrigin: "0 0" });

      // 1. photo, card and buttons are wiped away from left to right, a crimson light riding the edge
      tl.fromTo(".hero", { clipPath: "inset(0% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 100%)", duration: 1.4, ease: "power2.inOut" }, 0);
      tl.fromTo(".hero-stage, .hero-card", { x: 0 }, { x: 120, duration: 1.4, ease: "power2.in" }, 0);
      tl.fromTo("#wipeLine", { left: "0%", opacity: 0 }, { left: "100%", opacity: 1, duration: 1.4, ease: "power2.inOut" }, 0);
      tl.to("#wipeLine", { opacity: 0, duration: 0.2 }, 1.25);
      // 2. RALPH stays behind: its twin takes over the hero letters, then settles into the full name
      if (sameName) {
        tl.set("#heroName", { opacity: 0 }, 0.001);
        tl.fromTo(twins, { opacity: 0 }, { opacity: 1, duration: 0.001 }, 0.001);
        twins.forEach((t, i) => {
          tl.fromTo(t, { x: () => F.d[i].x, y: () => F.d[i].y, scale: () => F.d[i].k },
            { x: 0, y: 0, scale: 1, duration: 1.2, ease: "power3.inOut", immediateRender: true }, 0.3);
        });
      } else {
        tl.fromTo(twins, { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, stagger: 0.03 }, 0.6);
      }
      // 3. ANTHONY and SEGADOR rise in underneath
      tl.fromTo("#rasName .ras-line:not(:first-child) .ras-li", { yPercent: 80, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.6, stagger: 0.035, ease: "power3.out" }, 1.05);
      tl.fromTo("#rasKicker", { opacity: 0 }, { opacity: 1, duration: 0.5 }, 1.3);
      breakdown(tl, 2.1);
      return () => { wrap.classList.remove("layered"); gsap.set([".hero", ".hero-stage", ".hero-card", "#heroName"], { clearProps: "all" }); ScrollTrigger.removeEventListener("refreshInit", measureTwins); };
    });
    introMM.add("(max-width: 860px)", () => {
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: "#ras", start: "top top", end: "+=300%", pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      tl.fromTo("#rasKicker", { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0);
      breakdown(tl, 0.3);
    });

    // ---- statement: words light up as you read ----
    const ws = $$("#statementText .w");
    ScrollTrigger.create({
      trigger: "#statementText", start: "top 82%", end: "bottom 50%", scrub: true,
      onUpdate: (st) => {
        const n = Math.round(st.progress * ws.length);
        ws.forEach((w, i) => w.classList.toggle("lit", i < n));
      },
    });

    // ---- work cards stack on top of each other (desktop) ----
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1101px)", () => {
      const cards = $$(".wcard");
      cards.slice(0, -1).forEach((card, i) => {
        gsap.to(card, {
          scale: 0.93, "--dim": 0.6, ease: "none",
          scrollTrigger: { trigger: cards[i + 1], start: "top bottom", end: "top 86px", scrub: true },
        });
      });
    });

    // ---- services: card highlight, parallax numbers, gentle 3D tilt ----
    const cards = $$(".svc-card");
    $$(".svc").forEach((art) => {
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
      gsap.from(art.querySelectorAll(".svc-title, .svc-desc, .svc-tags li, .svc-cta"), {
        opacity: 0, y: 24, duration: 0.9, ease: "power3.out", stagger: 0.05,
        scrollTrigger: { trigger: art, start: "top 72%", once: true },
      });
      gsap.from(art.querySelector(".svc-tilt"), {
        opacity: 0, scale: 0.94, duration: 1.2, ease: "power3.out",
        scrollTrigger: { trigger: art, start: "top 80%", once: true },
      });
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

    // ---- nav: hides while scrolling down, comes back when scrolling up ----
    const nav = $("#nav");
    ScrollTrigger.create({
      start: 0, end: "max",
      onUpdate: (st) => nav.classList.toggle("is-hidden", st.direction === 1 && st.scroll() > window.innerHeight * 0.8),
    });
    // highlight the section you're in
    const links = $$(".nav-pill a");
    links.forEach((l) => {
      const sec = $(l.getAttribute("href"));
      if (!sec) return;
      ScrollTrigger.create({
        trigger: sec, start: "top 50%", end: "bottom 50%",
        onToggle: (st) => l.classList.toggle("active", st.isActive),
      });
    });

    // background glows drift as you move down the page
    ScrollTrigger.create({ start: 0, end: "max", onUpdate: (st) => document.documentElement.style.setProperty("--sp", st.progress.toFixed(4)) });

    gsap.to("#progressBar", { scaleY: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });

    $$(".reveal").forEach((el) => {
      gsap.to(el, {
        opacity: 1, y: 0, duration: 1.1, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 90%", once: true },
      });
    });

    /* ================= PREMIUM MOTION ================= */
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    // ---- marquee: two rows drifting in opposite directions, faster when you scroll ----
    const tracks = [
      { el: $("#mqA"), dir: -1, x: 0 },
      { el: $("#mqB"), dir: 1, x: 0 },
    ].filter((t) => t.el && t.el.firstElementChild);
    let boost = 0;
    if (lenis) lenis.on("scroll", (e) => { boost = Math.min(Math.abs(e.velocity) * 0.9, 18); });
    gsap.ticker.add((time, dt) => {
      boost *= 0.92;
      tracks.forEach((t) => {
        const w = t.el.firstElementChild.offsetWidth;
        if (!w) return;
        t.x += t.dir * (0.045 * dt + boost);
        if (t.x <= -w) t.x += w;
        if (t.x > 0) t.x -= w;
        t.el.style.transform = `translate3d(${t.x}px,0,0)`;
      });
    });
    gsap.from(".mq-row", {
      opacity: 0, y: 40, duration: 1.2, stagger: 0.12, ease: "power3.out",
      scrollTrigger: { trigger: ".marquee", start: "top 85%", once: true },
    });

    // ---- section titles rise out of a mask ----
    // (the titles that the section swipes build out of flying letters only rise on small screens)
    const SWIPES = [["#services", "#work", "#workTitle"], ["#work", "#about", "#aboutTitle"], ["#about", "#contact", "#qcTitle"]]
      .map(([a, b, t]) => [$(a), $(b), $(t)]).filter((x) => x.every(Boolean) && x[0].nextElementSibling === x[1]);
    const swipeTitles = new Set(SWIPES.map((x) => x[2]));
    const riseMM = gsap.matchMedia();
    $$(".sec-title, .services-head h2, .contact-title").forEach((h) => {
      h.classList.remove("reveal"); h.style.opacity = ""; h.style.transform = "";
      h.innerHTML = `<span class="rise-mask"><span class="rise-inner">${h.innerHTML}</span></span>`;
      const rise = () => gsap.from(h.querySelector(".rise-inner"), {
        yPercent: 105, rotate: 2, duration: 1.3, ease: "power4.out",
        scrollTrigger: { trigger: h, start: "top 88%", once: true },
      });
      if (swipeTitles.has(h)) riseMM.add("(max-width: 860px)", rise); else rise();
    });

    /* ================= SECTION SWIPES =================
       The Hero's transition, used between Services, Selected work, About and Questions & contact:
       when you reach the end of a section it holds still and is wiped away from left to right behind
       a crimson light, while the next section comes up underneath. The letters needed for the next
       title are picked out of the text still on screen; they leave with nothing else, fly across and
       become that title. Letters the old section didn't have rise into place. Scrolls both ways. */
    // the next titles, one span per letter (words kept whole so they never break across lines)
    const splitTitle = (h) => {
      const walk = (node) => {
        [...node.childNodes].forEach((n) => {
          if (n.nodeType === 1) { if (n.tagName !== "SUP") walk(n); return; }
          if (n.nodeType !== 3 || !n.data.trim()) return;
          const frag = document.createDocumentFragment();
          n.data.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement("span"); w.className = "tw";
            [...part].forEach((ch) => { const l = document.createElement("span"); l.className = "tl"; l.textContent = ch; w.appendChild(l); });
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        });
      };
      walk(h);
      return $$(".tl", h);
    };
    const swipeMM = gsap.matchMedia();
    swipeMM.add("(min-width: 861px) and (prefers-reduced-motion: no-preference)", () => {
      const layer = document.createElement("div"); layer.className = "swipe-layer"; layer.setAttribute("aria-hidden", "true");
      document.body.appendChild(layer);
      const clamp01 = (v) => Math.max(0, Math.min(1, v));
      const inOut = gsap.parseEase("power3.inOut"), out = gsap.parseEase("power3.out");
      const cleanups = [];
      // each section's visible strip: the swipe out of it moves its left edge, the swipe into it its right edge
      // (Selected work and About are both, so the two swipes share one clip instead of overwriting each other)
      const clips = new Map();
      const clipOf = (el) => { if (!clips.has(el)) clips.set(el, { lc: 0, rc: 0 }); return clips.get(el); };
      const applyClip = (el) => {
        const c = clipOf(el);
        el.style.clipPath = c.lc < 0.01 && c.rc < 0.01 ? "" : `inset(0% ${c.rc.toFixed(3)}% 0% ${c.lc.toFixed(3)}%)`;
      };
      // a re-measure (ScrollTrigger.refresh: window resized, Selected work switched view, the page's height changed)
      // rewinds and replays every swipe, and a swipe that's already finished replays without telling its clip.
      // The section it hid then showed again, and scrolling back up found Services painted over Selected work.
      // So once a re-measure is done, put every clip back where its swipe says it is.
      const reapplyClips = () => clips.forEach((c, el) => applyClip(el));
      ScrollTrigger.addEventListener("refresh", reapplyClips);
      cleanups.push(() => ScrollTrigger.removeEventListener("refresh", reapplyClips));

      // letters handed over to a traveller: hidden by a text highlight (::highlight(sw-off) in swipe.css), or in
      // browsers without highlights by a span around the letter
      const HL = !!(window.CSS && CSS.highlights && window.Highlight);
      const offHL = HL ? new Highlight() : null;
      if (HL) CSS.highlights.set("sw-off", offHL);
      const hideSrc = (x, on) => {
        if (x.rg) { if (on) offHL.add(x.rg); else offHL.delete(x.rg); }
        else x.span.classList.toggle("sw-off", on);
      };
      SWIPES.forEach(([A, B, title]) => {
        const letters = $$(".tl", title).length ? $$(".tl", title) : splitTitle(title);
        const kids = [...A.children];
        const line = document.createElement("span"); line.className = "swipe-line"; line.setAttribute("aria-hidden", "true");
        document.body.appendChild(line);
        let pairs = [], loose = [], srcs = [];

        // characters of the old section that are on screen right now, with where and how big they are
        const visibleChars = (wanted) => {
          const vw = innerWidth, vh = innerHeight, out = [];
          const tw = document.createTreeWalker(A, NodeFilter.SHOW_TEXT, {
            acceptNode: (n) => {
              const el = n.parentElement;
              if (!el || !n.data.trim() || el.closest("script, style, svg, canvas, select, textarea, .sr-only, .hp")) return NodeFilter.FILTER_REJECT;
              const r = el.getBoundingClientRect();
              if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw || !r.width) return NodeFilter.FILTER_REJECT;
              if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return NodeFilter.FILTER_REJECT;
              return NodeFilter.FILTER_ACCEPT;
            },
          });
          const range = document.createRange();
          for (let n = tw.nextNode(); n; n = tw.nextNode()) {
            const fs = parseFloat(getComputedStyle(n.parentElement).fontSize) || 16;
            if (fs < 11) continue;
            for (let i = 0; i < n.data.length; i++) {
              const ch = n.data[i];
              if (!wanted.has(ch.toLowerCase())) continue;
              range.setStart(n, i); range.setEnd(n, i + 1);
              const r = range.getBoundingClientRect();
              if (!r.width || r.top < 0 || r.bottom > vh || r.left < 0 || r.right > vw) continue;
              out.push({ node: n, i, ch, fs, x: r.left });
            }
          }
          return out;
        };

        // pick a letter on screen for each letter of the next title and hand it to a traveller
        const setup = () => {
          teardown();
          const keep = kids.map((k) => gsap.getProperty(k, "x"));
          gsap.set(kids, { x: 0 });                                    // measure where things sit before they slide
          const wanted = new Set(letters.map((l) => l.textContent.toLowerCase()));
          const cands = visibleChars(wanted);
          const used = new Set(), chosen = [];
          letters.forEach((l) => {
            const c = l.textContent, tx = l.getBoundingClientRect().left;
            let best = null, bs = Infinity;
            cands.forEach((k, ki) => {
              if (used.has(ki) || k.ch.toLowerCase() !== c.toLowerCase()) return;
              const score = (k.ch === c ? 0 : 1e6) - Math.round(k.fs / 4) * 1e4 + Math.abs(k.x - tx);
              if (score < bs) { bs = score; best = ki; }
            });
            if (best === null) { loose.push(l); return; }
            used.add(best); chosen.push({ l, k: cands[best] });
          });
          // hide each chosen character where it sits. Where the browser can, that's a text highlight over just that
          // character, which leaves the text exactly as it was; wrapping letters in spans instead can re-wrap a line
          // (a title gaining a line makes the page taller behind the scroll animations' backs, and the next
          // re-measure, e.g. switching Selected work between grid and carousel, lurches the page)
          if (HL) chosen.forEach((c) => {
            const rg = new Range(); rg.setStart(c.k.node, c.k.i); rg.setEnd(c.k.node, c.k.i + 1);
            c.src = { rg, el: c.k.node.parentElement };
          });
          else {
            const byNode = new Map();
            chosen.forEach((c) => { if (!byNode.has(c.k.node)) byNode.set(c.k.node, []); byNode.get(c.k.node).push(c); });
            [...byNode.values()].flatMap((list) => list.sort((p, q) => q.k.i - p.k.i)).forEach((c) => {   // last ones first, so the positions stay right
              const { node, i } = c.k;
              let span;
              if (node.parentElement.classList.contains("sw-src") && node.data.length === 1) span = node.parentElement;
              else {
                if (i + 1 < node.data.length) node.splitText(i + 1);
                const mid = i > 0 ? node.splitText(i) : node;
                span = document.createElement("span"); span.className = "sw-src";
                mid.replaceWith(span); span.appendChild(mid);
              }
              c.src = { span, el: span };
            });
          }
          chosen.forEach((c) => {
            const r = (c.src.rg || c.src.span).getBoundingClientRect(), cs = getComputedStyle(c.src.el), ts = getComputedStyle(c.l);
            const mv = document.createElement("div"); mv.className = "sw-mv";
            const a = document.createElement("span"); a.className = "a"; a.textContent = c.k.ch;
            const b = document.createElement("span"); b.className = "b"; b.textContent = c.l.textContent;
            const tfs = parseFloat(ts.fontSize);
            mv.style.fontSize = tfs + "px";
            Object.assign(a.style, { fontFamily: cs.fontFamily, fontWeight: cs.fontWeight, fontStyle: cs.fontStyle, color: cs.color, fontSize: tfs + "px" });
            Object.assign(b.style, { fontFamily: ts.fontFamily, fontWeight: ts.fontWeight, fontStyle: ts.fontStyle, color: ts.color, fontSize: tfs + "px" });
            mv.append(a, b); layer.appendChild(mv);
            pairs.push({ l: c.l, src: c.src, mv, a, b, sx: r.left, sy: r.top, k0: parseFloat(cs.fontSize) / tfs });
            srcs.push(c.src);
          });
          kids.forEach((k, i) => gsap.set(k, { x: keep[i] }));
          render(tl.time());
        };
        const teardown = () => {
          pairs.forEach((p) => p.mv.remove());
          srcs.forEach((x) => hideSrc(x, false));
          letters.forEach((l) => { l.style.opacity = ""; l.style.transform = ""; });
          pairs = []; loose = []; srcs = [];
        };

        // where everything is at time t of the swipe (0 … 1.6)
        const render = (t) => {
          const m = clamp01((t - 0.3) / 1.2), e = inOut(m);
          const fade = clamp01((m - 0.15) / 0.6);
          pairs.forEach((p) => {
            hideSrc(p.src, t > 0.001);
            if (t <= 0.001 || m >= 1) { p.mv.style.display = "none"; p.l.style.opacity = m >= 1 ? "1" : "0"; return; }
            const r = p.l.getBoundingClientRect();                     // the title is still rising, so aim at where it is now
            const k = p.k0 + (1 - p.k0) * e;
            p.mv.style.display = "block";
            p.mv.style.transform = `translate(${p.sx + (r.left - p.sx) * e}px, ${p.sy + (r.top - p.sy) * e}px) scale(${k})`;
            p.a.style.opacity = 1 - fade; p.b.style.opacity = fade;
            p.l.style.opacity = "0";
          });
          const q = out(clamp01((t - 1.05) / 0.5));
          loose.forEach((l) => { l.style.opacity = q; l.style.transform = q >= 1 ? "" : `translateY(${(1 - q) * 0.8}em)`; });
        };

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: A, start: "bottom bottom", end: "+=100%", pin: true, pinSpacing: false, scrub: 1,
            invalidateOnRefresh: true, anticipatePin: 1,
            onToggle: (st) => { if (st.isActive) setup(); },
            onRefresh: (st) => { if (st.isActive) setup(); },
          },
          onUpdate: () => render(tl.time()),
        });
        // 1. the old section is wiped away from left to right, a crimson light riding the edge,
        //    and the next one is revealed behind the same edge
        tl.fromTo(clipOf(A), { lc: 0 }, { lc: 100, duration: 1.4, ease: "power2.inOut", onUpdate: () => applyClip(A) }, 0);
        tl.fromTo(clipOf(B), { rc: 100 }, { rc: 0, duration: 1.4, ease: "power2.inOut", onUpdate: () => applyClip(B) }, 0);
        tl.fromTo(kids, { x: 0 }, { x: 120, duration: 1.4, ease: "power2.in" }, 0);
        tl.fromTo(line, { left: "0%", opacity: 0 }, { left: "100%", opacity: 1, duration: 1.4, ease: "power2.inOut" }, 0);
        tl.to(line, { opacity: 0, duration: 0.2 }, 1.25);
        tl.to({}, { duration: 0.2 }, 1.4);                              // a moment for the letters to land
        applyClip(A); applyClip(B);
        cleanups.push(() => { teardown(); line.remove(); });
      });
      return () => { cleanups.forEach((f) => f()); layer.remove(); if (HL) CSS.highlights.delete("sw-off"); clips.forEach((c, el) => { el.style.clipPath = ""; }); };
    });

    if (finePointer) {
      // ---- hero: spotlight + character and name drift against each other ----
      const panel = $("#heroPanel"), tiltEl = $("#charTilt");
      const cx = tiltEl ? gsap.quickTo(tiltEl, "x", { duration: 1.2, ease: "power3.out" }) : null;
      const cy = tiltEl ? gsap.quickTo(tiltEl, "y", { duration: 1.2, ease: "power3.out" }) : null;
      const cr = tiltEl ? gsap.quickTo(tiltEl, "rotationY", { duration: 1.2, ease: "power3.out" }) : null;
      const nx = gsap.quickTo("#heroName", "x", { duration: 1.4, ease: "power3.out" });
      if (tiltEl) gsap.set(tiltEl.parentElement, { perspective: 1200 });
      panel.addEventListener("pointermove", (e) => {
        const r = panel.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        panel.style.setProperty("--mx", `${x * 100}%`);
        panel.style.setProperty("--my", `${y * 100}%`);
        if (cx) { cx((x - 0.5) * 26); cy((y - 0.5) * 12); cr((x - 0.5) * 6); }
        nx((x - 0.5) * -18);
      });
      panel.addEventListener("pointerleave", () => { if (cx) { cx(0); cy(0); cr(0); } nx(0); });

      // ---- glow borders follow the mouse ----
      document.addEventListener("pointermove", (e) => {
        const g = e.target.closest && e.target.closest(".glow");
        if (!g) return;
        const r = g.getBoundingClientRect();
        g.style.setProperty("--gx", `${e.clientX - r.left}px`);
        g.style.setProperty("--gy", `${e.clientY - r.top}px`);
      }, { passive: true });

      // ---- magnetic buttons ----
      $$(".btn-accent, .btn-light, .nav-cta, .footer-email").forEach((b) => {
        const mx = gsap.quickTo(b, "x", { duration: 0.5, ease: "power3.out" });
        const my = gsap.quickTo(b, "y", { duration: 0.5, ease: "power3.out" });
        b.addEventListener("pointermove", (e) => {
          const r = b.getBoundingClientRect();
          mx((e.clientX - r.left - r.width / 2) * 0.25);
          my((e.clientY - r.top - r.height / 2) * 0.35);
        });
        b.addEventListener("pointerleave", () => { mx(0); my(0); });
      });

      // ---- cards tilt toward wherever the mouse points ----
      const TILT = [
        [".trio-item, .svc-card", 9],             // (the About fact lists stay still)
        [".ccard", 5],
        [".hero-card", 6],
        [".wcard", 3.5],
      ];
      TILT.forEach(([sel, max]) => $$(sel).forEach((card) => {
        gsap.set(card, { transformPerspective: 900 });
        const rX = gsap.quickTo(card, "rotationX", { duration: 0.6, ease: "power3.out" });
        const rY = gsap.quickTo(card, "rotationY", { duration: 0.6, ease: "power3.out" });
        card.addEventListener("pointermove", (e) => {
          const r = card.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          rY(x * max * 2);       // pointing right tips the right side away
          rX(-y * max * 2);      // pointing down tips the bottom away
        });
        card.addEventListener("pointerleave", () => { rX(0); rY(0); });
      }));

      // ---- big letters turn crimson and shimmer under the cursor ----
      const LETTERS = ".nli, .ras-li, .fm-l, .mq-ch";
      const fadeTimers = new WeakMap();
      document.addEventListener("pointerover", (e) => {
        const l = e.target.closest && e.target.closest(LETTERS);
        if (!l) return;
        clearTimeout(fadeTimers.get(l));
        l.classList.add("lt-shine");
      }, { passive: true });
      document.addEventListener("pointerout", (e) => {
        const l = e.target.closest && e.target.closest(LETTERS);
        if (!l) return;
        fadeTimers.set(l, setTimeout(() => l.classList.remove("lt-shine"), 650));
      }, { passive: true });

      // ---- custom cursor ----
      const cur = $("#cursor"), dot = $("#cursorDot"), label = $("#cursorLabel");
      document.documentElement.classList.add("has-cursor");
      const rx = gsap.quickTo(cur, "x", { duration: 0.45, ease: "power3.out" });
      const ry = gsap.quickTo(cur, "y", { duration: 0.45, ease: "power3.out" });
      const dx = gsap.quickTo(dot, "x", { duration: 0.08 });
      const dy = gsap.quickTo(dot, "y", { duration: 0.08 });
      gsap.set([cur, dot], { x: -100, y: -100 });
      let last = null;
      const setState = (t) => {
        const field = t.closest && t.closest("input, textarea, select, .player");
        const view = t.closest && t.closest(".cv-card.is-front, .cg-shot");
        const link = t.closest && t.closest("a, button, summary, label, .svc-card");
        cur.classList.toggle("is-hidden", !!field);
        cur.classList.toggle("is-view", !!view && !field);
        cur.classList.toggle("is-link", !!link && !view && !field);
        label.textContent = view ? "Preview" : "";
      };
      document.addEventListener("pointermove", (e) => {
        last = e; rx(e.clientX); ry(e.clientY); dx(e.clientX); dy(e.clientY); setState(e.target);
      }, { passive: true });
      // the page moves under a still mouse while scrolling, so re-check what's under it
      window.addEventListener("scroll", () => {
        if (!last) return;
        const t = document.elementFromPoint(last.clientX, last.clientY);
        if (t) setState(t);
      }, { passive: true });
      document.addEventListener("pointerleave", () => cur.classList.add("is-hidden"));
      document.addEventListener("pointerenter", () => cur.classList.remove("is-hidden"));
    }

    ScrollTrigger.refresh();

    // ---- keep the scroll animations measured against the page as it really is ----
    // ScrollTrigger measures where every pinned section starts and ends once, then trusts those numbers. If the page
    // later changes height (a late image, a line that re-wraps, a panel that opens), the numbers go stale: scrolling
    // back up then pins and releases sections in the wrong places, leaving gaps, overlaps and half-done swipes.
    // So watch the page's height, and when it changes, re-measure as soon as scrolling has settled.
    if (window.ResizeObserver) {
      // (neither the page's height nor a section's can be trusted for this: a pinned section's height is locked
      // while it's measured, so a change inside it shows nowhere. Watch what's inside each section instead.)
      const watched = [...document.querySelectorAll("main section > *, .footer > *")];
      const sizes = () => watched.map((el) => el.offsetHeight).join(",");
      let measured = sizes(), due = 0, lastScroll = 0;
      ScrollTrigger.addEventListener("refresh", () => { measured = sizes(); });
      window.addEventListener("scroll", () => { lastScroll = performance.now(); }, { passive: true });
      const check = () => {
        due = 0;
        if (sizes() === measured) return;
        if (performance.now() - lastScroll < 250 || (lenis && lenis.isScrolling)) { due = setTimeout(check, 200); return; }
        ScrollTrigger.refresh();
      };
      const ro = new ResizeObserver(() => { if (!due) due = setTimeout(check, 200); });
      watched.forEach((el) => ro.observe(el));
    }
  };

  whenFonts.then(start);
})();

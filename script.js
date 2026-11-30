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

  /* ---------------- promo video ---------------- */
  // First time it comes into view, scrolling pauses while it plays once.
  // Afterwards a play button appears so it can be watched again.
  const video = $("#promoVideo");
  const playBtn = $("#promoPlay");
  const soundBtn = $("#promoSound");
  const soundLabel = $(".promo-sound-label", soundBtn);
  const bar = $("#promoBar");
  let promoDone = false;                  // has the first full viewing finished?

  const showPlay = () => { playBtn.hidden = !(promoDone && video.paused); };
  video.addEventListener("play", showPlay);
  video.addEventListener("pause", showPlay);
  video.addEventListener("timeupdate", () => {
    bar.style.transform = `scaleX(${video.duration ? video.currentTime / video.duration : 0})`;
  });
  playBtn.addEventListener("click", () => {
    if (video.ended) video.currentTime = 0;
    video.play().catch(() => {});
  });

  // browsers only allow videos to start silently, so sound is the visitor's choice
  const showSound = () => {
    const on = !video.muted;
    soundBtn.classList.toggle("is-on", on);
    soundBtn.setAttribute("aria-pressed", String(on));
    soundLabel.textContent = on ? "Sound off" : "Sound on";
  };
  soundBtn.addEventListener("click", () => { video.muted = !video.muted; showSound(); });
  video.addEventListener("volumechange", showSound);
  showSound();

  // set up after smooth scrolling exists (or without it for reduced motion)
  const setupPromo = (lenis) => {
    const finish = () => {
      promoDone = true;
      document.documentElement.classList.remove("promo-lock");
      window.removeEventListener("keydown", blockKeys, true);
      if (lenis) lenis.start();
      showPlay();
    };
    const scrollKeys = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "];
    function blockKeys(e) { if (scrollKeys.includes(e.key) && e.target === document.body) e.preventDefault(); }

    if (!lenis) { finish(); return; }     // reduced motion: no lock, just the play button

    video.addEventListener("ended", () => { if (!promoDone) finish(); });

    let lastY = window.scrollY, goingDown = true, jumping = false;
    lenis.on("scroll", ({ scroll }) => { goingDown = scroll >= lastY; lastY = scroll; });
    // menu links glide past the video without stopping
    document.querySelectorAll('a[href^="#"]').forEach((a) =>
      a.addEventListener("click", () => { jumping = true; setTimeout(() => (jumping = false), 1800); }));

    const frame = video.parentElement;
    const io = new IntersectionObserver(([entry]) => {
      if (promoDone) {                    // later visits: pause when it leaves the screen
        if (!entry.isIntersecting) video.pause();
        return;
      }
      if (!entry.isIntersecting || !goingDown || jumping) return;
      // centre the video, hold scrolling, play it through once
      // centre it in the space below the menu bar
      const nav = document.querySelector(".nav").offsetHeight * 0.7;
      const room = window.innerHeight - nav - frame.offsetHeight;
      const offset = -(room > 0 ? nav + room / 2 : Math.max(0, (window.innerHeight - frame.offsetHeight) / 2));
      lenis.scrollTo(frame, {
        offset, duration: 0.9, force: true, lock: true,
        onComplete: () => {
          lenis.stop();
          document.documentElement.classList.add("promo-lock");
          window.addEventListener("keydown", blockKeys, true);
          video.currentTime = 0;
          video.play().catch(finish);     // if the browser refuses to play, never trap the visitor
          setTimeout(() => { if (!promoDone) finish(); }, ((video.duration || 15) + 3) * 1000);
        },
      });
    }, { threshold: 0.55 });
    io.observe(frame);
  };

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
    setupPromo(null);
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

  setupPromo(lenis);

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

    // load-in: photo settles, letters rise into place
    gsap.from("#heroPhoto img", { opacity: 0, yPercent: 4, duration: 1.6, ease: "power3.out" });
    gsap.from([...nameEl.querySelectorAll(".chi"), ...moverIns].sort(() => 0), {
      yPercent: 110, opacity: 0, duration: 1.1, ease: "power4.out", stagger: 0.03, delay: 0.15,
    });
    gsap.from("#hint", { opacity: 0, duration: 1, delay: 1 });
    gsap.from(".nav", { opacity: 0, duration: 1, delay: 0.6 });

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

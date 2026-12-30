/* =====================================================================
   Skills & tools (About section): all the tools on two orbits.

   - inner ring: languages, frontend & mobile, backend; outer ring: everything else
   - the rings turn slowly in opposite directions at different speeds; the logos stay upright
   - hover (or tap / focus) a logo: that ring pauses, the logo lights up in the tool's colour with
     a glow and its name appears; the bar above says what the tool is
   - the category chips light up that category's logos and dim the rest
   Data: STACK in content.js (names and groups), TOOL_ICONS / TOOL_INFO in tool-icons.js.
   ===================================================================== */
(() => {
  const orbit = document.getElementById("stack"), filterEl = document.getElementById("toolsFilter"), readout = document.getElementById("toolsReadout");
  if (!orbit || typeof STACK === "undefined") return;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const ICONS = typeof TOOL_ICONS !== "undefined" ? TOOL_ICONS : {}, INFO = typeof TOOL_INFO !== "undefined" ? TOOL_INFO : {};
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const iconHTML = (name) => {
    const ic = ICONS[name];
    if (!ic) return `<span class="tool-mono">${esc(name.slice(0, 2))}</span>`;
    return ic.mono ? `<span class="tool-mono">${esc(ic.mono)}</span>` : ic.svg;
  };

  /* ---------- build the two rings ---------- */
  const INNER = ["Languages", "Frontend & mobile", "Backend"];
  const tools = [];
  STACK.forEach((g) => g.items.forEach((name) => tools.push({ name, cat: g.label, color: (ICONS[name] && ICONS[name].color) || "#df7f8f", inner: INNER.includes(g.label) })));
  const place = (list, ul) => {
    ul.innerHTML = list.map((t, k) => {
      const a = (k / list.length) * 360 - 90;               // evenly spaced, starting at the top
      const i = tools.indexOf(t);
      return `<li class="node" data-cat="${esc(t.cat)}" style="--a:${a.toFixed(2)}deg;--brand:${t.color};--k:${k}">
        <button type="button" class="node-btn" data-i="${i}" aria-label="${esc(t.name)}: ${esc(INFO[t.name] || t.cat)}">
          <span class="node-logo" aria-hidden="true">${iconHTML(t.name)}</span>
          <span class="node-name" aria-hidden="true">${esc(t.name)}</span>
        </button>
      </li>`;
    }).join("");
  };
  const outerUl = orbit.querySelector(".ring-outer"), innerUl = orbit.querySelector(".ring-inner");
  place(tools.filter((t) => !t.inner), outerUl);
  place(tools.filter((t) => t.inner), innerUl);
  const btns = [...orbit.querySelectorAll(".node-btn")];
  const count = document.getElementById("orbitCount");
  if (count) count.textContent = tools.length;

  /* ---------- the bar above: what the tool is ---------- */
  const rIcon = readout.querySelector(".tr-icon"), rCat = readout.querySelector(".tr-cat"), rName = readout.querySelector(".tr-name"), rDesc = readout.querySelector(".tr-desc");
  let shown = -1, idleTimer = 0, current = "All";
  const catCount = () => (current === "All" ? tools.length : tools.filter((t) => t.cat === current).length);
  const showIdle = () => {
    shown = -1;
    readout.classList.remove("is-tool");
    readout.style.setProperty("--brand", "#df7f8f");
    rIcon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>';
    rCat.textContent = current === "All" ? `${tools.length} tools` : `${current} · ${catCount()} tools`;
    rName.textContent = fine ? "Hover a logo to see what it is" : "Tap a logo to see what it is";
    rDesc.textContent = "";
    btns.forEach((b) => b.classList.remove("is-on"));
  };
  const show = (i, btn) => {
    clearTimeout(idleTimer);
    btns.forEach((b) => b.classList.toggle("is-on", b === btn));
    if (i === shown) return;
    const dir = shown < 0 ? 0 : i > shown ? 1 : -1;
    shown = i;
    const t = tools[i];
    readout.classList.add("is-tool");
    readout.style.setProperty("--brand", t.color);
    readout.style.setProperty("--dir", dir);
    rIcon.innerHTML = iconHTML(t.name);
    rCat.textContent = t.cat;
    rName.textContent = t.name;
    rDesc.textContent = INFO[t.name] || "";
    readout.classList.remove("swap"); void readout.offsetWidth; readout.classList.add("swap");
  };
  const leaveSoon = () => { clearTimeout(idleTimer); idleTimer = setTimeout(showIdle, 1200); };
  btns.forEach((b) => {
    const i = +b.dataset.i;
    b.addEventListener("pointerenter", () => show(i, b));
    b.addEventListener("focus", () => show(i, b));
    b.addEventListener("click", () => show(i, b));
    b.addEventListener("pointerleave", leaveSoon);
    b.addEventListener("blur", leaveSoon);
  });

  /* ---------- category chips: light up one category, dim the rest ---------- */
  const cats = ["All", ...STACK.map((g) => g.label)];
  filterEl.innerHTML = cats.map((c, i) => {
    const n = c === "All" ? tools.length : tools.filter((t) => t.cat === c).length;
    return `<button type="button" role="tab" aria-selected="${i === 0}" data-cat="${esc(c)}">${esc(c)}<sup>${n}</sup></button>`;
  }).join("");
  function pick(cat) {
    current = cat;
    filterEl.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.cat === cat)));
    orbit.classList.toggle("is-filtered", cat !== "All");
    orbit.querySelectorAll(".node").forEach((li) => li.classList.toggle("is-match", cat !== "All" && li.dataset.cat === cat));
    if (count) count.textContent = catCount();
    showIdle();
  }
  filterEl.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) pick(b.dataset.cat); });
  filterEl.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const bs = [...filterEl.querySelectorAll("button")], i = bs.indexOf(document.activeElement);
    if (i < 0) return;
    const n = bs[(i + (e.key === "ArrowRight" ? 1 : -1) + bs.length) % bs.length];
    n.focus(); pick(n.dataset.cat);
  });

  /* ---------- the rings only turn while the section is on screen ---------- */
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((es) => es.forEach((e) => {
      orbit.classList.toggle("is-live", e.isIntersecting);
      if (e.isIntersecting) orbit.classList.add("in");
    }), { threshold: 0.1 }).observe(orbit);
  } else orbit.classList.add("is-live", "in");
  showIdle();
})();

/* About portrait: tilts a little toward the mouse, with a soft light that follows it */
(() => {
  const fig = document.getElementById("aboutPhoto");
  if (!fig || matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover)").matches) return;
  const frame = fig.querySelector(".ap-frame");
  frame.addEventListener("pointermove", (e) => {
    const r = frame.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    frame.style.setProperty("--ty", ((x - 0.5) * 10).toFixed(2) + "deg");
    frame.style.setProperty("--tx", ((0.5 - y) * 8).toFixed(2) + "deg");
    frame.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
    frame.style.setProperty("--my", (y * 100).toFixed(1) + "%");
  });
  frame.addEventListener("pointerleave", () => ["--tx", "--ty", "--mx", "--my"].forEach((p) => frame.style.removeProperty(p)));
})();

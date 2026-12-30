/* =====================================================================
   Skills & tools (About section): every tool in its own card with its logo.

   - filter by category (All, Languages, Frontend & mobile, …); the cards that stay
     glide to their new places and the others fade out
   - hover a card: it tilts toward the mouse in 3D, its logo lifts out, lights up in the
     tool's own colour and glows; a light follows the mouse across the whole grid
   - the readout above the grid shows the tool's name, category and what it is,
     sliding to the next one as you move between cards (tap on phones, focus with the keyboard)
   Data: STACK in content.js (names and groups), TOOL_ICONS / TOOL_INFO in tool-icons.js.
   ===================================================================== */
(() => {
  const grid = document.getElementById("stack"), filterEl = document.getElementById("toolsFilter"), readout = document.getElementById("toolsReadout");
  if (!grid || typeof STACK === "undefined") return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const ICONS = typeof TOOL_ICONS !== "undefined" ? TOOL_ICONS : {}, INFO = typeof TOOL_INFO !== "undefined" ? TOOL_INFO : {};
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const iconHTML = (name) => {
    const ic = ICONS[name];
    if (!ic) return `<span class="tool-mono">${esc(name.slice(0, 2))}</span>`;
    return ic.mono ? `<span class="tool-mono">${esc(ic.mono)}</span>` : ic.svg;
  };

  /* ---------- build ---------- */
  const tools = [];
  STACK.forEach((g) => g.items.forEach((name) => tools.push({ name, cat: g.label, color: (ICONS[name] && ICONS[name].color) || "#df7f8f" })));
  grid.innerHTML = tools.map((t, i) => `
    <li class="tool" data-cat="${esc(t.cat)}" style="--brand:${t.color};--i:${i}">
      <button type="button" class="tool-card" data-i="${i}" aria-label="${esc(t.name)}: ${esc(INFO[t.name] || t.cat)}">
        <span class="tool-shine" aria-hidden="true"></span>
        <span class="tool-icon" aria-hidden="true">${iconHTML(t.name)}</span>
        <span class="tool-name">${esc(t.name)}</span>
      </button>
    </li>`).join("");
  const cats = ["All", ...STACK.map((g) => g.label)];
  filterEl.innerHTML = cats.map((c, i) => {
    const n = c === "All" ? tools.length : tools.filter((t) => t.cat === c).length;
    return `<button type="button" role="tab" aria-selected="${i === 0}" data-cat="${esc(c)}">${esc(c)}<sup>${n}</sup></button>`;
  }).join("");
  const items = [...grid.children], cards = items.map((li) => li.firstElementChild);

  /* ---------- readout: what the tool is ---------- */
  const rIcon = readout.querySelector(".tr-icon"), rCat = readout.querySelector(".tr-cat"), rName = readout.querySelector(".tr-name"), rDesc = readout.querySelector(".tr-desc");
  let shown = -1, idleTimer = 0;
  const showIdle = () => {
    shown = -1;
    readout.classList.remove("is-tool");
    readout.style.setProperty("--brand", "#df7f8f");
    rIcon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>';
    rCat.textContent = `${visibleCount()} tools`;
    rName.textContent = fine ? "Hover a tool to see what it is" : "Tap a tool to see what it is";
    rDesc.textContent = "";
  };
  const show = (i) => {
    clearTimeout(idleTimer);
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
    readout.classList.remove("swap"); void readout.offsetWidth; readout.classList.add("swap");   // replay the slide-in
    cards.forEach((c, k) => c.classList.toggle("is-on", k === i));
  };
  const leaveSoon = () => { clearTimeout(idleTimer); idleTimer = setTimeout(() => { cards.forEach((c) => c.classList.remove("is-on")); showIdle(); }, 900); };

  /* ---------- 3D tilt + light that follows the mouse ---------- */
  if (fine && !still) {
    grid.addEventListener("pointermove", (e) => {
      const g = grid.getBoundingClientRect();
      grid.style.setProperty("--gx", e.clientX - g.left + "px");
      grid.style.setProperty("--gy", e.clientY - g.top + "px");
      // each card's rim lights up by how close the mouse is
      for (const li of items) {
        if (li.hidden) continue;
        const r = li.getBoundingClientRect();
        li.style.setProperty("--rx", e.clientX - r.left + "px");
        li.style.setProperty("--ry", e.clientY - r.top + "px");
      }
    });
    grid.addEventListener("pointerleave", () => grid.classList.remove("lit"));
    grid.addEventListener("pointerenter", () => grid.classList.add("lit"));
    cards.forEach((c) => {
      c.addEventListener("pointermove", (e) => {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        c.style.setProperty("--tx", (-y * 16).toFixed(2) + "deg");
        c.style.setProperty("--ty", (x * 18).toFixed(2) + "deg");
        c.style.setProperty("--ix", (x * 8).toFixed(1) + "px");
        c.style.setProperty("--iy", (y * 8).toFixed(1) + "px");
      });
      c.addEventListener("pointerleave", () => { ["--tx", "--ty", "--ix", "--iy"].forEach((p) => c.style.removeProperty(p)); });
    });
  }
  cards.forEach((c, i) => {
    c.addEventListener("pointerenter", () => show(i));
    c.addEventListener("focus", () => show(i));
    c.addEventListener("click", () => show(i));
    c.addEventListener("pointerleave", leaveSoon);
    c.addEventListener("blur", leaveSoon);
  });

  /* ---------- filtering: the cards that stay glide into place ---------- */
  let current = "All";
  const visibleCount = () => items.filter((li) => !li.hidden).length;
  function filter(cat) {
    if (cat === current) return;
    current = cat;
    filterEl.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.cat === cat)));
    const before = new Map(items.map((li) => [li, li.getBoundingClientRect()]));
    const keep = (li) => cat === "All" || li.dataset.cat === cat;
    items.forEach((li) => { li.hidden = !keep(li); });
    if (!still) {
      let n = 0;
      items.forEach((li) => {
        if (li.hidden) return;
        const a = before.get(li), b = li.getBoundingClientRect();
        if (a.width) {          // was visible: glide from its old place
          li.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: "none" }], { duration: 520, easing: "cubic-bezier(.2,.7,.2,1)" });
        } else {                // newly shown: pop in, one after another
          li.animate([{ opacity: 0, transform: "translateY(14px) scale(.92)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: Math.min(n++ * 28, 360), easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
        }
      });
    }
    showIdle();
  }
  filterEl.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) filter(b.dataset.cat); });
  // arrow keys move between the category tabs
  filterEl.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const bs = [...filterEl.querySelectorAll("button")], i = bs.indexOf(document.activeElement);
    if (i < 0) return;
    const n = bs[(i + (e.key === "ArrowRight" ? 1 : -1) + bs.length) % bs.length];
    n.focus(); filter(n.dataset.cat);
  });

  /* ---------- entrance: cards pop in when the section scrolls into view ---------- */
  if (!still && "IntersectionObserver" in window) {
    grid.classList.add("pre");
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { grid.classList.remove("pre"); grid.classList.add("in"); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(grid);
  }
  showIdle();
})();

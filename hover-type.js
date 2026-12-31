/* Hover type: titles and large text react to the cursor.
   Section titles and the hero name, letter by letter: the letters near the pointer lift, grow a little, tilt
   toward it and glow crimson, then spring back as it moves away. The large paragraphs do the same word by word,
   more gently. Only on screens with a real pointer (a phone has nothing to hover); with "reduce motion" on,
   only the glow is kept. The effect uses CSS's own translate/scale/rotate properties, so it adds on top of any
   transform other animations set (the section swipes, the rising titles) instead of fighting them. */
(() => {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const TITLES = "#servicesTitle, .rz-title, .sec-title, .contact-title";
  const PARAGRAPHS = ".hero-intro, .services-lede, .rz-lead, #aboutCopy p";

  // split a title into words (.tw) of letters (.tl) — the same shape the section swipes use — or reuse theirs
  function splitLetters(h) {
    if (!h.querySelector(".tl")) {
      const walk = (node) => [...node.childNodes].forEach((n) => {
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
      walk(h);
    }
    return $$(".tl", h);
  }
  // split a paragraph's words into spans (links, bold and italics stay as they are, their words split inside)
  function splitWords(p) {
    if (!p.querySelector(".hw")) {
      const walk = (node) => [...node.childNodes].forEach((n) => {
        if (n.nodeType === 1) { walk(n); return; }
        if (n.nodeType !== 3 || !n.data.trim()) return;
        const frag = document.createDocumentFragment();
        n.data.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement("span"); w.className = "hw"; w.textContent = part; frag.appendChild(w);
        });
        n.replaceWith(frag);
      });
      walk(p);
    }
    return $$(".hw", p);
  }

  const groups = [];
  function add(el, units, kind) {
    if (!units.length) return;
    units.forEach((u) => {
      u.style.setProperty("--ht-base", getComputedStyle(u).color);          // its own colour, to glow from
      u.classList.add("ht-u");
      if (kind !== "hero") u.classList.add("ht-glow");                      // (the hero letters keep their metallic fill and shimmer)
      u._ht = { y: 0, s: 1, r: 0, c: 0 };
    });
    groups.push({ el, units, kind, on: false });
  }
  function setup() {
    $$(TITLES).forEach((h) => add(h, splitLetters(h), "letter"));
    const hero = document.getElementById("heroName");
    if (hero) add(hero, $$(".nli", hero), "hero");
    $$(PARAGRAPHS).forEach((p) => add(p, splitWords(p), "word"));
  }

  // how each kind reacts: how far the pull reaches (in font sizes), how much it lifts, grows and tilts
  const FEEL = {
    letter: { reach: 1.15, lift: 0.2, grow: 0.16, tilt: 9 },
    hero:   { reach: 0.9, lift: 0.08, grow: 0.07, tilt: 5 },
    word:   { reach: 2.2, lift: 0.22, grow: 0.05, tilt: 0 },
  };
  let mx = -1e4, my = -1e4, raf = 0, last = 0;
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" || e.pointerType === "pen") { mx = e.clientX; my = e.clientY; wake(); } }, { passive: true });
  document.addEventListener("pointerleave", () => { mx = my = -1e4; wake(); });
  addEventListener("scroll", wake, { passive: true });

  const revealed = (el) => {
    const inner = el.querySelector(".rise-inner");
    if (!inner) return true;
    const t = getComputedStyle(inner).transform;
    return t === "none" || /^matrix\(1, 0, 0, 1, 0, 0\)$/.test(t);
  };
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const k = 1 - Math.exp(-dt * 13);                                       // springy follow
    let busy = false;
    for (const g of groups) {
      const box = g.el.getBoundingClientRect(), pad = 120;
      const near = mx > box.left - pad && mx < box.right + pad && my > box.top - pad && my < box.bottom + pad;
      if (!near && !g.on) continue;
      const f = FEEL[g.kind];
      let moving = false;
      for (const u of g.units) {
        const r = u.getBoundingClientRect(), st = u._ht;
        const fs = parseFloat(getComputedStyle(u).fontSize) || 16;
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2 - st.y;  // (where it sits, not where it's lifted to)
        const d = near ? Math.hypot((mx - cx) / fs, (my - cy) / fs) : 99;
        const pull = Math.exp(-(d / f.reach) * (d / f.reach));
        const side = Math.max(-1, Math.min(1, (mx - cx) / fs));
        const ty = still ? 0 : -f.lift * fs * pull, ts = still ? 1 : 1 + f.grow * pull, tr = still ? 0 : -f.tilt * side * pull, tc = pull;
        st.y += (ty - st.y) * k; st.s += (ts - st.s) * k; st.r += (tr - st.r) * k; st.c += (tc - st.c) * k;
        if (Math.abs(st.y - ty) > 0.05 || Math.abs(st.c - tc) > 0.005 || Math.abs(st.s - ts) > 0.001) moving = true;
        u.style.setProperty("--ty", st.y.toFixed(2) + "px");
        u.style.setProperty("--ts", st.s.toFixed(4));
        u.style.setProperty("--tr", st.r.toFixed(2) + "deg");
        u.style.setProperty("--tc", st.c.toFixed(3));
      }
      // titles and the hero letters live in reveal masks: let them out while they react, but only once the reveal
      // is over (so hovering never uncovers a title before it has risen)
      if (g.kind !== "word") g.el.classList.toggle("ht-free", (near || moving) && revealed(g.el));
      g.on = near || moving;
      busy = busy || g.on;
    }
    raf = busy ? requestAnimationFrame(frame) : 0;
  }

  // after the page has built its text (script.js fills the hero and About copy, and splits the swipe titles)
  const start = () => setTimeout(setup, 400);
  if (document.readyState === "complete") start(); else addEventListener("load", start);
})();

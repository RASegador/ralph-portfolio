/* =====================================================================
   RAS Bot: chat with the robot. Replies come from /api/chat (AI) and are
   read aloud with the browser's built-in voice (free, no extra service).
   Events for the 3D mascot later: "rasbot:speaking" { on }, "rasbot:open" { on }.
   ===================================================================== */
(() => {
  const link = (icon, fallback) => (typeof CONTACTS !== "undefined" && (CONTACTS.find((c) => c.icon === icon) || {}).href) || fallback;
  const WA = link("whatsapp", "#contact"), VIBER = link("viber", "#contact"), MSGR = link("messenger", "#contact");
  const AVATAR = "img/ras-bot.webp";
  const GREETING = "Hi! I'm Ralph Anthony's AI assistant. Ask me about his services, projects or how to work with him.";
  // ready answers from content.js: suggested questions are answered straight away, no AI needed
  const QA = typeof BOT_QA !== "undefined" ? BOT_QA : [];
  const CHIPS = QA.filter((x) => x.chip).map((x) => x.q);
  const norm = (t) => String(t).toLowerCase().replace(/[^a-z0-9ñ ]+/g, " ").replace(/\s+/g, " ").trim();
  const READY = new Map();
  QA.forEach((x) => [x.q, ...(x.also || [])].forEach((k) => READY.set(norm(k), x.a)));
  const readyAnswer = (t) => READY.get(norm(t)) || null;
  const store = {
    get(k, d) { try { const v = sessionStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (_) { return d; } },
    set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
    getL(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (_) { return d; } },
    setL(k, v) { try { localStorage.setItem(k, v); } catch (_) {} },
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));

  /* ---------- markup ---------- */
  const wrap = document.createElement("div");
  wrap.className = "rb";
  wrap.innerHTML = `
    <button type="button" class="rb-launch" aria-label="Chat with Ralph Anthony's AI assistant" aria-expanded="false">
      <span class="rb-ring"></span><img src="${AVATAR}" alt="" width="64" height="64">
    </button>
    <div class="rb-teaser" role="status" hidden><b>Hi, I'm Ralph Anthony's AI assistant!</b> Ask me anything about his work.<button type="button" aria-label="Dismiss">×</button></div>
    <section class="rb-panel" role="dialog" aria-label="Chat with Ralph Anthony's AI assistant" hidden>
      <header class="rb-head">
        <span class="rb-ava"><img src="${AVATAR}" alt="" width="44" height="44"><i class="rb-wave"><b></b><b></b><b></b><b></b></i></span>
        <div class="rb-title"><b>Ralph Anthony's Assistant</b><small><i class="rb-dot"></i><span class="rb-status">Online · knows Ralph Anthony's work</span></small></div>
        <button type="button" class="rb-icon rb-voice" aria-pressed="true" title="Voice on"><svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path class="on" d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/><path class="off" d="m16 9 5 6M21 9l-5 6"/></svg></button>
        <button type="button" class="rb-icon rb-close" aria-label="Close chat"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      </header>
      <div class="rb-log" aria-live="polite"></div>
      <div class="rb-chips"></div>
      <form class="rb-form" autocomplete="off">
        <textarea class="rb-in" rows="1" maxlength="600" placeholder="Type a message…" aria-label="Your message"></textarea>
        <button type="submit" class="rb-send" aria-label="Send"><svg viewBox="0 0 24 24"><path d="M4 12 20 4l-6 16-3-7Z"/></svg></button>
      </form>
      <p class="rb-note">AI replies can be wrong. For quotes, message Ralph Anthony directly.</p>
    </section>`;
  document.body.appendChild(wrap);
  // the chat button sits in the message dock on the right, under the contact icons
  const dockEl = document.getElementById("msgDock");
  const launchBtn = wrap.querySelector(".rb-launch");
  if (dockEl && launchBtn) {
    launchBtn.classList.add("dock-btn");
    launchBtn.insertAdjacentHTML("beforeend", '<span class="dock-tip">Chat with my assistant</span>');
    const tgl = dockEl.querySelector(".dock-toggle");
    tgl ? dockEl.insertBefore(launchBtn, tgl) : dockEl.appendChild(launchBtn);
  }
  const $ = (s) => wrap.querySelector(s);
  const launch = launchBtn, panel = $(".rb-panel"), log = $(".rb-log"), form = $(".rb-form"), input = $(".rb-in");
  const chipsEl = $(".rb-chips"), voiceBtn = $(".rb-voice"), teaser = $(".rb-teaser"), statusEl = $(".rb-status");

  /* ---------- state ---------- */
  let history = store.get("rasBotHistory", []);
  let busy = false, opened = false;
  let voiceOn = store.getL("rasBotVoice", "1") === "1";

  /* ---------- voice (browser text-to-speech) ---------- */
  const synth = window.speechSynthesis;
  let voice = null;
  const pickVoice = () => {
    if (!synth) return;
    const vs = synth.getVoices().filter((v) => /^en(-|_|$)/i.test(v.lang));
    const pref = [/Google UK English Male/i, /Microsoft (Guy|Andrew|Brian|Christopher|Eric)/i, /Daniel/i, /Alex/i, /Google US English/i, /Male/i];
    for (const re of pref) { const v = vs.find((x) => re.test(x.name)); if (v) { voice = v; return; } }
    voice = vs[0] || null;
  };
  if (synth) { pickVoice(); synth.addEventListener && synth.addEventListener("voiceschanged", pickVoice); }
  const talking = (on) => {
    wrap.classList.toggle("is-talking", on);
    statusEl.textContent = on ? "Speaking…" : "Online · knows Ralph Anthony's work";
    window.dispatchEvent(new CustomEvent("rasbot:speaking", { detail: { on } }));
  };
  const speak = (text, opts = {}) => {
    if (!synth || !voiceOn || !text) return;
    synth.cancel();
    // short sentences keep some browsers from cutting long speech off
    const parts = text.replace(/https?:\/\/\S+/g, "").match(/[^.!?]+[.!?]*/g) || [text];
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p.trim());
      if (voice) u.voice = voice;
      u.lang = voice ? voice.lang : "en-US";
      u.pitch = opts.pitch || 1.15; u.rate = opts.rate || 1.04; u.volume = 1;
      if (i === 0) u.onstart = () => talking(true);
      if (i === parts.length - 1) { u.onend = () => talking(false); u.onerror = () => talking(false); }
      synth.speak(u);
    });
  };
  const hush = () => { if (synth) synth.cancel(); talking(false); };
  const setVoice = (on) => {
    voiceOn = on; store.setL("rasBotVoice", on ? "1" : "0");
    voiceBtn.setAttribute("aria-pressed", on); voiceBtn.title = on ? "Voice on" : "Voice off";
    voiceBtn.classList.toggle("muted", !on);
    if (!on) hush();
  };
  if (!synth) voiceBtn.hidden = true;
  setVoice(voiceOn);
  voiceBtn.addEventListener("click", () => setVoice(!voiceOn));

  /* ---------- messages ---------- */
  const scroll = () => { log.scrollTop = log.scrollHeight; };
  const bubble = (role, html, extra) => {
    const el = document.createElement("div");
    el.className = `rb-msg ${role === "user" ? "me" : "bot"}${extra ? " " + extra : ""}`;
    el.innerHTML = role === "user" ? `<p>${html}</p>` : `<img src="${AVATAR}" alt="" width="28" height="28"><p>${html}</p>`;
    log.appendChild(el); scroll();
    return el;
  };
  const linkify = (t) => esc(t).replace(/\n/g, "<br>");
  const render = () => {
    log.innerHTML = "";
    bubble("assistant", esc(GREETING));
    history.forEach((m) => bubble(m.role, linkify(m.content)));
    chipsEl.innerHTML = history.length ? "" : CHIPS.map((c) => `<button type="button">${esc(c)}</button>`).join("");
  };
  chipsEl.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) send(b.textContent); });

  const fallback = (kind) => {
    window.dispatchEvent(new CustomEvent("rasbot:thinking", { detail: { on: false } }));
    window.dispatchEvent(new CustomEvent("rasbot:reply", { detail: { text: "", kind: "error" } }));
    const msg = kind === "not_configured"
      ? "My AI brain isn't switched on yet, so I can't chat properly today. You can still reach Ralph through the contact form, WhatsApp, Viber, or Facebook Messenger."
      : kind === "rate_limited"
        ? "I'm a little overheated from all this chatting! Please try again in a few minutes, or message Ralph Anthony directly."
        : "Hmm, my connection fizzled for a moment. Please try again, or message Ralph Anthony directly.";
    const el = bubble("assistant", esc(msg), "warn");
    el.querySelector("p").insertAdjacentHTML("beforeend",
      `<span class="rb-acts"><a href="#contact" class="rb-act">Contact form</a><a href="${WA}" target="_blank" rel="noopener" class="rb-act">WhatsApp</a><a href="${VIBER}" class="rb-act">Viber</a><a href="${MSGR}" target="_blank" rel="noopener" class="rb-act">Messenger</a></span>`);
    el.querySelectorAll('a[href="#contact"]').forEach((a) => a.addEventListener("click", () => close()));
    speak(msg);
  };

  // tell the 3D robot what's happening in the chat, so its face and body can react
  const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));
  async function send(text) {
    text = String(text || "").trim().slice(0, 600);
    if (!text || busy) return;
    busy = true; chipsEl.innerHTML = ""; input.value = ""; grow();
    hush();
    history.push({ role: "user", content: text }); store.set("rasBotHistory", history.slice(-20));
    emit("rasbot:asked", { text });
    bubble("user", linkify(text));
    const ready = readyAnswer(text);
    if (ready) {
      const typing0 = bubble("assistant", "<i class='rb-typing'><b></b><b></b><b></b></i>", "typing");
      await new Promise((r) => setTimeout(r, 450));            // a short "thinking" beat, then the answer
      typing0.remove();
      history.push({ role: "assistant", content: ready }); store.set("rasBotHistory", history.slice(-20));
      emit("rasbot:reply", { text: ready, kind: "ready" });
      bubble("assistant", linkify(ready));
      speak(ready);
      busy = false; input.focus({ preventScroll: true });
      return;
    }
    const typing = bubble("assistant", "<i class='rb-typing'><b></b><b></b><b></b></i>", "typing");
    emit("rasbot:thinking", { on: true });
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: history.slice(-12) }) });
      const data = await r.json().catch(() => ({}));
      typing.remove();
      if (r.ok && data.reply) {
        history.push({ role: "assistant", content: data.reply }); store.set("rasBotHistory", history.slice(-20));
        emit("rasbot:thinking", { on: false });
        emit("rasbot:reply", { text: data.reply, kind: "ai" });
        bubble("assistant", linkify(data.reply));
        speak(data.reply);
      } else {
        history.pop(); store.set("rasBotHistory", history);       // let them ask again later
        fallback(data.error || (r.status === 404 ? "not_configured" : "upstream"));
      }
    } catch (_) {
      typing.remove(); history.pop(); store.set("rasBotHistory", history);
      fallback("upstream");
    } finally {
      busy = false; input.focus({ preventScroll: true });
    }
  }

  /* ---------- open / close ---------- */
  function open() {
    if (!panel.hidden) return;
    panel.hidden = false; wrap.classList.add("is-open"); launch.setAttribute("aria-expanded", "true");
    teaser.hidden = true; store.set("rasBotTeased", true);
    if (!opened) { render(); opened = true; if (!history.length) speak(GREETING); }
    requestAnimationFrame(() => { scroll(); input.focus({ preventScroll: true }); });
    window.dispatchEvent(new CustomEvent("rasbot:open", { detail: { on: true } }));
  }
  function close() {
    panel.hidden = true; wrap.classList.remove("is-open"); launch.setAttribute("aria-expanded", "false");
    hush();
    window.dispatchEvent(new CustomEvent("rasbot:open", { detail: { on: false } }));
    launch.focus({ preventScroll: true });
  }
  launch.addEventListener("click", () => (panel.hidden ? open() : close()));
  $(".rb-close").addEventListener("click", close);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden && !document.documentElement.classList.contains("cx-lock")) close(); });
  teaser.addEventListener("click", (e) => { if (e.target.closest("button")) { teaser.hidden = true; store.set("rasBotTeased", true); e.stopPropagation(); } else open(); });

  /* ---------- typing box ---------- */
  const grow = () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 120) + "px"; };
  input.addEventListener("input", grow);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input.value); } });
  form.addEventListener("submit", (e) => { e.preventDefault(); send(input.value); });

  // a friendly hello bubble, once per visit, after the intro has played
  if (!store.get("rasBotTeased", false)) setTimeout(() => { if (panel.hidden) teaser.hidden = false; }, 9000);

  // used by the 3D robot for its own voice lines (pokes, jokes); returns true if it will be heard
  const say = (text, opts) => { speak(text, opts); return !!(synth && voiceOn); };
  window.RASBot = { open, close, send, say, hush, voiceOn: () => voiceOn };
})();

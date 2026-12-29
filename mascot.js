/* =====================================================================
   The 3D robot assistant (img/ras-robot.glb), in the About section.

   - poke its head: it shouts ("Stop it!" ...), its face goes red and angry,
     and it gets dizzy (spinning eyes, stars, wobbly head)
   - grab a hand or a leg and drag it: the limb follows on a springy, physical
     joint and swings back when you let go ("Oh my!")
   - tap its chest: it tells a joke (and it tells one now and then on its own)
   - 12 facial expressions that blend smoothly, driven by everything above and by the
     main chat (curious while you type, thinking, happy/excited/confused/sad replies)
   - drag anywhere else on it, or around it: spin it to see its sides and back
   - leave it alone for 5 seconds: it dances (5 different dances)
   - its head follows the mouse, and it talks along with the chat's voice
   Loads after the page, only where WebGL works and motion isn't reduced;
   otherwise a picture of its face stays and opens the chat.
   ===================================================================== */
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const okGL = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (_) { return false; } })();

function start() {
  if (!document.getElementById("aboutBot")) return;
  wireButtons();
  if (reduce || !okGL) return;                      // the flat robot picture stays
  import("./vendor/three-bundle.min.js").then(build).catch((e) => console.warn("mascot", e));
}
if (document.readyState === "complete") setTimeout(start, 1200);
else addEventListener("load", () => setTimeout(start, 1200), { once: true });

/* without 3D, the robot's picture opens the chat */
function wireButtons() {
  const ab = document.getElementById("aboutBot");
  const fb = ab.querySelector(".ab-fallback");
  if (fb) fb.addEventListener("click", () => window.RASBot && window.RASBot.open());
}

/* ---------- small helpers ---------- */
const POKE_LINES = ["Stop it!", "Please don't!", "It hurts!"];
const DRAG_LINES = ["Oh my!", "Whoa!", "Oh my, careful!", "Hey, that's attached!"];
const lastPick = new Map();
function pick(list, key) {                           // random, but never the same line twice in a row
  if (list.length < 2) return list[0];
  let x; do { x = list[(Math.random() * list.length) | 0]; } while (x === lastPick.get(key));
  lastPick.set(key, x); return x;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => t * t * (3 - 2 * t);
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/* a damped spring: limbs settle back with a little wobble */
function spring() { return { a: 0, v: 0, t: 0, k: 70, c: 6 }; }
function stepSpring(s, dt) { const acc = s.k * (s.t - s.a) - s.c * s.v; s.v += acc * dt; s.a += s.v * dt; }

async function build(THREE) {
  const { GLTFLoader, RoomEnvironment } = THREE;
  const about = document.getElementById("aboutBot");
  const stage = about.querySelector(".ab-stage");

  /* ---------- renderer: the canvas is bigger than its column and never clips the robot ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const cv = renderer.domElement;
  const cvWrap = document.createElement("div");       // a box larger than the stage; the canvas fills it
  cvWrap.className = "ab-canvas";
  cvWrap.appendChild(cv);
  stage.prepend(cvWrap);
  const fx = document.createElement("div");          // speech bubble, stars and music notes float here
  fx.className = "ab-fx";
  fx.setAttribute("aria-hidden", "true");
  fx.innerHTML = '<span class="ab-stars" hidden><i>★</i><i>✦</i><i>★</i><i>✦</i></span><span class="ab-notes" hidden><i>♪</i><i>♫</i><i>♪</i></span>'
    + '<span class="ab-zzz" hidden><i>z</i><i>z</i><i>Z</i></span><span class="ab-mark ab-q" hidden>?</span><span class="ab-mark ab-ex" hidden>!</span><span class="ab-mark ab-sweat" hidden>💧</span>';
  stage.appendChild(fx);
  const starsEl = fx.querySelector(".ab-stars"), notesEl = fx.querySelector(".ab-notes"), zzzEl = fx.querySelector(".ab-zzz"),
    qEl = fx.querySelector(".ab-q"), exEl = fx.querySelector(".ab-ex"), sweatEl = fx.querySelector(".ab-sweat");
  const floor = stage.querySelector(".ab-floor");

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(1.5, 3, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff3355, 2.2); rim.position.set(-2.5, 1.8, -2); scene.add(rim);
  const back = new THREE.DirectionalLight(0xbfd4ff, 1.1); back.position.set(2, 2, -3); scene.add(back);   // so the back isn't a silhouette
  scene.add(new THREE.AmbientLight(0xffffff, 0.3));
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);

  /* ---------- model ---------- */
  const gltf = await new GLTFLoader().loadAsync("img/ras-robot.glb");
  const robot = gltf.scene;
  const rig = new THREE.Group();                      // turns (360°), bounces and spins the whole robot
  rig.add(robot); scene.add(rig);
  const N = (n) => robot.getObjectByName(n);

  // longer legs: stretch both legs and lift the body so the feet stay on the floor
  const LEG = 1.3;
  const legL = N("Leg_L"), legR = N("Leg_R");
  const hipY = legL ? legL.position.y : 0.53;
  [legL, legR].forEach((l) => l && (l.scale.y = LEG));
  robot.position.y = hipY * (LEG - 1);

  // pivots carry the extra movement on top of the built-in Idle/Wave clips
  const pivotFor = (node) => {
    if (!node) return null;
    const p = new THREE.Group(); p.name = node.name + "_pivot";
    p.position.copy(node.position); node.parent.add(p); node.position.set(0, 0, 0); p.add(node);
    return p;
  };
  const head = N("Head"), headP = pivotFor(head);
  const armLP = pivotFor(N("UpperArm_L")), armRP = pivotFor(N("UpperArm_R"));
  const eyeL = N("Eye_L"), eyeR = N("Eye_R"), smile = N("Smile");
  const eyeBase = eyeL ? eyeL.scale.clone() : new THREE.Vector3(1, 1, 1);
  const smileBase = smile ? smile.scale.clone() : new THREE.Vector3(1, 1, 1);

  // face colours: the eyes/smile glow and a private copy of the visor glass (so the chest glass stays as it is)
  let faceMat = null, visorMat = null;
  robot.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material.name === "Glow_Face") faceMat = o.material;
    if (o.name === "Visor_Mesh") { o.material = o.material.clone(); visorMat = o.material; }
  });
  const faceCol = faceMat ? faceMat.emissive.clone() : new THREE.Color(0.45, 0.86, 1);
  const faceGlow = faceMat ? faceMat.emissiveIntensity : 1;
  const RED = new THREE.Color(1, 0.08, 0.08);
  if (visorMat) { visorMat.emissive = new THREE.Color(0, 0, 0); visorMat.emissiveIntensity = 1; }

  const mixer = new THREE.AnimationMixer(robot);
  const clip = (n) => gltf.animations.find((a) => a.name === n);
  const idle = clip("Idle") && mixer.clipAction(clip("Idle"));
  const wave = clip("Wave") && mixer.clipAction(clip("Wave"));
  if (idle) idle.play();
  if (wave) wave.setLoop(THREE.LoopOnce, 1);
  let waving = false;
  const doWave = () => {
    if (!wave || waving) return;
    waving = true; wave.reset().setEffectiveWeight(1).fadeIn(0.25).play(); if (idle) idle.fadeOut(0.25);
  };
  mixer.addEventListener("finished", (e) => {
    if (e.action !== wave) return;
    waving = false; wave.fadeOut(0.35); if (idle) idle.reset().fadeIn(0.35).play();
  });

  /* ---------- framing: the robot fills the stage column; the canvas spills past it ---------- */
  const bb = new THREE.Box3().setFromObject(rig);
  const size = bb.getSize(new THREE.Vector3()), mid = bb.getCenter(new THREE.Vector3());
  const resize = () => {
    const w = cv.clientWidth, h = cv.clientHeight, sh = stage.clientHeight;
    if (!w || !h || !sh) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // robot height = 96% of the stage height, measured in canvas units
    const visible = size.y * 1.0 / (0.96 * sh / h);
    const dist = visible / 2 / Math.tan((camera.fov * Math.PI) / 360);
    // the stage sits in the canvas's lower middle: aim so the robot lands inside it
    const cvR = cv.getBoundingClientRect(), stR = stage.getBoundingClientRect();
    const stageMidY = (stR.top + stR.height / 2 - cvR.top) / h;          // 0 top … 1 bottom
    const shift = (stageMidY - 0.5) * visible;                            // move the view so the robot centres in the stage
    camera.position.set(mid.x, mid.y + shift + size.y * 0.02, mid.z + dist);
    camera.lookAt(mid.x, mid.y + shift, mid.z);
    camera.updateProjectionMatrix();
  };
  about.classList.add("has-3d");
  resize();
  new ResizeObserver(resize).observe(cvWrap);

  /* ---------- state ---------- */
  const now = () => performance.now() / 1000;
  let lastTouch = now();                                // last time anyone interacted with the robot
  const touch = () => {
    lastTouch = now(); if (dance) stopDance();
    if (sleepy) { sleepy = false; dancesInARow = 0; feel("surprised", 0.9, ["happy", 1.5]); }
  };
  const S = { armLz: spring(), armLx: spring(), armRz: spring(), armRx: spring(), legLz: spring(), legRz: spring() };
  let wobbleAt = -9;

  /* ---------- 12 facial expressions, blended smoothly ----------
     eL/eR: eye width, height · tilt: + angry brows, - sad · mx/my: mouth width, height (negative = frown)
     mr: mouth turn (crooked) · tint/tAmt: face colour · hz: head tilt · hp: head droop · look: eyes glance down/side */
  const EX = {
    neutral:     { eLx: 1, eLy: 1, eRx: 1, eRy: 1, tilt: 0, mx: 1, my: 1, mr: 0, tAmt: 0, hz: 0, hp: 0, lookX: 0, lookY: 0 },
    happy:       { eLx: 1.05, eLy: 0.8, eRx: 1.05, eRy: 0.8, tilt: 0, mx: 1.2, my: 1.35, mr: 0, tAmt: 0, hz: 0.04, hp: -0.03, lookX: 0, lookY: 0 },
    angry:       { eLx: 1, eLy: 0.8, eRx: 1, eRy: 0.8, tilt: 0.55, mx: 0.85, my: -0.9, mr: 0, tint: "red", tAmt: 1, hz: 0, hp: 0.08, lookX: 0, lookY: 0 },
    sad:         { eLx: 0.95, eLy: 0.85, eRx: 0.95, eRy: 0.85, tilt: -0.45, mx: 0.8, my: -0.7, mr: 0, tint: "blue", tAmt: 0.45, hz: -0.05, hp: 0.16, lookX: 0, lookY: -0.012 },
    surprised:   { eLx: 1.3, eLy: 1.35, eRx: 1.3, eRy: 1.35, tilt: 0, mx: 0.45, my: 2.2, mr: 0, tAmt: 0, hz: 0, hp: -0.1, lookX: 0, lookY: 0 },
    confused:    { eLx: 1.15, eLy: 1.2, eRx: 0.95, eRy: 0.65, tilt: 0.2, mx: 0.75, my: 0.6, mr: 0.4, tAmt: 0, hz: 0.2, hp: 0, lookX: 0.01, lookY: 0.01 },
    excited:     { eLx: 1.25, eLy: 1.25, eRx: 1.25, eRy: 1.25, tilt: 0, mx: 1.3, my: 1.9, mr: 0, tint: "gold", tAmt: 0.25, hz: 0, hp: -0.08, lookX: 0, lookY: 0 },
    dizzy:       { eLx: 1.1, eLy: 1.1, eRx: 1.1, eRy: 1.1, tilt: 0, mx: 0.9, my: 0.7, mr: 0, tAmt: 0, hz: 0, hp: 0, lookX: 0, lookY: 0 },
    sleepy:      { eLx: 1.05, eLy: 0.18, eRx: 1.05, eRy: 0.18, tilt: -0.15, mx: 0.55, my: 0.5, mr: 0, tAmt: 0, hz: 0.12, hp: 0.22, lookX: 0, lookY: -0.01 },
    laughing:    { eLx: 1.1, eLy: 0.3, eRx: 1.1, eRy: 0.3, tilt: 0, mx: 1.25, my: 1.8, mr: 0, tAmt: 0, hz: 0, hp: -0.06, lookX: 0, lookY: 0 },
    curious:     { eLx: 1.2, eLy: 1.2, eRx: 1.05, eRy: 1.0, tilt: 0.08, mx: 0.6, my: 1.1, mr: 0.15, tAmt: 0, hz: 0.18, hp: -0.02, lookX: 0, lookY: 0 },
    embarrassed: { eLx: 0.9, eLy: 0.7, eRx: 0.9, eRy: 0.7, tilt: -0.2, mx: 0.6, my: 0.7, mr: 0.2, tint: "pink", tAmt: 0.75, hz: -0.1, hp: 0.12, lookX: -0.015, lookY: -0.012 },
  };
  const TINTS = { red: new THREE.Color(1, 0.08, 0.08), blue: new THREE.Color(0.25, 0.4, 1), gold: new THREE.Color(1, 0.8, 0.2), pink: new THREE.Color(1, 0.35, 0.6) };
  const cur = { ...EX.neutral }, curTint = new THREE.Color(0, 0, 0);
  let expr = "neutral", exprUntil = 0, exprAfter = null;
  // show an expression for a while (then go back to the mood underneath, or to `after`)
  function feel(name, secs = 2.5, after = null) { expr = name; exprUntil = now() + secs; exprAfter = after; }
  const mood = () => (sleepy ? "sleepy" : dance ? "excited" : "neutral");
  let sleepy = false, dancesInARow = 0, eyeDart = { x: 0, y: 0, at: 0 };
  let talking = false, speakingOwn = false;
  let yaw = 0, yawV = 0, orbiting = false, lookYaw = 0, lookPitch = 0;
  const pointer = { x: 0, y: 0, t: 0, inside: false };
  let dance = null, danceW = 0, nextDanceAt = now() + 5;

  /* ---------- speech + bubble ---------- */
  // the robot speaks with the chat's voice (no separate text box; the chat is the only chat)
  const voice = (text, opts) => {
    const heard = window.RASBot && window.RASBot.say ? window.RASBot.say(text, opts) : false;
    speakingOwn = heard;
    return heard;
  };
  let dizzyUntil = 0;
  addEventListener("rasbot:speaking", (e) => {
    talking = !!e.detail.on;
    about.classList.toggle("is-talking", talking);
    if (!talking && speakingOwn) { speakingOwn = false; if (jokeOn) endJoke(); }
  });
  // follow the main chat: curious while the visitor asks, thinking while waiting, then react to the answer
  let thinking = false;
  addEventListener("rasbot:asked", () => { touch(); feel("curious", 1.2); });
  addEventListener("rasbot:thinking", (e) => { thinking = !!e.detail.on; if (thinking) feel("confused", 30); });
  addEventListener("rasbot:reply", (e) => {
    touch(); thinking = false;
    const { text = "", kind } = e.detail || {};
    if (kind === "error") return feel("sad", 3.5);
    if (/can only answer|only talk about|don't know|do not know|not sure|isn't (on|in)|no public link/i.test(text)) return feel("embarrassed", 3, ["sad", 1.5]);
    if (/!/.test(text) || /love|great|happy to|of course|yes\b/i.test(text)) return feel("excited", 2.2, ["happy", 6]);
    feel("happy", 8);
  });
  addEventListener("rasbot:open", (e) => { if (e.detail.on) { doWave(); touch(); } });

  /* ---------- reactions ---------- */
  function poke() {
    touch();
    wobbleAt = now(); dizzyUntil = now() + 3.6;
    feel("angry", 1.5, ["dizzy", 2.1]);                 // red and angry, then dizzy
    voice(pick(POKE_LINES, "poke"), { pitch: 1.4, rate: 1.12 });
    S.armLz.v += 6; S.armRz.v -= 6;                     // arms flinch
  }
  function surprised() {
    feel("surprised", 1.4, ["embarrassed", 1.2]);
    voice(pick(DRAG_LINES, "drag"), { pitch: 1.3, rate: 1.1 });
  }
  const JOKES = typeof BOT_JOKES !== "undefined" && BOT_JOKES.length ? BOT_JOKES : ["Why did the robot cross the road? It was programmed to!"];
  let jokeOn = false, jokeEndAt = 0, autoJokes = 0;
  function joke() {
    if (jokeOn) return;
    touch(); jokeOn = true;
    const j = pick(JOKES, "joke");
    feel("excited", 30);
    const heard = voice(j, { pitch: 1.15, rate: 1.02 });
    jokeEndAt = heard ? now() + 20 : now() + Math.max(2.5, j.split(" ").length * 0.38);
  }
  function endJoke() {
    if (!jokeOn) return;
    jokeOn = false; feel("laughing", 1.9, ["happy", 1.5]);
    window.RASBot && window.RASBot.say && window.RASBot.say("Ha ha!", { pitch: 1.5, rate: 1.2 });
  }

  /* ---------- dances (5 kinds), each about 7 seconds ---------- */
  const DANCES = {
    robot(t) {           // stiff pops on the beat
      const P = [[1.5, -0.2, 0.25], [0.2, -1.5, -0.25], [1.55, -1.55, 0], [2.7, -2.7, 0.2]];
      const b = Math.max(0, t) * 2, i = Math.floor(b) % P.length, j = (i + 1) % P.length, f = ease(clamp((b % 1) * 4, 0, 1));
      const p = P[i].map((v, k) => v + (P[j][k] - v) * f);
      return { aLz: p[0], aRz: p[1], aLx: -0.4, aRx: -0.4, hy: p[2], hx: 0, bounce: Math.abs(Math.sin(t * Math.PI * 2)) * 0.02, spin: 0, sway: 0, lL: 0, lR: 0 };
    },
    disco(t) {           // point up, point down, hips swaying
      const s = Math.sin(t * Math.PI);
      return { aLz: s > 0 ? 2.6 : 0.5, aRz: s > 0 ? -0.4 : -2.4, aLx: -0.2, aRx: -0.2, hy: s * 0.25, hx: -0.1, bounce: Math.abs(Math.sin(t * Math.PI * 2)) * 0.03,
        spin: 0, sway: Math.sin(t * Math.PI * 2) * 0.09, lL: Math.max(0, s) * 0.3, lR: Math.min(0, s) * 0.3 };
    },
    noodle(t) {          // arms up, waving side to side
      const s = Math.sin(t * 5);
      return { aLz: 2.5 + s * 0.35, aRz: -2.5 + s * 0.35, aLx: 0, aRx: 0, hy: s * 0.2, hx: 0, bounce: Math.abs(Math.sin(t * 5)) * 0.035, spin: 0, sway: s * 0.14, lL: s * 0.12, lR: s * 0.12 };
    },
    spin(t) {            // arms out and two full spins
      const turn = (t > 1.4 ? ease(clamp((t - 1.4) / 1.4, 0, 1)) : 0) + (t > 4.2 ? ease(clamp((t - 4.2) / 1.4, 0, 1)) : 0);
      return { aLz: 1.45, aRz: -1.45, aLx: 0, aRx: 0, hy: 0, hx: -0.12, bounce: Math.abs(Math.sin(t * Math.PI * 2.2)) * 0.05, spin: turn * Math.PI * 2, sway: 0, lL: 0.12, lR: -0.12 };
    },
    twist(t) {           // twisting hips, bent arms pumping
      const s = Math.sin(t * 7);
      return { aLz: 0.7, aRz: -0.7, aLx: -1.1 + s * 0.4, aRx: -1.1 - s * 0.4, hy: -s * 0.25, hx: 0, bounce: Math.abs(s) * 0.02, spin: s * 0.45, sway: 0, lL: s * 0.25, lR: s * 0.25 };
    },
  };
  const ZERO = { aLz: 0, aRz: 0, aLx: 0, aRx: 0, hy: 0, hx: 0, bounce: 0, spin: 0, sway: 0, lL: 0, lR: 0 };
  let lastDance = "";
  function startDance() {
    const names = Object.keys(DANCES).filter((n) => n !== lastDance);
    lastDance = names[(Math.random() * names.length) | 0];
    dance = { name: lastDance, t0: now(), len: 7 };
    notesEl.hidden = false;
  }
  function stopDance() { if (dance) { dance.stopping = true; } }

  /* ---------- pointer: poke, drag limbs, spin, look ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const partOf = (obj) => {
    for (let o = obj; o; o = o.parent) {
      const n = o.name || "";
      if (/^Head$/.test(n)) return "head";
      if (/^(UpperArm_L|Shoulder_L)$/.test(n)) return "armL";
      if (/^(UpperArm_R|Shoulder_R)$/.test(n)) return "armR";
      if (/^Leg_L$/.test(n)) return "legL";
      if (/^Leg_R$/.test(n)) return "legR";
      if (/^(Chest|Logo|Scarf|Abdomen|Pelvis)$/.test(n)) return "body";
    }
    return "body";
  };
  const hit = (cx, cy) => {
    const r = cv.getBoundingClientRect();
    if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return null;
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const h = ray.intersectObject(rig, true)[0];
    return h ? partOf(h.object) : null;
  };
  const screenOf = (obj) => {
    const v = obj.getWorldPosition(new THREE.Vector3()).project(camera), r = cv.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  };
  const inStage = (cx, cy) => { const r = stage.getBoundingClientRect(); return cx >= r.left - 40 && cx <= r.right + 40 && cy >= r.top - 40 && cy <= r.bottom + 20; };

  let drag = null;           // { kind: "armL"|..|"spin", id, x0, y0, base, ang0 }
  about.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest("button, a")) return;
    const part = hit(e.clientX, e.clientY);
    if (!part && !inStage(e.clientX, e.clientY)) return;
    e.preventDefault();
    touch();
    const kind = !part ? "spin" : part;
    drag = { kind, id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, yaw0: yaw, part };
    if (/^(arm|leg)/.test(kind)) {
      const piv = kind === "armL" ? armLP : kind === "armR" ? armRP : kind === "legL" ? legL : legR;
      const o = screenOf(piv);
      drag.origin = o;
      drag.ang0 = Math.atan2(e.clientX - o.x, e.clientY - o.y);
      drag.base = (kind === "armL" ? S.armLz : kind === "armR" ? S.armRz : kind === "legL" ? S.legLz : S.legRz).a;
    }
    try { about.setPointerCapture(e.pointerId); } catch (_) {}
  });
  about.addEventListener("pointermove", (e) => {
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = now();
    if (!drag || e.pointerId !== drag.id) {
      // hovering the robot counts as interacting, and shows what can be grabbed
      const part = e.pointerType === "mouse" ? hit(e.clientX, e.clientY) : null;
      if (part && part !== stage.dataset.hover && expr === "neutral") feel("curious", 1.6);
      stage.dataset.hover = part || "";
      if (part) touch();
      return;
    }
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      if (/^(arm|leg)/.test(drag.kind)) surprised();
      if (drag.kind === "body" || drag.kind === "head") drag.kind = "spin";    // dragging the body or head turns the robot
    }
    if (!drag.moved) return;
    touch();
    if (drag.kind === "spin") {
      const ny = drag.yaw0 + dx * 0.012;
      yawV = (ny - yaw) * 60; yaw = ny;
    } else {
      const s = drag.kind === "armL" ? S.armLz : drag.kind === "armR" ? S.armRz : drag.kind === "legL" ? S.legLz : S.legRz;
      const ang = Math.atan2(e.clientX - drag.origin.x, e.clientY - drag.origin.y);
      let t = drag.base + wrapPi(ang - drag.ang0);
      t = /^arm/.test(drag.kind) ? (drag.kind === "armL" ? clamp(t, -0.6, 3.0) : clamp(t, -3.0, 0.6)) : clamp(t, -0.9, 0.9);
      s.t = t; s.k = 160; s.c = 16;
      const sx = drag.kind === "armL" ? S.armLx : drag.kind === "armR" ? S.armRx : null;
      if (sx) { sx.t = clamp(-dy * 0.002, -0.6, 0.6) * 0; }
    }
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) {                       // a tap
      if (drag.part === "head") poke();
      else if (drag.part === "body") joke();
      else if (drag.part) surprised();
    }
    Object.values(S).forEach((s) => { s.t = 0; s.k = 70; s.c = 5; });      // let go: swing back with a wobble
    drag = null; touch();
  };
  about.addEventListener("pointerup", endDrag);
  about.addEventListener("pointercancel", endDrag);
  stage.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); joke(); } });
  addEventListener("pointermove", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = now(); }, { passive: true });

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  let running = false, onScreen = false, blinkAt = 2, greeted = false;
  const v3 = new THREE.Vector3();
  const tick = () => {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05), T = now();
    mixer.update(dt);

    // dancing after 5 s with no interaction (not while talking, dragging or with the chat open)
    const chatOpen = !!document.querySelector(".rb-panel:not([hidden])");
    if (!dance && !sleepy && !drag && !talking && !jokeOn && !chatOpen && T - lastTouch > 5 && T > nextDanceAt) {
      if (dancesInARow >= 3) { sleepy = true; } else { dancesInARow++; startDance(); }
    }
    if (dance) {
      const dt0 = T - dance.t0;
      if (dance.stopping || dt0 > dance.len) { danceW = Math.max(0, danceW - dt * 3); if (danceW === 0) { dance = null; notesEl.hidden = true; nextDanceAt = T + 5 + Math.random() * 4; if (Math.random() < 0.3 && autoJokes < 3) { autoJokes++; joke(); } } }
      else danceW = Math.min(1, danceW + dt * 2.5);
    }
    const D = dance ? DANCES[dance.name](T - dance.t0) : ZERO;
    const w = danceW;

    // springs (limbs)
    Object.values(S).forEach((s) => stepSpring(s, dt));
    if (armLP) armLP.rotation.set(D.aLx * w + S.armLx.a, 0, D.aLz * w + S.armLz.a);
    if (armRP) armRP.rotation.set(D.aRx * w + S.armRx.a, 0, D.aRz * w + S.armRz.a);
    if (legL) legL.rotation.z = D.lL * w + S.legLz.a;
    if (legR) legR.rotation.z = D.lR * w + S.legRz.a;

    // turning the robot: free 360°, with a little momentum; drifts back to the front when left alone
    if (!drag || drag.kind !== "spin") {
      yaw += yawV * dt; yawV *= Math.pow(0.02, dt);
      if (T - lastTouch > 4 && Math.abs(yawV) < 0.2) { const front = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2; yaw += (front - yaw) * Math.min(1, dt * 1.5); }
    }
    rig.rotation.y = yaw + D.spin * w;
    rig.rotation.z = D.sway * w;
    rig.position.y = D.bounce * w;

    // head: follows the mouse when it faces you, wobbles when poked, grooves when dancing
    const facing = Math.cos(yaw) > 0.4;
    const still = T - pointer.t > 4;
    let tx = 0, ty = 0;
    if (facing && headP) {
      const hs = screenOf(headP);
      tx = still ? Math.sin(T * 0.35) * 0.25 : clamp((pointer.x - hs.x) / 700, -1, 1) * 0.55;
      ty = still ? Math.sin(T * 0.27) * 0.06 : clamp((pointer.y - hs.y) / 500, -1, 1) * 0.3;
    }
    lookYaw += (tx - lookYaw) * Math.min(1, dt * 6); lookPitch += (ty - lookPitch) * Math.min(1, dt * 6);
    const wt = T - wobbleAt, wob = wt < 2.4 ? Math.exp(-wt * 2.2) * Math.sin(wt * 16) * 0.32 : 0;
    const nod = talking ? Math.sin(T * 7.5) * 0.04 + Math.sin(T * 3.1) * 0.025 : 0;
    // which expression shows now, blended smoothly toward its shape
    if (T > exprUntil) { if (exprAfter) { const [n, d] = exprAfter; feel(n, d); } else expr = mood(); }
    if (thinking && T > exprUntil - 29) expr = "confused";
    if (Math.cos(yaw) < -0.55 && !drag) expr = "embarrassed";            // turned round to see its back
    const E = EX[expr] || EX.neutral, k = Math.min(1, dt * 7);
    for (const key in cur) if (typeof cur[key] === "number" && typeof E[key] === "number") cur[key] += (E[key] - cur[key]) * k;
    const tgtTint = E.tint ? TINTS[E.tint] : null;
    curTint.lerp(tgtTint || new THREE.Color(0, 0, 0), k);
    const tintAmt = cur.tAmt;
    const laughing = expr === "laughing", dizzy = expr === "dizzy" || T < dizzyUntil && expr !== "angry";
    const laugh = laughing ? Math.abs(Math.sin(T * 14)) * 0.08 : 0;
    const droop = expr === "sleepy" ? Math.sin(T * 0.8) * 0.05 : 0;
    if (headP) headP.rotation.set(lookPitch * (1 - w) + D.hx * w + nod - laugh + cur.hp + droop, lookYaw * (1 - w) + D.hy * w, wob + cur.hz + (dizzy ? Math.sin(T * 6) * 0.08 : 0), "YXZ");

    // face: natural blinking and little eye darts, the current expression, talking
    if (T > blinkAt) blinkAt = T + 2.2 + Math.random() * 3.5;
    const blink = blinkAt - T < 0.12 && expr !== "sleepy" ? 0.12 : 1;
    if (T > eyeDart.at) eyeDart = { x: (Math.random() - 0.5) * 0.012, y: (Math.random() - 0.5) * 0.008, at: T + 0.8 + Math.random() * 2.4 };
    if (eyeL && eyeR) {
      const busy = expr !== "neutral" && expr !== "happy" && expr !== "curious";
      const dx = (busy ? 0 : eyeDart.x) + cur.lookX, dy = (busy ? 0 : eyeDart.y) + cur.lookY;
      eyeL.scale.set(eyeBase.x * cur.eLx, eyeBase.y * cur.eLy * blink, eyeBase.z);
      eyeR.scale.set(eyeBase.x * cur.eRx, eyeBase.y * cur.eRy * blink, eyeBase.z);
      if (!eyeL.userData.p0) { eyeL.userData.p0 = eyeL.position.clone(); eyeR.userData.p0 = eyeR.position.clone(); }
      eyeL.position.set(eyeL.userData.p0.x + dx, eyeL.userData.p0.y + dy, eyeL.userData.p0.z);
      eyeR.position.set(eyeR.userData.p0.x + dx, eyeR.userData.p0.y + dy, eyeR.userData.p0.z);
      eyeL.rotation.z = dizzy ? T * 14 : cur.tilt;
      eyeR.rotation.z = dizzy ? -T * 14 : -cur.tilt;
    }
    if (smile) {
      if (talking) { const open = 1 + Math.abs(Math.sin(T * 11)) * 1.1 + Math.abs(Math.sin(T * 4.3)) * 0.5; smile.scale.set(smileBase.x * cur.mx * 0.95, smileBase.y * Math.max(0.6, Math.abs(cur.my)) * open * Math.sign(cur.my || 1), smileBase.z); }
      else smile.scale.set(smileBase.x * cur.mx, smileBase.y * (cur.my + (laughing ? Math.abs(Math.sin(T * 14)) * 0.5 : 0)) * (dizzy ? 1 + Math.sin(T * 9) * 0.25 : 1), smileBase.z);
      smile.rotation.z = cur.mr + (dizzy ? Math.sin(T * 7) * 0.3 : 0);
    }
    if (faceMat) {
      faceMat.emissive.copy(faceCol).lerp(curTint.r + curTint.g + curTint.b > 0 ? curTint : faceCol, Math.min(1, tintAmt));
      faceMat.emissiveIntensity = faceGlow * (1 + (expr === "angry" ? -0.1 : 0) + (expr === "excited" ? 0.25 : 0)) * (talking ? 1.15 + Math.sin(T * 9) * 0.15 : 1) * (expr === "sleepy" ? 0.6 : 1);
    }
    if (visorMat) visorMat.emissive.copy(curTint).multiplyScalar(0.32 * tintAmt * (E.tint === "gold" ? 0 : 1));   // a soft glow on the glass: red when angry, a blush when embarrassed
    starsEl.hidden = !dizzy; zzzEl.hidden = expr !== "sleepy"; qEl.hidden = expr !== "confused"; exEl.hidden = expr !== "surprised";
    sweatEl.hidden = expr !== "embarrassed";

    // jokes: finish if the voice never reports the end; tell one now and then on its own
    if (jokeOn && T > jokeEndAt) endJoke();
    if (!jokeOn && !dance && !talking && !chatOpen && autoJokes < 3 && T - lastTouch > 40 && Math.random() < dt / 25) { autoJokes++; joke(); }

    // floating bits follow the head; the shadow follows the feet
    if (headP) {
      const hs = screenOf(headP), sr = stage.getBoundingClientRect();
      fx.style.setProperty("--hx", hs.x - sr.left + "px");
      fx.style.setProperty("--hy", hs.y - sr.top + "px");
    }
    if (floor) floor.style.transform = `translateX(-50%) scaleX(${1 - D.bounce * w * 4})`;

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };

  // render only while the About section is on screen and the tab is visible
  const setRun = () => {
    const on = onScreen && !document.hidden;
    if (on && !running) { running = true; clock.getDelta(); requestAnimationFrame(tick); }
    else if (!on) running = false;
  };
  new IntersectionObserver(([en]) => {
    onScreen = en.isIntersecting; setRun();
    if (onScreen && !greeted) { greeted = true; setTimeout(doWave, 400); lastTouch = now(); }
  }, { rootMargin: "120px" }).observe(stage);
  document.addEventListener("visibilitychange", setRun);
  renderer.render(scene, camera);
}

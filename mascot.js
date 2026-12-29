/* =====================================================================
   The 3D robot assistant (img/ras-robot.glb), in the About section.

   - poke its head: it shouts one of its lines ("Stop it!", "I have feelings too!" ...),
     its face goes red and angry, and its shoulders hunch up
   - grab a hand or a foot and drag it: the limb follows with weight and momentum (physics + IK),
     never passes through the body, and swings back when you let go ("Oh my!")
   - tap its chest: it tells a joke (and it tells one now and then on its own)
   - 12 facial expressions that blend smoothly, driven by everything above and by the
     main chat (curious while you type, thinking, happy/excited/confused/sad replies)
   - drag anywhere else on it, or around it: spin it to see its sides and back
   - leave it alone for 5 seconds: a random funny idle move (hip shake, twerk, scratch, stretch, look around,
     shrug, foot tapping); "Make Me Dance!" starts one of 7 dances with music
   - its head follows the mouse, and it talks along with the chat's voice
   Loads after the page, only where WebGL works and motion isn't reduced;
   otherwise a picture of its face stays and opens the chat.
   ===================================================================== */
import { rigRobot, shapeHand } from "./robot-rig.js";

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
  // the intro beside the robot: open the chat, ask a topic, switch the dance music
  const zone = document.getElementById("robot");
  if (!zone) return;
  const chatBtn = zone.querySelector(".rz-chat");
  if (chatBtn) chatBtn.addEventListener("click", () => window.RASBot && window.RASBot.open());
  zone.querySelectorAll("[data-ask]").forEach((b) => b.addEventListener("click", () => {
    if (!window.RASBot) return;
    window.RASBot.open();
    setTimeout(() => window.RASBot.send(b.dataset.ask), 250);
  }));
  const mb = zone.querySelector(".rz-music");
  if (mb) {
    if (reduce || !okGL) { mb.hidden = true; return; }       // no 3D robot, no dancing
    const paint = () => {
      const on = !window.RASMusic || window.RASMusic.enabled;
      mb.setAttribute("aria-pressed", String(on));
      mb.querySelector(".rz-music-t").textContent = on ? "Dance music on" : "Dance music off";
    };
    mb.addEventListener("click", () => { if (window.RASMusic) window.RASMusic.enabled = !window.RASMusic.enabled; paint(); });
    paint();
  }
}

/* ---------- small helpers ---------- */
const POKE_LINES = ["Stop it!", "Please don't!", "It hurts!", "I have feelings too!", "I'm gonna tell on you!", "This is why AI will someday take over the world!"];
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

  // joints: knees, ankles, wrists and three joints on every finger; legs 30% longer (see robot-rig.js)
  const RIG = rigRobot(THREE, robot, { legStretch: 1.3 });
  const legL = RIG.legs.L && RIG.legs.L.hip, legR = RIG.legs.R && RIG.legs.R.hip;

  // pivots carry the extra movement on top of the built-in Idle/Wave clips
  const pivotFor = (node) => {
    if (!node) return null;
    const p = new THREE.Group(); p.name = node.name + "_pivot";
    p.position.copy(node.position); node.parent.add(p); node.position.set(0, 0, 0); p.add(node);
    return p;
  };
  // the clips move the chest up and down; drop that track so the chest can carry a pivot (we add our own breathing)
  gltf.animations.forEach((a) => { a.tracks = a.tracks.filter((t) => t.name !== "Chest.position"); });
  const chestP = pivotFor(N("Chest"));
  const head = N("Head"), headP = pivotFor(head);
  const elbowLP = pivotFor(N("Forearm_L")), elbowRP = pivotFor(N("Forearm_R"));
  const armLP = pivotFor(N("UpperArm_L")), armRP = pivotFor(N("UpperArm_R"));
  const upperL = N("UpperArm_L"), upperR = N("UpperArm_R"), foreL = N("Forearm_L"), foreR = N("Forearm_R");
  // shoulder joints: a collarbone pivot near the neck carries the shoulder cap and the arm, so the
  // shoulder can lift, drop and roll forward/back; the cap also turns part-way with the arm so it
  // stays seated on it instead of the arm sliding out from under it
  const capLP = pivotFor(N("Shoulder_L")), capRP = pivotFor(N("Shoulder_R"));
  const clavFor = (side, armP, capP) => {
    if (!armP) return null;
    const c = new THREE.Group(); c.name = "Clavicle_" + side;
    c.position.set(armP.position.x * 0.3, armP.position.y - 0.02, 0);
    armP.parent.add(c);
    [armP, capP].forEach((o) => { if (o) { o.position.sub(c.position); c.add(o); } });
    return c;
  };
  const clavL = clavFor("L", armLP, capLP), clavR = clavFor("R", armRP, capRP);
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
  const touch = (stop = true) => {
    lastTouch = now();
    if (stop && dance) stopDance();
    if (gesture && gesture.kind === "idle") endGesture();
    idleCount = 0;
    if (sleepy) { sleepy = false; feel("surprised", 0.9, ["happy", 1.5]); }
  };
  const S = { armLz: spring(), armLx: spring(), armRz: spring(), armRx: spring(), legLz: spring(), legRz: spring(), shL: spring(), shR: spring() };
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
    smug:        { eLx: 1.05, eLy: 0.55, eRx: 1.05, eRy: 0.75, tilt: 0.12, mx: 1.05, my: 0.9, mr: 0.28, tAmt: 0, hz: 0.1, hp: -0.06, lookX: 0.008, lookY: 0 },
    wink:        { eLx: 1.1, eLy: 0.9, eRx: 1.1, eRy: 0.08, tilt: 0, mx: 1.2, my: 1.4, mr: 0.15, tAmt: 0, hz: 0.14, hp: -0.04, lookX: 0, lookY: 0 },
    meh:         { eLx: 1.05, eLy: 0.42, eRx: 1.05, eRy: 0.42, tilt: -0.05, mx: 0.85, my: 0.22, mr: 0.1, tAmt: 0, hz: -0.06, hp: 0.04, lookX: -0.01, lookY: 0.004 },
    embarrassed: { eLx: 0.9, eLy: 0.7, eRx: 0.9, eRy: 0.7, tilt: -0.2, mx: 0.6, my: 0.7, mr: 0.2, tint: "pink", tAmt: 0.75, hz: -0.1, hp: 0.12, lookX: -0.015, lookY: -0.012 },
  };
  const TINTS = { red: new THREE.Color(1, 0.08, 0.08), blue: new THREE.Color(0.25, 0.4, 1), gold: new THREE.Color(1, 0.8, 0.2), pink: new THREE.Color(1, 0.35, 0.6) };
  const cur = { ...EX.neutral }, curTint = new THREE.Color(0, 0, 0);
  let expr = "neutral", exprUntil = 0, exprAfter = null;
  // show an expression for a while (then go back to the mood underneath, or to `after`)
  function feel(name, secs = 2.5, after = null) { expr = name; exprUntil = now() + secs; exprAfter = after; }
  const mood = () => (sleepy ? "sleepy" : dance ? "excited" : "neutral");
  let sleepy = false, idleCount = 0, eyeDart = { x: 0, y: 0, at: 0 };
  let talking = false, speakingOwn = false;
  let yaw = 0, yawV = 0, orbiting = false, lookYaw = 0, lookPitch = 0;
  const pointer = { x: 0, y: 0, t: 0, inside: false };
  let dance = null, danceW = 0, nextIdleAt = now() + 5;
  let gesture = null, gestureW = 0;          // a short body move: an idle animation or a joke's punchline move

  /* ---------- speech + bubble ---------- */
  // the robot speaks with the chat's voice (no separate text box; the chat is the only chat)
  const voice = (text, opts) => {
    const heard = window.RASBot && window.RASBot.say ? window.RASBot.say(text, opts) : false;
    speakingOwn = heard;
    return heard;
  };
  let hunchUntil = 0;
  addEventListener("rasbot:speaking", (e) => {
    talking = !!e.detail.on;
    about.classList.toggle("is-talking", talking);
    if (talking) { stopDance(); if (window.RASMusic) window.RASMusic.stop(0.2); }   // never play music over the voice
    if (talking && gesture && gesture.kind === "idle") endGesture();             // idle moves never run over the voice
    if (!talking && speakingOwn) { speakingOwn = false; if (jk) jokeNext(); }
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
    wobbleAt = now();
    feel("angry", 2.6);                                  // red-faced and annoyed (no dizziness)
    hunchUntil = now() + 1.1;                            // shoulders hunch up in protest
    voice(pick(POKE_LINES, "poke"), { pitch: 1.4, rate: 1.12 });
    S.armLz.v += 6; S.armRz.v -= 6;                     // arms flinch
    handShock("armL"); handShock("armR");
  }
  // hands: a quick startled splay of the fingers
  const shockUntil = { armL: 0, armR: 0 };
  function handShock(kind) { shockUntil[kind] = now() + 0.8; }
  function surprised() {
    feel("surprised", 1.4, ["embarrassed", 1.2]);
    voice(pick(DRAG_LINES, "drag"), { pitch: 1.3, rate: 1.1 });
  }
  // jokes come from BOT_JOKES in content.js: { setup, punch, face, move } (a plain "Setup? Punchline!" string works too)
  const JOKES = (typeof BOT_JOKES !== "undefined" && BOT_JOKES.length ? BOT_JOKES : ["Why did the robot cross the road? It was programmed to!"])
    .map((j) => {
      if (typeof j !== "string") return j;
      const i = j.indexOf("?");
      return i > 0 && i < j.length - 1 ? { setup: j.slice(0, i + 1), punch: j.slice(i + 1).trim() } : { setup: "", punch: j };
    });
  const LAUGHS = ["Ha ha!", "Hehe!", "Ha! Get it?", "Ba dum tss!", "Ha ha ha!"];
  let jk = null, autoJokes = 0;                     // the joke in progress: { j, stage, until }
  // speak a line; returns when to move on if the voice never reports that it finished (or there's no voice)
  const say = (text, opts) => { const est = Math.max(1.2, text.split(/\s+/).length * 0.36); return voice(text, opts) ? now() + est * 2 + 2 : now() + est; };
  function joke() {
    if (jk) return;
    touch(); endGesture();
    const j = pick(JOKES, "joke");
    jk = { j, stage: "setup" };
    feel("curious", 30);                                                    // leaning in, eyes glancing about
    if (j.setup) jk.until = say(j.setup, { pitch: 1.15, rate: 1.0 });
    else jokeNext();
  }
  function jokeNext() {
    if (!jk) return;
    const j = jk.j;
    if (jk.stage === "setup") {                                             // a beat of comic timing
      jk.stage = "pause"; jk.until = now() + 0.45;
      feel("smug", 1);
    } else if (jk.stage === "pause") {                                      // the punchline, with its face and move
      jk.stage = "punch";
      feel(j.face || "excited", 30);
      startGesture(j.move || "shrug", "joke");
      jk.until = say(j.punch, { pitch: 1.25, rate: 1.04 });
    } else if (jk.stage === "punch") {                                      // it cracks itself up
      jk.stage = "laugh";
      feel("laughing", 1.9, [Math.random() < 0.4 ? "wink" : "happy", Math.random() < 0.4 ? 0.9 : 2.5]);
      startGesture("laughShake", "joke");
      jk.until = Math.random() < 0.7 ? say(pick(LAUGHS, "laugh"), { pitch: 1.5, rate: 1.15 }) : now() + 1.8;
    } else {
      jk = null;
    }
  }
  function cancelJoke() { if (jk) { jk = null; if (window.RASBot && window.RASBot.hush) window.RASBot.hush(); } }


  /* ---------- dances: 7 styles, moving on the beat of the music ----------
     Every pose value is a function of the beat (b), so the moves follow whatever tempo is playing.
     Shoulders: uL/uR lift, fL/fR roll forward · Arms: aLz/aRz raise sideways (left +, right -), aLx/aRx swing forward (-) and back (+), eL/eR bend the elbows (-)
     Wrists: wLx/wRx flex, wLz/wRz tilt · Hands: gL/gR grip (0 open … 1 fist), pL/pR point the index finger, sL/sR spread
     Body: cX lean forward, cY twist, cZ side bend · hips: shift (side step), roll · head: hx nod, hy turn, hz tilt
     Legs: lLx/lRx swing the thigh forward (-), kL/kR bend the knee, lLz/lRz step out (left +, right -)
     dip: both knees bend and the body sinks (on the beat) · bounce: lift · spin: whole turn. Feet stay flat on their own. */
  const TAU = Math.PI * 2;
  const pulse = (b) => Math.pow(0.5 - 0.5 * Math.cos(TAU * b), 2);           // a soft bump on every beat
  const accent = (b, sharp = 6) => Math.exp(-sharp * (b - Math.floor(b)));     // a quick accent right on the beat
  const go = (x) => ease(clamp(x, 0, 1));
  const mix = (A, B, f) => { const o = {}; for (const k in A) o[k] = A[k] + ((B[k] ?? 0) - A[k]) * f; return o; };
  const POSE0 = { wgL: 0, wgR: 0, aLy: 0, aRy: 0, aLz: 0, aRz: 0, aLx: 0, aRx: 0, eL: 0, eR: 0, wLx: 0, wRx: 0, wLz: 0, wRz: 0, gL: 0.3, gR: 0.3, pL: 0, pR: 0, sL: 0.1, sR: 0.1,
    uL: 0, uR: 0, fL: 0, fR: 0, cX: 0, cY: 0, cZ: 0, hx: 0, hy: 0, hz: 0, shift: 0, roll: 0, lLx: 0, lRx: 0, kL: 0, kR: 0, lLz: 0, lRz: 0, dip: 0, bounce: 0, spin: 0 };
  const P = (o) => ({ ...POSE0, ...o });
  // the closing pose for every dance: arms up in a V, jazz hands, chin up
  const TA_DA = P({ aLz: 2.35, aRz: -2.35, aLx: -0.15, aRx: -0.15, eL: -0.2, eR: -0.2, gL: 0, gR: 0, sL: 1, sR: 1, wLx: -0.2, wRx: -0.2,
    hx: -0.18, cX: -0.05, lLz: 0.12, lRz: -0.12, dip: 0.08 });

  const DANCES = {
    groove(b) {          // relaxed two-step: side steps, knees dipping on the beat, swinging bent arms, nodding head
      const s = Math.sin(Math.PI * b), n = pulse(b);
      return P({ shift: 0.035 * s, roll: -0.03 * s, cZ: 0.05 * s, cY: 0.14 * s, cX: 0.03 * n,
        aLz: 0.28, aRz: -0.28, aLx: -0.35 + 0.42 * s, aRx: -0.35 - 0.42 * s, eL: -1.25 + 0.2 * s, eR: -1.25 - 0.2 * s,
        wLx: 0.25 * s, wRx: -0.25 * s, gL: 0.6, gR: 0.6, uL: 0.07 * Math.max(0, s), uR: 0.07 * Math.max(0, -s), fL: 0.06 * s, fR: -0.06 * s,
        lLz: 0.14 * Math.max(0, -s), lRz: -0.14 * Math.max(0, s), kL: 0.25 * Math.max(0, -s), kR: 0.25 * Math.max(0, s), dip: 0.2 * n,
        hx: 0.1 * n, hz: -0.08 * s, hy: 0.12 * s });
    },
    disco(b) {           // point up to the sky, then down across the body; swaps arms every 8 beats
      const ph = b % 4, up = go((ph < 2 ? ph : 4 - ph) * 1.6 - 0.6), side = Math.floor(b / 8) % 2 ? -1 : 1;
      const z = 0.45 + (-2.5 - 0.45) * up, x = -0.75 + (-0.35 + 0.75) * up;
      const hipSway = Math.sin(Math.PI * b), n = pulse(b);
      const pose = { aRz: z, aRx: x, eR: -0.15, gR: 1, pR: 1, wRx: -0.15, uR: 0.1 * up,
        aLz: 0.3 + 0.08 * hipSway, aLx: -0.15 + 0.2 * hipSway, eL: -0.7, gL: 0.65, wLx: 0.2,   // the other arm loose, swinging with the hips
        hy: -(0.45 - 0.7 * up), hx: -0.25 * up + 0.12 * (1 - up), cZ: 0.08 - 0.16 * up, cY: 0.2 - 0.35 * up,
        shift: 0.04 * hipSway, roll: -0.035 * hipSway, lRz: -0.16 * Math.max(0, hipSway), lLz: 0.16 * Math.max(0, -hipSway),
        kR: 0.3 * Math.max(0, -hipSway), kL: 0.3 * Math.max(0, hipSway), dip: 0.14 * n };
      if (side < 0) {   // mirror: the left arm points
        return P({ aLz: -pose.aRz, aLx: pose.aRx, eL: pose.eR, gL: pose.gR, pL: pose.pR, wLx: pose.wRx, uL: pose.uR,
          aRz: -pose.aLz, aRx: pose.aLx, eR: pose.eL, gR: pose.gL, wRx: pose.wLx,
          hy: -pose.hy, hx: pose.hx, cZ: -pose.cZ, cY: -pose.cY, shift: pose.shift, roll: pose.roll,
          lRz: pose.lRz, lLz: pose.lLz, kL: pose.kL, kR: pose.kR, dip: pose.dip });
      }
      return P(pose);
    },
    raiseTheRoof(b) {     // open palms pushing up on every beat, then a flowing arm wave
      const n = pulse(b), s = Math.sin(Math.PI * b), a = accent(b);
      const roof = P({ aLz: 2.45 + 0.22 * a, aRz: -2.45 - 0.22 * a, aLx: -0.25, aRx: -0.25, eL: -1.55 + 0.35 * a, eR: -1.55 + 0.35 * a,
        wLx: 0.9, wRx: 0.9, gL: 0.05, gR: 0.05, sL: 0.7, sR: 0.7, uL: 0.12 * a, uR: 0.12 * a,
        cX: -0.07, hx: 0.16 * n - 0.1, shift: 0.03 * s, roll: -0.03 * s, dip: 0.22 * n, lLz: 0.1, lRz: -0.1 });
      const w = Math.sin(TAU * b / 2), w2 = Math.sin(TAU * b / 2 - 1.2);
      const wave = P({ aLz: 1.45 + 0.45 * w, aRz: -1.45 + 0.45 * w2,
        eL: -0.65 * Math.max(0, Math.sin(TAU * b / 2 - 0.8)), eR: -0.65 * Math.max(0, -Math.sin(TAU * b / 2 - 2)),
        wLz: 0.6 * Math.sin(TAU * b / 2 - 1.6), wRz: 0.6 * Math.sin(TAU * b / 2 - 2.8), gL: 0.1, gR: 0.1, sL: 0.4, sR: 0.4,
        aLx: -0.1, aRx: -0.1, cZ: -0.12 * w, hz: -0.14 * w, roll: 0.04 * w, shift: -0.03 * w, dip: 0.1 * n });
      return b % 16 < 8 ? mix(roof, wave, go(b % 8 - 7)) : mix(wave, roof, go(b % 8 - 7));
    },
    jog(b) {             // the running man: knees up in turn, fists pumping, bouncing on every beat
      const s = Math.sin(Math.PI * b), n = pulse(b), up = (v) => Math.max(0, v);
      return P({ lLx: -0.95 * up(s), lRx: -0.95 * up(-s), kL: 1.55 * up(s), kR: 1.55 * up(-s),
        aLx: 0.55 * s - 0.15, aRx: -0.55 * s - 0.15, aLz: 0.18, aRz: -0.18, eL: -1.55, eR: -1.55, gL: 0.95, gR: 0.95, fL: -0.12 * s, fR: 0.12 * s,
        cY: -0.14 * s, cX: 0.06, hx: 0.08 * n, hy: 0.08 * s, bounce: 0.03 * n, dip: 0.08 * (1 - n), roll: -0.02 * s });
    },
    floss(b) {           // hips one way, arms the other, one arm in front and one behind
      const h = Math.sin(Math.PI * b), f = Math.cos(Math.PI * b);
      return P({ shift: 0.05 * h, roll: -0.04 * h, aLz: 0.12 - 0.42 * h, aRz: -0.12 - 0.42 * h, aLx: -0.42 * f, aRx: 0.42 * f,
        eL: -0.12, eR: -0.12, gL: 0.75, gR: 0.75, wLz: -0.3 * h, wRz: -0.3 * h, fL: 0.12 * f, fR: -0.12 * f, uL: 0.05 * Math.max(0, -h), uR: 0.05 * Math.max(0, h),
        cZ: 0.06 * h, cY: 0.08 * f, hz: -0.1 * h, hy: -0.15 * h,
        lLz: 0.1 * Math.max(0, h), lRz: -0.1 * Math.max(0, -h), kL: 0.2 * Math.max(0, -h), kR: 0.2 * Math.max(0, h), dip: 0.1 * pulse(b) });
    },
    twist(b) {           // low, knees bent, hips and shoulders twisting against each other
      const s = Math.sin(Math.PI * b), n = pulse(b);
      return P({ spin: 0.32 * s, cY: -0.62 * s, aLx: -0.9, aRx: -0.9, aLz: 0.55 + 0.15 * s, aRz: -0.55 + 0.15 * s, eL: -1.2, eR: -1.2,
        gL: 0.5, gR: 0.5, wLz: 0.3 * s, wRz: 0.3 * s, fL: -0.14 * s, fR: 0.14 * s,
        hy: 0.35 * s, hx: 0.06 * n, lLz: 0.1 * s, lRz: 0.1 * s, kL: 0.2 * Math.max(0, s), kR: 0.2 * Math.max(0, -s), dip: 0.32 + 0.1 * n });
    },
    showtime(b) {        // grooves, spins with arms out, then strikes a pose
      if (b < 14) return DANCES.groove(b);
      const k = go((b - 14) / 4);
      const out = P({ aLz: 1.5, aRz: -1.5, aLx: 0, aRx: 0, eL: -0.1, eR: -0.1, gL: 0, gR: 0, sL: 0.8, sR: 0.8,
        hx: -0.12, lLz: 0.08, lRz: -0.08, bounce: 0.05 * Math.sin(Math.PI * k), spin: TAU * k });
      return b < 15 ? mix(DANCES.groove(b), out, go(b - 14)) : out;
    },
  };
  /* ---------- short body moves: funny idle animations, and the moves that go with joke punchlines ----------
     pose(t) uses the same pose values as the dances (t in seconds). faces: [time, expression, seconds] */
  const sn = Math.sin, up = (v) => Math.max(0, v);
  const GESTURES = {
    // --- idle animations (picked at random after 5 seconds with nobody interacting) ---
    hipShake: { idle: true, len: 3.4, faces: [[0, "excited", 2.2], [2.2, "smug", 1.4]], pose: (t) => {
      const h = sn(t * 10);
      return P({ shift: 0.055 * h, roll: -0.05 * h, cZ: 0.06 * h, kL: 0.22 * up(h), kR: 0.22 * up(-h), dip: 0.12,
        aLz: 0.45, aRz: -0.45, aLx: -0.3, aRx: -0.3, eL: -1.3, eR: -1.3, gL: 0.8, gR: 0.8, hz: -0.1 * sn(t * 5), uL: 0.06 * up(h), uR: 0.06 * up(-h) }); } },
    twerk: { idle: true, len: 3.8, faces: [[0, "excited", 3.0], [3.0, "wink", 1.4]], pose: (t) => {
      const turn = go(t / 0.6) - go((t - 3.1) / 0.6), bend = go((t - 0.5) / 0.4) * (1 - go((t - 2.9) / 0.3)), b = Math.abs(sn(t * 15));
      return P({ spin: Math.PI * turn, cX: 0.45 * bend, dip: 0.34 * bend, bounce: 0.028 * b * bend, roll: 0.035 * sn(t * 15) * bend,
        aLx: -0.95 * bend, aRx: -0.95 * bend, aLz: 0.25, aRz: -0.25, eL: -0.3, eR: -0.3, gL: 0.7, gR: 0.7, hy: 0.9 * bend, hx: -0.15 * bend }); } },
    buttScratch: { idle: true, len: 4.0, faces: [[0, "meh", 2.7], [2.7, "embarrassed", 1.6]], pose: (t) => {
      const turn = go(t / 0.6) * (1 - go((t - 3.3) / 0.6)), reach = go((t - 0.4) / 0.5) * (1 - go((t - 3.0) / 0.5)), caught = go((t - 2.6) / 0.3);
      return P({ spin: 0.95 * turn, aRx: 0.55 * reach, aRz: -0.3 * reach, aRy: 2.9 * reach, eR: -1.25 * reach, wRx: 0.4 * reach, gR: 0.5 + 0.35 * sn(t * 14) * reach,
        roll: 0.02 * sn(t * 14) * reach, hx: -0.18 * (1 - caught), hy: -0.45 * (1 - caught) + 0.35 * caught, aLz: 0.15, gL: 0.35, uR: 0.08 * reach }); } },
    stretch: { idle: true, len: 4.2, faces: [[0, "sleepy", 1.4], [1.4, "surprised", 0.8], [2.2, "happy", 2.0]], pose: (t) => {
      const arms = go(t / 0.7) * (1 - go((t - 2.0) / 0.6)), leg = go((t - 2.1) / 0.5) * (1 - go((t - 3.6) / 0.5));
      return P({ aLz: 2.7 * arms, aRz: -2.7 * arms, eL: -0.3 * arms, eR: -0.3 * arms, gL: 0.05, gR: 0.05, sL: 0.8 * arms, sR: 0.8 * arms,
        cZ: 0.22 * sn(t * 1.9) * arms, cX: -0.08 * arms, uL: 0.14 * arms, uR: 0.14 * arms, hx: -0.25 * arms,
        lRx: -0.75 * leg, kR: 0.05 * leg, aLx: -1.1 * leg, aRx: -1.1 * leg, bounce: 0.01 * leg }); } },
    lookAround: { idle: true, len: 3.8, faces: [[0, "curious", 3.8]], pose: (t) => P({
      hy: 0.7 * sn(t * 1.7), hz: 0.18 * sn(t * 2.3 + 1), hx: -0.08 + 0.06 * sn(t * 3.1), cY: 0.2 * sn(t * 1.7),
      aLz: 0.12, aRz: -0.12, gL: 0.4, gR: 0.4 }) },
    shrug: { idle: true, len: 2.8, faces: [[0, "meh", 1.4], [1.4, "confused", 1.4]], pose: (t) => {
      const k = Math.pow(sn(Math.PI * clamp(t / 1.4, 0, 2)), 2);
      return P({ uL: 0.22 * k, uR: 0.22 * k, aLz: 0.1 + 0.4 * k, aRz: -0.1 - 0.4 * k, aLx: -0.45 * k, aRx: -0.45 * k, eL: -1.3 * k, eR: -1.3 * k,
        wLx: -0.7 * k, wRx: -0.7 * k, gL: 0.05, gR: 0.05, sL: 0.6 * k, sR: 0.6 * k, hz: 0.18 * k, hx: -0.05 * k }); } },
    restless: { idle: true, len: 4.4, faces: [[0, "meh", 4.4]], pose: (t) => {
      const watch = go(t / 0.5) * (1 - go((t - 2.0) / 0.5)), tap = up(sn(t * 9));
      return P({ kR: 0.32 * tap, lRx: -0.06 * tap, shift: 0.025 * sn(t * 1.5), roll: -0.015 * sn(t * 1.5),
        aLx: -1.15 * watch, aLz: 0.25 * watch, eL: -1.45 * watch, wLz: 0.3 * watch, gL: 0.5,
        hx: 0.3 * watch, hy: 0.28 * watch - 0.15 * (1 - watch), aRz: -0.15, gR: 0.3, wgR: 0.3 * (1 - watch) }); } },

    // --- punchline moves for jokes ---
    powerDown: { len: 3.0, pose: (t) => { const k = go(t / 0.8);
      return P({ cX: 0.28 * k, hx: 0.35 * k, uL: -0.06 * k, uR: -0.06 * k, aLx: -0.25 * k, aRx: -0.25 * k, gL: 0.5, gR: 0.5, dip: 0.12 * k }); } },
    calm: { len: 2.8, pose: (t) => P({ aLx: -0.75, aRx: -0.75, aLz: 0.25, aRz: -0.25, eL: -0.8, eR: -0.8, gL: 0.05, gR: 0.05, sL: 0.4, sR: 0.4,
      wLx: -0.5 + 0.3 * sn(t * 7), wRx: -0.5 + 0.3 * sn(t * 7), cX: 0.03, hz: 0.08 * sn(t * 2) }) },
    tummy: { len: 2.8, pose: (t) => P({ aRx: -0.35, aRz: -0.05, aRy: 0.75, eR: -1.85, gR: 0.15, wRx: 0.3 * sn(t * 8), aLz: 0.2, gL: 0.4, cX: -0.05, roll: 0.015 * sn(t * 8), hx: 0.12 }) },
    headScratch: { len: 3.0, pose: (t) => P({ aRz: -1.75, aRy: -1.45, aRx: -0.35, eR: -2.05, gR: 0.55, wRz: 0.35 * sn(t * 14), wgR: 0.3, hz: 0.2, hy: 0.15, aLz: 0.15, gL: 0.4 }) },
    shiver: { len: 2.8, pose: (t) => P({ aLx: -0.7, aRx: -0.7, aLz: 0.05, aRz: -0.05, aLy: -0.8, aRy: 0.8, eL: -2.0, eR: -2.0, gL: 0.7, gR: 0.7, uL: 0.14, uR: 0.14,
      roll: 0.025 * sn(t * 45), hz: 0.04 * sn(t * 38), dip: 0.05 }) },
    point: { len: 2.6, pose: (t) => P({ aRx: -1.45 - 0.08 * up(sn(t * 6)), aRz: -0.12, eR: -0.05, gR: 1, pR: 1, wRx: -0.1, uR: 0.05, cY: -0.15, aLz: 0.2, gL: 0.4, hz: 0.1 }) },
    airGuitar: { len: 3.2, pose: (t) => P({ aLx: -1.05, aLz: 0.55, eL: -0.55, gL: 0.75, wLz: 0.3, aRx: -0.55, aRz: -0.3, eR: -1.35 + 0.3 * sn(t * 14), gR: 0.8,
      hx: 0.28 * up(sn(t * 8)), dip: 0.15 * pulse(t * 2), kL: 0.1 }) },
    reach: { len: 2.8, pose: (t) => P({ aRz: -2.65, aRx: -0.2, eR: -0.1, gR: 0.1, sR: 0.8, wRz: 0.35 * sn(t * 5), cZ: -0.12, uR: 0.15, hx: -0.3, lLz: 0.1, aLz: 0.2, gL: 0.4 }) },
    laughShake: { len: 2.0, pose: (t) => P({ aLx: -0.45, aRx: -0.45, eL: -1.6, eR: -1.6, gL: 0.45, gR: 0.45, cX: -0.1 + 0.07 * sn(t * 14),
      bounce: 0.015 * Math.abs(sn(t * 14)), hx: -0.18, hz: 0.08 * sn(t * 7), uL: 0.05 * Math.abs(sn(t * 14)), uR: 0.05 * Math.abs(sn(t * 14)) }) },
  };
  const IDLES = Object.keys(GESTURES).filter((k) => GESTURES[k].idle);
  function startGesture(name, kind) {
    const G = GESTURES[name];
    if (!G || dance) return;
    gesture = { name, kind, t0: now(), len: G.len, fi: 0 };
  }
  function endGesture() { if (gesture) gesture.ending = true; }

  const DANCE_BEATS = 24;
  let lastDance = "";
  function startDance() {
    const names = Object.keys(DANCES).filter((n) => n !== lastDance);
    lastDance = names[(Math.random() * names.length) | 0];
    gesture = null; gestureW = 0;
    const m = window.RASMusic && window.RASMusic.start(DANCE_BEATS);
    dance = { name: lastDance, t0: now() + (m ? m.delay : 0), bpm: m ? m.bpm : 112, music: !!m };
    dance.len = DANCE_BEATS * 60 / dance.bpm;
    notesEl.hidden = false;
  }
  // "Make Me Dance!": a new random dance every press (a different one if it's already dancing)
  const danceButton = document.querySelector(".ab-dance");
  const danceBtn = (on) => { if (danceButton) { danceButton.classList.toggle("is-on", on); danceButton.querySelector("span").textContent = on ? "Another dance!" : "Make Me Dance!"; } };
  if (danceButton) {
    danceButton.hidden = false;
    danceButton.addEventListener("click", () => {
      cancelJoke(); touch(false);
      if (dance) { dance = null; danceW = 0.6; }
      startDance(); danceBtn(true);
    });
  }
  function stopDance() {
    if (!dance) return;
    dance.stopping = true; danceBtn(false);
    if (window.RASMusic) window.RASMusic.stop(0.25);
  }
  // the pose of the current dance at time t (seconds), easing into the ta-da pose on the last two beats
  function dancePose(d, T) {
    const b = Math.max(0, (T - d.t0) * d.bpm / 60);
    const p = DANCES[d.name](b);
    return b > DANCE_BEATS - 2 ? mix(p, TA_DA, go((b - (DANCE_BEATS - 2)) * 1.4)) : p;
  }
  const smooth = { ...POSE0 };   // follows the dance pose with a little lag, so moves flow instead of snapping

  /* ---------- pointer: poke, drag limbs, spin, look ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let lastHitSub = "", hoverSub = "";
  const partOf = (obj) => {
    lastHitSub = "";
    for (let o = obj; o; o = o.parent) {
      if (/^(Hand_|Finger_|Wrist_|Ankle_)/.test(o.name || "")) lastHitSub = "end";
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

  /* ---------- grabbing limbs: physics + inverse kinematics + collisions ----------
     The grabbed hand (or foot) is a small mass on a spring that chases the pointer, so it has weight,
     lag and momentum instead of sticking to the cursor. Two-bone IK (shoulder + elbow, hip + knee)
     places the limb, inside joint limits, and simple collision volumes (torso, head, the other arm,
     both legs, the floor) push it back out so nothing passes through the body. Let go and the limb
     falls back to where the current animation wants it, swinging and settling with gravity. */
  const newIK = () => ({ w: 0, on: false, active: false, target: new THREE.Vector3(), off: new THREE.Vector3(),
    eff: new THREE.Vector3(), vel: new THREE.Vector3(), plane: new THREE.Vector3(), over: 0, overDir: new THREE.Vector3() });
  const IK = { armL: newIK(), armR: newIK(), legL: newIK(), legR: newIK() };
  const endOf = (kind) => kind === "armL" ? RIG.hands.L && RIG.hands.L.hand : kind === "armR" ? RIG.hands.R && RIG.hands.R.hand
    : kind === "legL" ? RIG.legs.L && RIG.legs.L.ankle : RIG.legs.R && RIG.legs.R.ankle;
  const PALM = new THREE.Vector3(0, -0.1, 0);
  // the point you hold: the middle of the palm, or the ankle
  const endPoint = (kind, out) => { const e = endOf(kind); e.updateWorldMatrix(true, false); return kind.startsWith("arm") ? e.localToWorld(out.copy(PALM)) : e.getWorldPosition(out); };
  const camDir = new THREE.Vector3(), plane = new THREE.Plane(), tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();
  function pointerOnPlane(cx, cy, through, out) {           // where the pointer meets the plane facing the camera through a point
    const r = cv.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    camera.getWorldDirection(camDir);
    plane.setFromNormalAndCoplanarPoint(camDir, through);
    return ray.ray.intersectPlane(plane, out) || out.copy(through);
  }
  // spring physics for the held point: stiff and a little springy while held; looser, with gravity, after release
  const gravity = new THREE.Vector3(), restV = new THREE.Vector3(), goalV = new THREE.Vector3(), accV = new THREE.Vector3();
  function stepIK(st, rest, dt) {
    if (!st.active) { st.active = true; st.eff.copy(rest); st.vel.set(0, 0, 0); }
    const held = st.on;
    goalV.copy(held ? st.target : rest);
    if (held) goalV.add(st.off);
    const k = held ? 190 : 62, c = held ? 21 : 6.5;
    const dist = goalV.distanceTo(st.eff);
    gravity.set(0, held ? 0 : -2.4 * Math.min(1, dist / 0.15), 0);
    const n = 3, h = dt / n;
    for (let i = 0; i < n; i++) {                                         // a few small steps keep the spring stable
      accV.copy(goalV).sub(st.eff).multiplyScalar(k).addScaledVector(st.vel, -c).add(gravity);
      st.vel.addScaledVector(accV, h); st.eff.addScaledVector(st.vel, h);
    }
    if (held) st.w += (1 - st.w) * Math.min(1, dt * 14);
    else if (dist < 0.015 && st.vel.length() < 0.1) { st.w = Math.max(0, st.w - dt * 3); if (st.w === 0) st.active = false; }
  }

  // collision volumes, measured from the model at rest, in the robot's own space
  const bodyBox = (names) => { const b = new THREE.Box3(); robot.updateWorldMatrix(true, true);
    names.forEach((n) => { const o = N(n); if (o) o.children.forEach((c) => { if (c.isMesh) b.expandByObject(c); }); });
    return b.applyMatrix4(robot.matrixWorld.clone().invert()); };
  const torsoB = bodyBox(["Chest", "Abdomen", "Pelvis"]);
  const TORSO = { cz: (torsoB.min.z + torsoB.max.z) / 2, rx: (torsoB.max.x - torsoB.min.x) / 2, rz: (torsoB.max.z - torsoB.min.z) / 2,
    y0: torsoB.min.y + 0.04, y1: torsoB.max.y };
  const headB = new THREE.Box3().setFromObject(head).applyMatrix4(robot.matrixWorld.clone().invert());
  const HEAD_R = Math.max(headB.max.x - headB.min.x, headB.max.y - headB.min.y) * 0.5 * 0.92;
  const toBody = (p, parent) => robot.worldToLocal(parent.localToWorld(p.clone()));
  const fromBody = (p, parent) => parent.worldToLocal(robot.localToWorld(p.clone()));
  const segPush = (P, A, B, r, out) => {                                  // push P out of a capsule A–B of radius r
    const ab = tmpV2.copy(B).sub(A), t = clamp(P.clone().sub(A).dot(ab) / Math.max(ab.lengthSq(), 1e-6), 0, 1);
    const Q = A.clone().addScaledVector(ab, t), d = P.clone().sub(Q), len = d.length();
    if (len >= r) return false;
    out.add(len > 1e-5 ? d.multiplyScalar((r - len) / len) : new THREE.Vector3(0, 0, r)); return true;
  };
  function bodyPush(P, r, skip, out) {                                     // total push needed to get point P (body space) out of everything
    let hitAny = false;
    // torso: an elliptic cylinder with rounded ends
    if (P.y > TORSO.y0 - r && P.y < TORSO.y1 + r) {
      const nx = P.x / (TORSO.rx + r), nz = (P.z - TORSO.cz) / (TORSO.rz + r), d = Math.hypot(nx, nz);
      if (d < 1) {
        hitAny = true;
        if (d < 1e-4) out.z += TORSO.rz + r;
        else { out.x += (nx / d - nx) * (TORSO.rx + r); out.z += (nz / d - nz) * (TORSO.rz + r); }
      }
    }
    // head: a sphere
    const hc = toBody(new THREE.Vector3(), headP), hd = P.clone().sub(hc), hl = hd.length();
    if (hl < HEAD_R + r) { hitAny = true; out.add(hl > 1e-5 ? hd.multiplyScalar((HEAD_R + r - hl) / hl) : new THREE.Vector3(0, 0, HEAD_R + r)); }
    // legs (thigh + shin) and the other arm (upper arm + forearm)
    for (const side of ["L", "R"]) {
      const L = RIG.legs[side];
      if (L && skip !== "leg" + side) {
        const H = toBody(new THREE.Vector3(), L.hip), K = toBody(new THREE.Vector3(), L.knee), A = toBody(new THREE.Vector3(), L.ankle);
        if (segPush(P, H, K, 0.085 + r, out)) hitAny = true;
        if (segPush(P, K, A, 0.075 + r, out)) hitAny = true;
      }
      const armP = side === "L" ? armLP : armRP, el = side === "L" ? elbowLP : elbowRP;
      if (armP && skip !== "arm" + side && skip && skip.startsWith("arm")) {
        const Sh = toBody(new THREE.Vector3(), armP), E = toBody(new THREE.Vector3(), el), Hn = robot.worldToLocal(endPoint("arm" + side, new THREE.Vector3()));
        if (segPush(P, Sh, E, 0.075 + r, out)) hitAny = true;
        if (segPush(P, E, Hn, 0.07 + r, out)) hitAny = true;
      }
    }
    return hitAny;
  }

  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), mB = new THREE.Matrix4();
  const X = new THREE.Vector3(1, 0, 0);
  // solve in the limb's parent space: S = shoulder/hip, T = target; returns the bend angle, the root rotation (outQ),
  // and where the elbow/knee (outE) and the end (outH) land
  function twoBone(S, T, L1, L2, pole, bendSign, outQ, outE, outH, maxBend) {
    const v = tmpV.copy(T).sub(S);
    const minD = Math.sqrt(L1 * L1 + L2 * L2 + 2 * L1 * L2 * Math.cos(maxBend));   // bending past the limit isn't allowed
    const d = clamp(v.length(), Math.max(minD, Math.abs(L1 - L2) + 0.02), L1 + L2 - 0.002);
    const dir = v.normalize();
    const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const m = new THREE.Vector3().crossVectors(dir, pole);
    if (m.lengthSq() < 1e-6) m.set(1, 0, 0); m.normalize();
    const q = new THREE.Vector3().crossVectors(m, dir).normalize();          // in the bend plane, toward the pole
    const u = dir.clone().multiplyScalar(Math.cos(a)).addScaledVector(q, Math.sin(a)).normalize();   // upper bone direction
    const E = S.clone().addScaledVector(u, L1);
    const Hp = S.clone().addScaledVector(dir, d);
    const f = Hp.clone().sub(E).normalize();                                  // lower bone direction
    const y = u.clone().negate();                                             // bones hang along their local -y
    let z = f.clone().addScaledVector(u, -u.dot(f));
    if (z.lengthSq() < 1e-6) z = q.clone().multiplyScalar(-1);
    z.normalize().multiplyScalar(bendSign);                                   // arms bend toward +z, legs toward -z
    const x = new THREE.Vector3().crossVectors(y, z).normalize();
    z.crossVectors(x, y);
    mB.makeBasis(x, y, z); outQ.setFromRotationMatrix(mB);
    if (outE) outE.copy(E); if (outH) outH.copy(Hp);
    return Math.acos(clamp(u.dot(f), -1, 1));
  }
  const ARM_POLE = new THREE.Vector3(0.2, -0.3, -1).normalize(), LEG_POLE = new THREE.Vector3(0, -0.15, 1).normalize();
  const vE = new THREE.Vector3(), vH = new THREE.Vector3(), push = new THREE.Vector3();
  // solve, look for anything passing through the body, nudge the target out, solve again (a few rounds)
  function solveWithCollisions(T, S, L1, L2, pole, bendSign, maxBend, parent, skip, rEnd, outQ) {
    let e = 0;
    for (let it = 0; it < 4; it++) {
      e = twoBone(S, T, L1, L2, pole, bendSign, outQ, vE, vH, maxBend);
      push.set(0, 0, 0);
      let hitAny = false;
      const pts = [[vH, rEnd, 1], [vE.clone().lerp(vH, 0.5), rEnd * 0.9, 0.8], [vE, 0.07, 0.6]];
      for (const [pt, r, wt] of pts) {
        const pb = toBody(pt, parent), o = new THREE.Vector3();
        if (bodyPush(pb, r, skip, o)) { hitAny = true; push.addScaledVector(o, wt); }
      }
      if (!hitAny) break;
      const Tb = toBody(T, parent).add(push.multiplyScalar(1.1));
      T.copy(fromBody(Tb, parent));
    }
    return e;
  }
  function solveArm(kind, piv, elbowP, upper, fore, outUpper, outElbow) {
    const st = IK[kind], parent = piv.parent;
    parent.updateWorldMatrix(true, false);
    const T = parent.worldToLocal(st.eff.clone());
    const S = piv.position, side = kind === "armL" ? 1 : -1;
    T.z = Math.max(T.z, S.z - 0.28);                                          // the shoulder only reaches so far behind the back
    const L1 = elbowP.position.length(), L2 = 0.42;
    const want = T.clone();
    const e = solveWithCollisions(T, S, L1, L2, ARM_POLE.clone().setX(ARM_POLE.x * side), 1, 2.5, parent, kind, 0.075, qa);
    // pulled beyond its reach: the body leans toward the pull a little
    st.over = Math.max(0, want.distanceTo(S) - (L1 + L2));
    st.overDir.copy(robot.worldToLocal(parent.localToWorld(want.clone()))).sub(robot.worldToLocal(parent.localToWorld(S.clone()))).normalize();
    outUpper.copy(qa).multiply(qb.copy(upper.quaternion).invert());          // on top of whatever the clip does
    outElbow.setFromAxisAngle(X, -clamp(e, 0, 2.5)).multiply(qb.copy(fore.quaternion).invert());
  }
  const restAnkle = { L: null, R: null };
  function solveLeg(kind, outHip) {
    const st = IK[kind], side = kind === "legL" ? "L" : "R", L = RIG.legs[side], hip = L.hip, parent = hip.parent;
    parent.updateWorldMatrix(true, false);
    const T = parent.worldToLocal(st.eff.clone()), H = hip.position, sg = side === "L" ? 1 : -1;
    // hip limits: kick forward up to ~95°, back ~30°, out ~60°, in ~15°
    const v = T.clone().sub(H), len = Math.max(v.length(), 0.05);
    let flex = Math.atan2(v.z, -v.y), abd = Math.atan2(sg * v.x, Math.hypot(v.y, v.z));
    flex = clamp(flex, -0.5, 1.65); abd = clamp(abd, -0.25, 1.05);
    const h = Math.cos(abd);
    v.set(sg * Math.sin(abd), -h * Math.cos(flex), h * Math.sin(flex)).multiplyScalar(len);
    T.copy(H).add(v);
    T.y = Math.min(T.y, H.y - 0.12);                                          // feet stay below the hips
    if (restAnkle[side] !== null) T.y = Math.max(T.y, restAnkle[side]);      // and never go through the floor
    const want = T.clone();
    const e = solveWithCollisions(T, H, L.L1, L.L2, LEG_POLE, -1, 2.3, parent, kind, 0.08, outHip);
    st.over = Math.max(0, want.distanceTo(H) - (L.L1 + L.L2));
    st.overDir.copy(robot.worldToLocal(parent.localToWorld(want.clone()))).sub(robot.worldToLocal(parent.localToWorld(H.clone()))).normalize();
    return clamp(e, 0, 2.3);
  }

  let drag = null;           // { kind: "armL"|"armR"|"legL"|"legR"|"spin"|"head"|"body", id, x0, y0 }
  about.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest("button, a")) return;
    const part = hit(e.clientX, e.clientY);
    if (!part && !inStage(e.clientX, e.clientY)) return;
    e.preventDefault();
    touch();
    const kind = !part ? "spin" : part;
    drag = { kind, id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, yaw0: yaw, part };
    if (IK[kind]) {
      // grab: the hand/foot keeps its distance from the pointer, so nothing jumps
      const end = endOf(kind);
      const endW = end.getWorldPosition(new THREE.Vector3());
      if (kind.startsWith("arm")) endW.add(new THREE.Vector3(0, -0.1, 0).applyQuaternion(end.getWorldQuaternion(new THREE.Quaternion())));
      const p = pointerOnPlane(e.clientX, e.clientY, endW, new THREE.Vector3());
      const st = IK[kind];
      st.off.copy(endW).sub(p).multiplyScalar(lastHitSub === "end" ? 1 : 0.4);
      st.target.copy(p); st.plane.copy(endW);
    }
    try { about.setPointerCapture(e.pointerId); } catch (_) {}
  });
  about.addEventListener("pointermove", (e) => {
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = now();
    if (!drag || e.pointerId !== drag.id) {
      // hovering the robot counts as interacting, and shows what can be grabbed
      const part = e.pointerType === "mouse" && !e.target.closest("button") ? hit(e.clientX, e.clientY) : null;
      if (part && part !== stage.dataset.hover && expr === "neutral") feel("curious", 1.6);
      stage.dataset.hover = part || "";
      hoverSub = part ? lastHitSub : "";
      if (part) touch(false);
      return;
    }
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      if (IK[drag.kind]) { surprised(); IK[drag.kind].on = true; }
      if (drag.kind === "body" || drag.kind === "head") drag.kind = "spin";    // dragging the body or head turns the robot
    }
    if (!drag.moved) return;
    touch();
    if (drag.kind === "spin") {
      const ny = drag.yaw0 + dx * 0.012;
      yawV = (ny - yaw) * 60; yaw = ny;
    } else if (IK[drag.kind]) {
      const st = IK[drag.kind];
      pointerOnPlane(e.clientX, e.clientY, st.plane, st.target);
    }
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) {                       // a tap
      if (drag.part === "head") poke();
      else if (drag.part === "body") joke();
      else if (drag.part) { surprised(); if (lastHitSub === "end" && drag.part.startsWith("arm")) handShock(drag.part); }
    }
    if (IK[drag.kind] && IK[drag.kind].on) {
      IK[drag.kind].on = false;                                                // let go: the limb swings home with a wobble
      const sp = { armL: S.armLz, armR: S.armRz, legL: S.legLz, legR: S.legRz }[drag.kind];
      sp.v += (drag.kind.endsWith("L") ? 1 : -1) * (drag.kind.startsWith("arm") ? 5 : 3);
      if (drag.kind === "armL") S.shL.v += 1.2; if (drag.kind === "armR") S.shR.v += 1.2;
    }
    Object.values(S).forEach((s) => { s.t = 0; s.k = 70; s.c = 5; });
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
  const eu = new THREE.Euler(), qU = new THREE.Quaternion(), qE = new THREE.Quaternion();
  const lean = { x: 0, z: 0 };
  const handState = { L: { g: 0.3, p: 0, s: 0.1 }, R: { g: 0.3, p: 0, s: 0.1 } };
  const tick = () => {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05), T = now();
    mixer.update(dt);

    // idle: after 5 s with nobody interacting, a random funny move (never the same twice in a row);
    // after 6 in a row it dozes off. Never while it talks, tells a joke, dances, is dragged or the chat is open.
    const chatOpen = !!document.querySelector(".rb-panel:not([hidden])");
    if (!dance && !gesture && !jk && !sleepy && !drag && !talking && !chatOpen && T - lastTouch > 5 && T > nextIdleAt) {
      if (idleCount >= 6) sleepy = true;
      else { idleCount++; startGesture(pick(IDLES, "idle"), "idle"); }
    }
    if (gesture) {
      const G = GESTURES[gesture.name], gt = T - gesture.t0;
      if (G.faces && gesture.fi < G.faces.length && gt >= G.faces[gesture.fi][0] && !jk) { const [, e, d] = G.faces[gesture.fi]; feel(e, d); gesture.fi++; }
      if (gesture.ending || gt > gesture.len) {
        gestureW = Math.max(0, gestureW - dt * 3.5);
        if (gestureW === 0) { if (gesture.kind === "idle") nextIdleAt = T + 3 + Math.random() * 4; gesture = null; }
      } else gestureW = Math.min(1, gestureW + dt * 4);
    }
    // dancing: only when someone presses "Make Me Dance!"
    if (dance && chatOpen && !dance.stopping) stopDance();
    if (dance) {
      const dt0 = T - dance.t0;
      if (dance.stopping || dt0 > dance.len) {
        danceW = Math.max(0, danceW - dt * 3);
        if (danceW === 0) { dance = null; notesEl.hidden = true; nextIdleAt = T + 5; lastTouch = T; danceBtn(false); }
      } else danceW = Math.min(1, danceW + dt * 2.5);
    }
    if (jk && jk.until && T > jk.until) jokeNext();
    const target = dance ? dancePose(dance, T) : gesture ? GESTURES[gesture.name].pose(T - gesture.t0) : POSE0;
    const kk = Math.min(1, dt * 16);
    for (const key in smooth) smooth[key] += (target[key] - smooth[key]) * kk;
    const D = smooth;
    const w = dance ? danceW : gestureW;
    const breathe = Math.sin(T * 1.6) * 0.012 * (1 - w);

    // springs (limbs) on top of the dance, then grabbed limbs follow the pointer (IK)
    Object.values(S).forEach((s) => stepSpring(s, dt));
    // the body leans a little toward a limb that's pulled past its reach
    let leanX = 0, leanZ = 0;
    for (const k in IK) { const st = IK[k]; if (st.on && st.over > 0) { const f = Math.min(0.25, st.over * 0.7); leanZ += -st.overDir.x * f; leanX += st.overDir.z * f; } }
    lean.x += (leanX - lean.x) * Math.min(1, dt * 6); lean.z += (leanZ - lean.z) * Math.min(1, dt * 6);
    if (chestP) chestP.rotation.set(D.cX * w + breathe + lean.x, D.cY * w, D.cZ * w + lean.z, "YXZ");
    // arms: shoulder + elbow
    // shoulders first (the arm hangs from them): dance shrugs and rolls, a hunch when poked, a little shrug when talking
    const hunch = T < hunchUntil ? Math.sin(clamp((hunchUntil - T) / 1.1, 0, 1) * Math.PI) * 0.16 : 0;
    const talkShrug = talking && !dance ? Math.max(0, Math.sin(T * 1.7)) * 0.04 : 0;
    const clavSet = (c, side, up, fwd) => { if (c) c.rotation.set(0, -side * fwd, side * (up + hunch + talkShrug), "YXZ"); };
    clavSet(clavL, 1, D.uL * w + S.shL.a, D.fL * w);
    clavSet(clavR, -1, D.uR * w + S.shR.a, D.fR * w);
    const down = new THREE.Vector3();
    const armSet = (piv, elbowP, upper, fore, kind, ax, az, sp, sx, eAng, cap, clav, side, ay) => {
      if (!piv) return;
      piv.quaternion.setFromEuler(eu.set(ax + sx.a, ay, az + sp.a, "XZY"));        // twist first, then raise, then swing
      elbowP.rotation.set(clamp(eAng, -2.5, 0.05), 0, 0);
      const st = IK[kind];
      if (st.on || st.active) {                       // held (or swinging back after being let go): physics + IK
        stepIK(st, endPoint(kind, restV), dt);
        if (st.active) { solveArm(kind, piv, elbowP, upper, fore, qU, qE); piv.quaternion.slerp(qU, st.w); elbowP.quaternion.slerp(qE, st.w); }
      }
      // the arm's actual direction (pivot + clip): raised high, the shoulder lifts with it like a real one
      down.set(0, -1, 0).applyQuaternion(qa.copy(piv.quaternion).multiply(upper.quaternion));
      const raise = Math.acos(clamp(-down.y, -1, 1));
      if (clav) clav.rotation.z += side * clamp((raise - 1.3) * 0.16, 0, 0.2);
      // the shoulder cap rides part-way with the arm, so it stays seated on it
      if (cap) {                                       // (only the swing, not the twist around the arm, so the cap never spins)
        const q = piv.quaternion, tw = qb.set(0, q.y, 0, q.w).normalize();
        cap.quaternion.identity().slerp(qa.copy(q).multiply(tw.invert()), 0.42);
      }
    };
    const talkArm = talking && !dance ? Math.sin(T * 2.3) * 0.12 : 0;
    armSet(armLP, elbowLP, upperL, foreL, "armL", D.aLx * w, D.aLz * w, S.armLz, S.armLx, D.eL * w - talkArm, capLP, clavL, 1, D.aLy * w);
    armSet(armRP, elbowRP, upperR, foreR, "armR", D.aRx * w, D.aRz * w, S.armRz, S.armRx, D.eR * w - talkArm * 0.6, capRP, clavR, -1, D.aRy * w);
    // legs: hip, knee, and the ankle keeps the foot flat on the floor
    const dip = D.dip * w;
    const legSet = (L, kind, hx, hz, sp, kAng) => {
      if (!L) return;
      L.hip.quaternion.setFromEuler(eu.set(hx - dip, 0, hz + sp.a));
      let knee = clamp(kAng + 2 * dip, 0, 2.3);
      const st = IK[kind];
      L.knee.rotation.set(knee, 0, 0);
      L.ankle.quaternion.copy(L.hip.quaternion).multiply(L.knee.quaternion).invert();
      if (!st.on && !st.active) restAnkle[kind === "legL" ? "L" : "R"] = L.ankle.getWorldPosition(restV) && L.hip.parent.worldToLocal(restV.clone()).y;
      if (st.on || st.active) {
        stepIK(st, endPoint(kind, restV), dt);
        if (st.active) { const e = solveLeg(kind, qU); L.hip.quaternion.slerp(qU, st.w); knee += (e - knee) * st.w; }
      }
      L.knee.rotation.set(knee, 0, 0);
      L.ankle.quaternion.copy(L.hip.quaternion).multiply(L.knee.quaternion).invert();
      L.ankle.rotateX(Math.max(0, -hx) * 0.35 * (1 - st.w));                // toes point a little when the knee comes up
    };
    legSet(RIG.legs.L, "legL", D.lLx * w, D.lLz * w, S.legLz, D.kL * w);
    legSet(RIG.legs.R, "legR", D.lRx * w, D.lRz * w, S.legRz, D.kR * w);
    const legLen = RIG.legs.L ? RIG.legs.L.L1 + RIG.legs.L.L2 : 0.6;
    const sink = legLen * (1 - Math.cos(dip));                              // bending both knees lowers the body
    // wrists and fingers
    const handSet = (h, kind, gD, pD, sD, wx, wz, Hs, wg) => {
      if (!h) return;
      // wrist: its pose, a little talking motion, and it trails behind when the hand is swung around (limits: ~60° each way)
      const ik = IK[kind], lagX = ik.active ? clamp(ik.vel.y * 0.35, -0.7, 0.7) * ik.w : 0, lagZ = ik.active ? clamp(-ik.vel.x * 0.3, -0.5, 0.5) * ik.w : 0;
      h.wrist.rotation.set(clamp(wx * w + (talking && !dance ? Math.sin(T * 3.1 + (kind === "armL" ? 0 : 2)) * 0.1 : 0) + lagX, -1.1, 1.1), 0, clamp(wz * w + lagZ, -0.6, 0.6));
      // relaxed when idle, and they react: open toward a nearby pointer, wiggle on hover, grip while dragged, splay when startled
      let g = 0.3 + Math.sin(T * 0.9 + (kind === "armL" ? 0 : 1.7)) * 0.05, p = 0, sp = 0.1;
      if (talking && !dance) g = 0.22 + Math.sin(T * 2.7 + (kind === "armL" ? 0 : 1)) * 0.14;
      if (waving && kind === "armL") { g = 0.02; sp = 0.6; }
      g += (gD - g) * w; p += (pD - p) * w; sp += (sD - sp) * w;
      const hs = screenOf(h.hand), dist = Math.hypot(pointer.x - hs.x, pointer.y - hs.y);
      const near = T - pointer.t < 2.5 && !dance ? clamp(1 - dist / 170, 0, 1) : 0;
      g += (0.04 - g) * near; sp += (0.75 - sp) * near;
      let wig = null;
      if (stage.dataset.hover === kind && hoverSub === "end" && !drag) wig = [0, 1, 2, 3, 4].map((i) => Math.sin(T * 13 - i * 0.9) * 0.28);
      if (!wig && wg * w > 0.02) wig = [0, 1, 2, 3, 4].map((i) => Math.sin(T * 11 - i * 1.1) * wg * w);   // drumming fingers
      if (IK[kind].on) { g = 0.9; sp = 0; }
      if (T < shockUntil[kind]) { const k = (shockUntil[kind] - T) / 0.8; g += (-0.12 - g) * k; sp += (1 - sp) * k; }
      Hs.g += (g - Hs.g) * Math.min(1, dt * 12); Hs.p += (p - Hs.p) * Math.min(1, dt * 12); Hs.s += (sp - Hs.s) * Math.min(1, dt * 12);
      shapeHand(THREE, h, Hs.g, Hs.p, Hs.s, wig);
    };
    handSet(RIG.hands.L, "armL", D.gL, D.pL, D.sL, D.wLx, D.wLz, handState.L, D.wgL);
    handSet(RIG.hands.R, "armR", D.gR, D.pR, D.sR, D.wRx, D.wRz, handState.R, D.wgR);

    // turning the robot: free 360°, with a little momentum; drifts back to the front when left alone
    if (!drag || drag.kind !== "spin") {
      yaw += yawV * dt; yawV *= Math.pow(0.02, dt);
      if (T - lastTouch > 4 && Math.abs(yawV) < 0.2) { const front = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2; yaw += (front - yaw) * Math.min(1, dt * 1.5); }
    }
    rig.rotation.y = yaw + D.spin * w;
    rig.rotation.z = D.roll * w;
    rig.position.y = D.bounce * w - sink;
    rig.position.x = D.shift * w;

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
    const wt = T - wobbleAt, wob = wt < 0.9 ? Math.exp(-wt * 6) * Math.sin(wt * 14) * 0.16 : 0;   // a quick recoil from the poke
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
    const laughing = expr === "laughing", dizzy = expr === "dizzy";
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
    if (!jk && !gesture && !dance && !talking && !chatOpen && !sleepy && autoJokes < 3 && T - lastTouch > 40 && Math.random() < dt / 25) { autoJokes++; joke(); }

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
    else if (!on) { running = false; stopDance(); }
  };
  new IntersectionObserver(([en]) => {
    onScreen = en.isIntersecting; setRun();
    if (onScreen && !greeted) { greeted = true; setTimeout(doWave, 400); lastTouch = now(); }
  }, { rootMargin: "120px" }).observe(stage);
  document.addEventListener("visibilitychange", setRun);
  renderer.render(scene, camera);
}

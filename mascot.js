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
     shrug, foot tapping); the toolbar beside it plays Dance (with music), Twerk, Flex and Levitate
   - its head follows the mouse, and it talks along with the chat's voice
   Loads after the page, only where WebGL works and motion isn't reduced;
   otherwise a picture of its face stays and opens the chat.
   ===================================================================== */
import { rigRobot, shapeHand } from "./robot-rig.js";
import { TAU, clamp, ease, go, pulse, accent, mix, POSE0, P, clampPose, poseDelta } from "./robot-pose.js";
import { ACTION_SPECS, twerkPose, flexPose, levitatePose } from "./robot-actions.js";
import { ROUTINES, TA_DA, Choreographer } from "./robot-dance.js";
import { SONGS, TWERK_SONG, beatFromTime, isPlayable } from "./songs.js";
import { SongDance } from "./robot-songs.js";
import { createSongPlayer } from "./song-player.js";
import { createGears } from "./robot-gears.js";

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
  const camBase = { py: 0, ly: 0, x: 0, z: 0 };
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
    camBase.py = camera.position.y; camBase.ly = mid.y + shift; camBase.x = mid.x; camBase.z = mid.z;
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
  let wobbleAt = -9, bonk = 0, gearT = 0;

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
    // bonked on the head: shocked, then seeing stars, both red-faced
    bonked:      { eLx: 1.3, eLy: 1.35, eRx: 1.3, eRy: 1.35, tilt: 0, mx: 0.45, my: 2.2, mr: 0, tint: "red", tAmt: 1, hz: 0, hp: -0.1, lookX: 0, lookY: 0 },
    bonkedDizzy: { eLx: 1.1, eLy: 1.1, eRx: 1.1, eRy: 1.1, tilt: 0, mx: 0.9, my: 0.7, mr: 0, tint: "red", tAmt: 0.85, hz: 0, hp: 0, lookX: 0, lookY: 0 },
    sleepy:      { eLx: 1.05, eLy: 0.18, eRx: 1.05, eRy: 0.18, tilt: -0.15, mx: 0.55, my: 0.5, mr: 0, tAmt: 0, hz: 0.12, hp: 0.22, lookX: 0, lookY: -0.01 },
    laughing:    { eLx: 1.1, eLy: 0.3, eRx: 1.1, eRy: 0.3, tilt: 0, mx: 1.25, my: 1.8, mr: 0, tAmt: 0, hz: 0, hp: -0.06, lookX: 0, lookY: 0 },
    curious:     { eLx: 1.2, eLy: 1.2, eRx: 1.05, eRy: 1.0, tilt: 0.08, mx: 0.6, my: 1.1, mr: 0.15, tAmt: 0, hz: 0.18, hp: -0.02, lookX: 0, lookY: 0 },
    smug:        { eLx: 1.05, eLy: 0.55, eRx: 1.05, eRy: 0.75, tilt: 0.12, mx: 1.05, my: 0.9, mr: 0.28, tAmt: 0, hz: 0.1, hp: -0.06, lookX: 0.008, lookY: 0 },
    wink:        { eLx: 1.1, eLy: 0.9, eRx: 1.1, eRy: 0.08, tilt: 0, mx: 1.2, my: 1.4, mr: 0.15, tAmt: 0, hz: 0.14, hp: -0.04, lookX: 0, lookY: 0 },
    meh:         { eLx: 1.05, eLy: 0.42, eRx: 1.05, eRy: 0.42, tilt: -0.05, mx: 0.85, my: 0.22, mr: 0.1, tAmt: 0, hz: -0.06, hp: 0.04, lookX: -0.01, lookY: 0.004 },
    // Flex: very pleased with itself — half-lidded eyes, one brow up, a crooked grin, chin up, the whole face glowing yellow
    smugYellow:  { eLx: 1.05, eLy: 0.5, eRx: 1.05, eRy: 0.72, tilt: 0.14, mx: 1.12, my: 0.95, mr: 0.32, tint: "yellow", tAmt: 1, hz: 0.12, hp: -0.08, lookX: 0.01, lookY: 0 },
    embarrassed: { eLx: 0.9, eLy: 0.7, eRx: 0.9, eRy: 0.7, tilt: -0.2, mx: 0.6, my: 0.7, mr: 0.2, tint: "pink", tAmt: 0.75, hz: -0.1, hp: 0.12, lookX: -0.015, lookY: -0.012 },
  };
  const TINTS = { red: new THREE.Color(1, 0.08, 0.08), blue: new THREE.Color(0.25, 0.4, 1), gold: new THREE.Color(1, 0.8, 0.2), yellow: new THREE.Color(1, 0.82, 0.1), pink: new THREE.Color(1, 0.35, 0.6) };
  const cur = { ...EX.neutral }, curTint = new THREE.Color(0, 0, 0);
  let expr = "neutral", exprUntil = 0, exprAfter = null;
  // show an expression for a while (then go back to the mood underneath, or to `after`)
  function feel(name, secs = 2.5, after = null) { expr = name; exprUntil = now() + secs; exprAfter = after; }
  // the face underneath short reactions: a running action's own face, else sleepy / dancing / neutral
  const mood = () => (action && action.endAt === null ? ACTIONS[action.name].face : sleepy ? "sleepy" : dance ? danceFace(dance.beat) : "neutral");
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
  // Twerk and Flex stop like Dance when the voice speaks, the chat opens or the tab is hidden (Levitate flies on)
  const stopLoud = () => { if (action && action.endAt === null && (action.name === "twerk" || action.name === "flex")) endAction(); };
  addEventListener("rasbot:speaking", (e) => {
    talking = !!e.detail.on;
    about.classList.toggle("is-talking", talking);
    if (talking) { stopDance(); stopLoud(); }   // never play a song over the voice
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
  // a poke on the head is a bonk: the head snaps back and wobbles, a few gears pop out, shocked then dizzy
  const gearsGroup = new THREE.Group(); scene.add(gearsGroup);
  /* ---------- the turntable: while it dances or twerks, the robot stands on a round platform that slowly turns ----------
     A dark metal disc with a glowing red rim and a few spokes (so you can see it turn), under the feet on the floor.
     It grows in when the move starts, turns one full circle every 12 s, then brings the robot back to face the front
     and shrinks away. The robot's own moves (and anyone dragging it round) turn it on top of the platform. */
  const platform = new THREE.Group(); platform.visible = false; scene.add(platform);
  {
    const R = 0.62, H = 0.05;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 1.03, H, 64), new THREE.MeshStandardMaterial({ color: 0x1b0d12, metalness: 0.7, roughness: 0.32 }));
    disc.position.y = -H / 2 - 0.003;
    const glow = new THREE.MeshStandardMaterial({ color: 0xd42a4a, emissive: 0xd42a4a, emissiveIntensity: 1.4, metalness: 0.2, roughness: 0.5 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R * 0.985, 0.012, 8, 96), glow);
    rim.rotation.x = Math.PI / 2; rim.position.y = -0.002;
    platform.add(disc, rim);
    for (let i = 0; i < 6; i++) {                       // spokes, so the turning reads
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.004, R * 0.34), glow);
      const a = (i / 6) * TAU; sp.position.set(Math.sin(a) * R * 0.76, -0.002, Math.cos(a) * R * 0.76); sp.rotation.y = a;
      platform.add(sp);
    }
  }
  let ttA = 0, ttV = 0, platW = 0, ttT = 0;                        // the platform's angle, speed, and how far it's grown in
  const TT_SPEED = TAU / 12;
  function turntable(dt) {
    const on = !!(dance && !dance.stopping) || !!(action && action.name === "twerk" && action.endAt === null);
    if (on) { ttV += (TT_SPEED - ttV) * Math.min(1, dt * 1.5); ttA += ttV * dt; }
    else {                                                // ease back to facing the front, the short way round
      ttV = 0;
      const goal = TAU * Math.round(ttA / TAU);
      ttA += (goal - ttA) * Math.min(1, dt * 2.2);
      if (Math.abs(goal - ttA) < 1e-3) ttA = 0;
    }
    platW += ((on ? 1 : 0) - platW) * Math.min(1, dt * (on ? 3 : 2.2));
    if (!on && platW < 0.01) platW = 0;
    platform.visible = platW > 0.005;
    platform.scale.setScalar(Math.max(0.001, platW));
    platform.rotation.y = yaw + ttA;
  }
  const gears = createGears(THREE, gearsGroup), gearTmp = new THREE.Vector3();
  function popGears() {
    const k = robot.getWorldScale(gearTmp).x || 1;
    gearsGroup.scale.setScalar(k);
    const top = headP.localToWorld(HEAD_C.clone());
    top.y += HEAD_R * 0.75 * k;                          // from the top of the head
    gears.burst(top.divideScalar(k));
  }
  function poke() {
    touch();
    wobbleAt = now();
    popGears();
    feel("bonked", 0.45, ["bonkedDizzy", 1.3]);         // shocked, then seeing stars (red-faced), then back to its usual face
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
  // (pose fields, POSE0 and P come from robot-pose.js)
  // (the dances themselves are in robot-dance.js)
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

  /* ---------- Dance: a random song from the playlist, danced from start to finish ----------
     The playlist is every song with its official video (songs.js), each with its own choreography (robot-songs.js),
     streamed by YouTube's own player (song-player.js) with the song's vocals and all. The dance follows the
     player's clock; if the song can't play, the card says so and the robot keeps dancing on the song's tempo.
     (Only if no song had a video at all would it dance its generic routines, silently.) */
  const songSlot = document.getElementById("songSlot");
  let songPlayer = null, lastTrack = null;
  const player = () => {
    if (!songPlayer && songSlot) {
      songPlayer = createSongPlayer(songSlot);
      songPlayer.onfail = () => {                       // the song couldn't play: keep dancing on its tempo, silently
        if (dance && dance.kind === "song" && !dance.stopping) songFailed(dance);
        if (twerkSongOn) twerkSongOn = false;
      };
    }
    return songPlayer;
  };
  const songList = () => SONGS.filter(isPlayable);
  function playlist() { return songList().map((x) => x.id); }
  const RUN_BEATS = 32;          // the generic (no songs) run
  function songFailed(d) { if (!d.failed) { d.failed = true; d.failT0 = now(); d.failBeat = d.beat; } }
  function startGeneric() {
    dance = { kind: "generic", track: null, choreo: new Choreographer(), t0: now(), bpm: 112, music: false, beat: 0 };
  }
  function startDance(opts = {}) {
    gesture = null; gestureW = 0;
    twerkSongOn = false;                              // (the player is stopped below)
    const list = playlist().filter((id) => id !== lastTrack);
    const id = opts.track || list[(Math.random() * list.length) | 0];
    lastTrack = id;
    const song = SONGS.find((x) => x.id === id);
    if (song && isPlayable(song) && player()) {
      const d = dance = { kind: "song", track: id, song, sd: new SongDance(song), t0: now(), beat: Math.max(0, beatFromTime(song.start || 0, song, 0)), music: true };
      songPlayer.play(song, song.start || 0).then((ok) => { if (!ok && dance === d && !d.stopping) songFailed(d); });
    } else { if (songPlayer) songPlayer.stop(0.3); startGeneric(); }
    notesEl.hidden = false;
  }
  /* ---------- actions: Dance, Twerk, Flex, Levitate (one at a time, from the toolbar) ----------
     Dance runs the beat-synced dances with music. Twerk, Flex and Levitate are posed moves (robot-actions.js)
     that run until stopped (Levitate lands by itself after a while). Pressing a lit
     button stops that action; pressing another switches over smoothly (a levitating robot lands first). */
  const ACTIONS = {
    twerk: { ...ACTION_SPECS.twerk, pose: (t, te) => twerkPose(t, te, twerkBeat) },
    flex: { ...ACTION_SPECS.flex, pose: flexPose },
    levitate: { ...ACTION_SPECS.levitate, pose: levitatePose },
  };
  // the twerk's beat (seconds → beats); the song player takes this over when the song plays
  // Twerk's hips follow "Baby Got Back" on the song's own clock while it plays, else its default tempo
  let twerkSongOn = false, lastTwerkBeat = 0, twerkReplayAt = 0;
  const twerkBeat = (t) => {
    const st = twerkSongOn && songPlayer ? songPlayer.time() : null;
    return (lastTwerkBeat = beatFromTime(st, TWERK_SONG, t));
  };
  function stopTwerkSong(fade = 0.6) { if (twerkSongOn && songPlayer) songPlayer.stop(fade); twerkSongOn = false; }
  let action = null, actionW = 0, queued = null, lastW = 0;
  const bar = document.querySelector(".ab-actions");
  const paintBar = () => { if (!bar) return; const on = dance && !dance.stopping ? "dance" : action && action.endAt === null ? action.name : queued;
    bar.querySelectorAll("[data-act]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.act === on))); };
  function startAction(name) {
    if (dance) { dance = null; notesEl.hidden = true; if (songPlayer) songPlayer.stop(0.3); }
    stopTwerkSong(0.4);
    // Twerk plays "Baby Got Back" from its opening line (the official video)
    if (name === "twerk" && isPlayable(TWERK_SONG) && player()) { twerkSongOn = true; songPlayer.play(TWERK_SONG, TWERK_SONG.start); }
    gesture = null; gestureW = 0;
    const A = ACTIONS[name];
    action = { name, t0: now(), endAt: null };
    actionW = Math.max(actionW, lastW);               // carry the current pose weight over, so nothing snaps
    feel(A.face, A.len === Infinity ? 1e9 : A.len + 1);
    if (name === "levitate") boosters.ignite();
    paintBar();
  }
  function endAction() {
    if (action && action.endAt === null && action.name === "twerk") stopTwerkSong();
    if (action && action.endAt === null) { action.endAt = now(); if (action.name === "levitate") feel("happy", 2); else exprUntil = 0; }   // back to its usual face
    paintBar();
  }
  let switchFrom = null, switchT = 0;
  function request(name, opts = {}) {
    cancelJoke(); touch(false);
    const current = dance && !dance.stopping ? "dance" : action && action.endAt === null ? action.name : null;
    if (queued === name) { queued = null; paintBar(); return; }                  // pressed again while waiting to land: never mind
    if (current === name) { if (name === "dance") stopDance(); else endAction(); queued = null; paintBar(); return; }   // press again: stop
    if (action && action.name === "levitate" && lastLift > 0.03) { endAction(); queued = name; paintBar(); return; }   // land first
    if (lastW > 0.05 && !heldPose) { switchFrom = { ...smooth }; switchT = now(); }   // one move replacing another: crossfade from here
    action = null;
    if (name === "dance") { actionW = 0; danceW = Math.max(danceW, lastW); startDance(opts); }
    else startAction(name);
    queued = null; paintBar();
  }
  if (bar) {
    bar.hidden = false;
    bar.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", () => request(b.dataset.act)));
  }

  /* ---------- rocket boosters for Levitate: boots, flames, smoke, glow ---------- */
  const boosters = (() => {
    const tex = (draw) => { const c = document.createElement("canvas"); c.width = c.height = 128; draw(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const flameTex = tex((g) => {
      const grd = g.createLinearGradient(0, 0, 0, 128);
      grd.addColorStop(0, "rgba(255,255,240,1)"); grd.addColorStop(0.18, "rgba(255,230,140,1)"); grd.addColorStop(0.45, "rgba(255,120,40,.9)");
      grd.addColorStop(0.75, "rgba(220,40,60,.45)"); grd.addColorStop(1, "rgba(120,0,40,0)");
      g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    });
    const puffTex = tex((g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,.9)"); r.addColorStop(0.5, "rgba(255,255,255,.35)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
    const metal = new THREE.MeshStandardMaterial({ color: 0x2a2c33, metalness: 0.85, roughness: 0.3 });
    const trim = new THREE.MeshStandardMaterial({ color: 0xb8213f, metalness: 0.4, roughness: 0.35, emissive: 0x3a0610 });
    const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x111114, metalness: 0.9, roughness: 0.4, emissive: 0x000000 });
    const units = [];
    for (const side of ["L", "R"]) {
      const L = RIG.legs[side]; if (!L) continue;
      const g = new THREE.Group(); g.name = "Booster_" + side;
      g.position.set(0, -0.095, -0.045); g.scale.setScalar(0.001); g.visible = false; L.ankle.add(g);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.05, 0.085, 20), metal); g.add(body);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.049, 0.009, 8, 24), trim); ring.rotation.x = Math.PI / 2; ring.position.y = 0.018; g.add(ring);
      const fin1 = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.06, 0.05), trim); fin1.position.set(0.05, -0.01, -0.01); g.add(fin1);
      const fin2 = fin1.clone(); fin2.position.x = -0.05; g.add(fin2);
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.048, 0.04, 20, 1, true), nozzleMat); nozzle.position.y = -0.062; g.add(nozzle);
      const flameMat = (o) => new THREE.MeshBasicMaterial({ map: flameTex, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.26, 20, 1, true), flameMat(0.85)); outer.rotation.x = Math.PI; outer.position.y = -0.082 - 0.13; g.add(outer);
      const core = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.15, 16, 1, true), flameMat(1)); core.rotation.x = Math.PI; core.position.y = -0.082 - 0.075; g.add(core);
      const glow = new THREE.PointLight(0xff7a33, 0, 1.4, 2); glow.position.y = -0.14; g.add(glow);
      units.push({ g, outer, core, glow, nozzleMat });
    }
    // smoke: a pool of soft puffs in the scene (so they stay behind as the robot moves)
    const puffs = [];
    for (let i = 0; i < 70; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: 0x9a8f94, transparent: true, opacity: 0, depthWrite: false }));
      m.visible = false; scene.add(m); puffs.push({ m, life: 0, max: 1, v: new THREE.Vector3(), s0: 0.1 });
    }
    let thrust = 0, want = 0, emitAcc = 0, burstUntil = 0;
    const tip = new THREE.Vector3(), floorY = { v: null };
    function emit(u, strength) {
      const p = puffs.find((q) => q.life <= 0); if (!p) return;
      u.g.updateWorldMatrix(true, false);
      u.g.localToWorld(tip.set((Math.random() - 0.5) * 0.02, -0.2 - Math.random() * 0.08, (Math.random() - 0.5) * 0.02));
      p.m.position.copy(tip);
      p.v.set((Math.random() - 0.5) * 0.25, -0.55 * strength - Math.random() * 0.2, (Math.random() - 0.5) * 0.25);
      p.max = 1.1 + Math.random() * 0.8; p.life = p.max; p.s0 = 0.08 + Math.random() * 0.05; p.m.visible = true;
    }
    return {
      ignite() { want = 1; burstUntil = now() + 0.5; units.forEach((u) => (u.g.visible = true)); },
      shutdown() { want = 0; },
      update(dt, T, lift, landed) {
        if (floorY.v === null) { rig.updateWorldMatrix(true, false); floorY.v = rig.getWorldPosition(new THREE.Vector3()).y + 0.005; }
        thrust += (want - thrust) * Math.min(1, dt * (want ? 3 : 2.2));
        const show = Math.min(1, thrust * 2.2 + (want ? 0.2 : 0));
        units.forEach((u) => {
          const sc = Math.max(0.001, ease(clamp(show, 0, 1)));
          u.g.scale.setScalar(sc); u.g.visible = sc > 0.01;
          const fl = thrust * (0.85 + Math.random() * 0.3), fw = 0.85 + Math.random() * 0.25;
          u.outer.scale.set(fw, Math.max(0.01, fl), fw); u.core.scale.set(fw, Math.max(0.01, fl * (0.9 + Math.random() * 0.2)), fw);
          u.outer.position.y = -0.082 - 0.13 * fl; u.core.position.y = -0.082 - 0.075 * fl;
          u.outer.visible = u.core.visible = thrust > 0.02;
          u.glow.intensity = thrust * (2.2 + Math.random() * 0.8);
          u.nozzleMat.emissive.setRGB(0.6 * thrust, 0.18 * thrust, 0.04 * thrust);
        });
        // smoke: a burst on ignition, a steady trail while firing
        if (thrust > 0.05) {
          emitAcc += dt * (T < burstUntil ? 70 : 18 * thrust);
          while (emitAcc > 1) { emitAcc--; units.forEach((u) => emit(u, thrust)); }
        }
        puffs.forEach((p) => {
          if (p.life <= 0) return;
          p.life -= dt;
          if (p.life <= 0) { p.m.visible = false; p.m.material.opacity = 0; return; }
          const a = 1 - p.life / p.max;
          p.v.multiplyScalar(Math.pow(0.25, dt));
          p.v.y += dt * 0.12;                                                // smoke slowly rises once it slows down
          p.m.position.addScaledVector(p.v, dt);
          if (floorY.v !== null && p.m.position.y < floorY.v) { p.m.position.y = floorY.v; p.v.y = Math.abs(p.v.y) * 0.1; p.v.x *= 1.6; p.v.z *= 1.6; }   // spreads along the floor
          const sc = p.s0 + a * 0.42;
          p.m.scale.set(sc, sc, sc);
          p.m.material.opacity = Math.sin(Math.min(1, a * 3) * Math.PI / 2) * (1 - a) * 0.42;
        });
      },
    };
  })();
  let lastLift = 0, camLift = 0;

  function stopDance() {
    if (!dance) return;
    dance.stopping = true; paintBar();
    if (songPlayer) songPlayer.stop(0.6);
  }
  // the pose of the current dance at time T (seconds). A song follows the player's own clock, so it waits
  // while the video buffers (or hasn't started yet) instead of running ahead of the music.
  // a head groove on top of every dance: a nod on each beat, looking side to side over two bars, tilting with the bar
  function headGroove(p, b) {
    const nod = (0.5 + 0.5 * Math.cos(TAU * b)) ** 2;
    return { ...p, hx: p.hx + 0.16 * nod - 0.05, hy: p.hy + 0.32 * Math.sin(Math.PI * b / 4), hz: p.hz + 0.13 * Math.sin(Math.PI * b / 2) };
  }
  // the dancing face changes every two bars
  const DANCE_FACES = ["excited", "happy", "laughing", "wink", "excited", "smug", "happy", "laughing"];
  const danceFace = (b) => DANCE_FACES[Math.floor(Math.max(0, b) / 8) % DANCE_FACES.length];
  function dancePose(d, T) {
    if (d.kind === "song") {
      const st = d.failed || !songPlayer ? null : songPlayer.time();
      if (d.failed) d.beat = d.failBeat + (T - d.failT0) * d.song.bpm / 60;     // no song: keep going on its tempo
      else if (st !== null) d.beat = Math.max(0, beatFromTime(st, d.song, 0));
      return headGroove(d.sd.pose(d.beat), d.beat);
    }
    d.beat = Math.max(0, (T - d.t0) * d.bpm / 60);
    const p = d.choreo.pose(d.beat);                   // the generic run: RUN_BEATS, ending on the ta-da
    return d.beat > RUN_BEATS - 2 ? mix(headGroove(p, d.beat), TA_DA, go((d.beat - (RUN_BEATS - 2)) * 1.4)) : headGroove(p, d.beat);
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
    eff: new THREE.Vector3(), vel: new THREE.Vector3(), plane: new THREE.Vector3(), over: 0, overDir: new THREE.Vector3(), push: new THREE.Vector3(), contact: 0 });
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
    if (held) goalV.add(st.off); else goalV.add(st.push);                // a limb shoved by another one gives way, then springs back
    st.push.multiplyScalar(Math.exp(-dt * 3.5));
    // pressing into something: stiffer resistance, more friction (contact is set by the collision solver)
    const k = held ? 190 : 62, c = (held ? 21 : 6.5) * (1 + st.contact * 1.5);
    const dist = goalV.distanceTo(st.eff);
    gravity.set(0, held ? 0 : -2.4 * Math.min(1, dist / 0.15), 0);
    const n = 3, h = dt / n;
    for (let i = 0; i < n; i++) {                                         // a few small steps keep the spring stable
      accV.copy(goalV).sub(st.eff).multiplyScalar(k).addScaledVector(st.vel, -c).add(gravity);
      st.vel.addScaledVector(accV, h); st.eff.addScaledVector(st.vel, h);
    }
    if (held) { st.w += (1 - st.w) * Math.min(1, dt * 14); st.freeFor = 0; }
    else st.freeFor = (st.freeFor || 0) + dt;
    if (!held && st.freeFor > 2.2) { st.w = Math.max(0, st.w - dt * 1.6); if (st.w === 0) { st.active = false; st.push.set(0, 0, 0); } return; }
    else if (dist < 0.015 && st.vel.length() < 0.1 && st.push.length() < 0.004) { st.w = Math.max(0, st.w - dt * 3); if (st.w === 0) st.active = false; }
    else if (!held) st.w += (1 - st.w) * Math.min(1, dt * 10);
  }

  /* ---------- collision physics ----------
     Every body part is a collider: the torso (an elliptic cylinder with the pelvis), the head (a sphere),
     and for each arm the upper arm, forearm and hand, for each leg the thigh, shin and foot (capsules).
     A dragged limb is solved with IK, then checked against every other part. Each contact pushes the
     limb back out along the contact normal (several solver rounds per frame), and if the other part is
     another limb, that limb is shoved too and gives way on its own spring. The held point then feels the
     contact: it's pulled back to where the limb can actually be and loses the speed it had into the
     obstacle, so dragging into the body meets resistance instead of passing through or snapping. */
  const bodyBox = (names) => { const b = new THREE.Box3(); robot.updateWorldMatrix(true, true);
    names.forEach((n) => { const o = N(n); if (o) o.children.forEach((c) => { if (c.isMesh) b.expandByObject(c); }); });
    return b.applyMatrix4(robot.matrixWorld.clone().invert()); };
  const torsoB = bodyBox(["Chest", "Abdomen", "Pelvis"]);
  const TORSO = { cz: (torsoB.min.z + torsoB.max.z) / 2, rx: (torsoB.max.x - torsoB.min.x) / 2 * 0.92, rz: (torsoB.max.z - torsoB.min.z) / 2 * 0.95,
    y0: torsoB.min.y + 0.03, y1: torsoB.max.y };
  // head: a sphere around the helmet (measured from the visor), riding on the neck joint
  const visorB = new THREE.Box3().setFromObject(N("Visor") || head);
  const helmetB = new THREE.Box3().setFromObject(head);
  const HEAD_C = headP.worldToLocal(visorB.getCenter(new THREE.Vector3()).setZ(helmetB.getCenter(new THREE.Vector3()).z));
  const HEAD_R = Math.min(helmetB.max.x - helmetB.min.x, helmetB.max.z - helmetB.min.z) * 0.5 * 0.92;
  const toBody = (p, parent) => robot.worldToLocal(parent.localToWorld(p.clone()));
  const fromBody = (p, parent) => parent.worldToLocal(robot.localToWorld(p.clone()));
  const HEEL = new THREE.Vector3(0, -0.075, -0.05), TOE = new THREE.Vector3(0, -0.075, 0.14);
  const HIP_Y = RIG.legs.L ? robot.worldToLocal(RIG.legs.L.hip.getWorldPosition(new THREE.Vector3())).y : 0.6;
  const R = { upperArm: 0.068, foreArm: 0.058, hand: 0.062, thigh: 0.082, shin: 0.072, foot: 0.058 };
  const LIMBS = ["armL", "armR", "legL", "legR"];
  // a limb's colliders from its three key points (body space): root joint, middle joint, end
  function limbSegs(kind, A, B, C) {
    if (kind.startsWith("arm")) return [{ a: A, b: B, r: R.upperArm, tmin: 0.4, wt: 0.55 }, { a: B, b: C, r: R.foreArm, tmin: 0, wt: 0.85 }, { a: C, b: C, r: R.hand, tmin: 0, wt: 1 }];
    const heel = C.clone().add(HEEL), toe = C.clone().add(TOE);
    return [{ a: A, b: B, r: R.thigh, tmin: 0.35, wt: 0.55 }, { a: B, b: C, r: R.shin, tmin: 0, wt: 0.85 }, { a: heel, b: toe, r: R.foot, tmin: 0, wt: 1 }];
  }
  // where a limb is right now (body space)
  const liveP = { A: new THREE.Vector3(), B: new THREE.Vector3(), C: new THREE.Vector3() };
  function liveSegs(kind) {
    if (kind.startsWith("arm")) {
      const piv = kind === "armL" ? armLP : armRP, el = kind === "armL" ? elbowLP : elbowRP;
      if (!piv) return [];
      const A = robot.worldToLocal(piv.getWorldPosition(new THREE.Vector3())), B = robot.worldToLocal(el.getWorldPosition(new THREE.Vector3()));
      const C = robot.worldToLocal(endPoint(kind, new THREE.Vector3()));
      return limbSegs(kind, A, B, C);
    }
    const L = RIG.legs[kind === "legL" ? "L" : "R"]; if (!L) return [];
    return limbSegs(kind, robot.worldToLocal(L.hip.getWorldPosition(new THREE.Vector3())), robot.worldToLocal(L.knee.getWorldPosition(new THREE.Vector3())), robot.worldToLocal(L.ankle.getWorldPosition(new THREE.Vector3())));
  }
  // closest points between segments p1–q1 and p2–q2
  const d1 = new THREE.Vector3(), d2 = new THREE.Vector3(), rr = new THREE.Vector3();
  function segSeg(p1, q1, p2, q2, c1, c2) {
    d1.subVectors(q1, p1); d2.subVectors(q2, p2); rr.subVectors(p1, p2);
    const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(rr);
    let s2 = 0, t2 = 0;
    if (a < 1e-8 && e < 1e-8) { c1.copy(p1); c2.copy(p2); return; }
    if (a < 1e-8) { t2 = clamp(f / e, 0, 1); }
    else {
      const c = d1.dot(rr);
      if (e < 1e-8) { s2 = clamp(-c / a, 0, 1); }
      else {
        const bb = d1.dot(d2), den = a * e - bb * bb;
        s2 = den > 1e-8 ? clamp((bb * f - c * e) / den, 0, 1) : 0;
        t2 = (bb * s2 + f) / e;
        if (t2 < 0) { t2 = 0; s2 = clamp(-c / a, 0, 1); } else if (t2 > 1) { t2 = 1; s2 = clamp((bb - c) / a, 0, 1); }
      }
    }
    c1.copy(p1).addScaledVector(d1, s2); c2.copy(p2).addScaledVector(d2, t2);
    return s2;
  }
  const c1 = new THREE.Vector3(), c2 = new THREE.Vector3(), nrm = new THREE.Vector3(), ptmp = new THREE.Vector3();
  // push needed for a point of radius r out of the torso (elliptic cylinder) — returns length of push (0 if clear)
  function torsoPush(P, r, out) {
    if (P.y < TORSO.y0 - r * 0.5 || P.y > TORSO.y1 + r * 0.5) return 0;
    const ax = TORSO.rx + r, az = TORSO.rz + r, nx = P.x / ax, nz = (P.z - TORSO.cz) / az, d = Math.hypot(nx, nz);
    if (d >= 1) return 0;
    if (d < 1e-4) { out.set(0, 0, az); return az; }
    out.set((nx / d - nx) * ax, 0, (nz / d - nz) * az);
    return out.length();
  }
  /* contacts between one limb (given as segments) and everything else; returns the total push for that
     limb (body space), and, if shove is set, shoves the other limbs it presses into */
  function contacts(kind, segs, push, shove) {
    let n = 0, deepest = 0;
    const isLeg = kind.startsWith("leg");
    const headC = robot.worldToLocal(headP.localToWorld(HEAD_C.clone()));
    for (const sg of segs) {
      // torso: check points along the part (skipping the bit that's attached to the body at the shoulder/hip)
      let best = 0; const bestV = new THREE.Vector3();
      const steps = sg.a === sg.b ? 1 : 6;
      for (let i = 0; i < steps; i++) {
        const t = steps === 1 ? 0 : sg.tmin + (1 - sg.tmin) * (i / (steps - 1));
        ptmp.copy(sg.a).lerp(sg.b, t);
        if (isLeg && ptmp.y < HIP_Y + 0.1) continue;                      // around and below the hips the legs are free to swing
        const l = torsoPush(ptmp, sg.r, nrm);
        if (l > best) { best = l; bestV.copy(nrm); }
      }
      if (best > 0) { push.addScaledVector(bestV, sg.wt); n++; deepest = Math.max(deepest, best); }
      // head
      const sh = sg.a === sg.b ? 0 : clamp(ptmp.copy(headC).sub(sg.a).dot(d1.subVectors(sg.b, sg.a)) / Math.max(d1.lengthSq(), 1e-8), 0, 1);
      c1.copy(sg.a).lerp(sg.b, sh); nrm.subVectors(c1, headC);
      const hd = nrm.length(), hmin = HEAD_R + sg.r;
      if (hd < hmin) { push.addScaledVector(hd > 1e-5 ? nrm.multiplyScalar((hmin - hd) / hd) : nrm.set(0, 0, hmin), sg.wt); n++; deepest = Math.max(deepest, hmin - hd); }
      // every other limb's parts
      for (const other of LIMBS) {
        if (other === kind) continue;
        for (const og of otherSegs[other]) {
          segSeg(sg.a, sg.b, og.a, og.b, c1, c2);
          nrm.subVectors(c1, c2);
          const dd = nrm.length(), mn = sg.r + og.r;
          if (dd >= mn) continue;
          if (dd < 1e-5) nrm.set(kind.endsWith("L") ? 1 : -1, 0, 0); else nrm.multiplyScalar(1 / dd);
          const depth = mn - dd;
          n++; deepest = Math.max(deepest, depth);
          // both parts give way: the dragged limb takes most of it, the other limb is shoved by the rest
          const share = shove ? 0.6 : 1;
          push.addScaledVector(nrm, depth * share * sg.wt);
          if (shove) {
            const st = IK[other], wq = rig.getWorldQuaternion(qb);
            st.push.addScaledVector(nrm.clone().applyQuaternion(wq), -depth * 0.55 * og.wt);
            if (st.push.length() > 0.25) st.push.setLength(0.25);
            st.freeFor = 0;
          }
        }
      }
    }
    return { n, deepest };
  }
  const otherSegs = { armL: [], armR: [], legL: [], legR: [] };
  function refreshOthers(except) { for (const k of LIMBS) if (k !== except) otherSegs[k] = liveSegs(k); }

  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), mB = new THREE.Matrix4();
  const X = new THREE.Vector3(1, 0, 0);
  // two-bone IK in the limb's parent space: S = shoulder/hip, T = target; returns the bend angle,
  // the root rotation (outQ), and where the elbow/knee (outE) and the end (outH) land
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
  // the collision solver: solve, find contacts, move the target out, repeat; then let the held point feel it
  function solveWithCollisions(kind, T, S, L1, L2, pole, bendSign, maxBend, parent, outQ) {
    const st = IK[kind], shove = st.on;
    refreshOthers(kind);
    let e = 0, touching = 0;
    for (let it = 0; it < 8; it++) {
      e = twoBone(S, T, L1, L2, pole, bendSign, outQ, vE, vH, maxBend);
      push.set(0, 0, 0);
      const segs = limbSegs(kind, toBody(S, parent), toBody(vE, parent), toBody(vH, parent));
      const res = contacts(kind, segs, push, shove && it === 0);
      if (!res.n || push.lengthSq() < 1e-8) break;
      touching = Math.max(touching, res.deepest);
      T.copy(fromBody(toBody(T, parent).addScaledVector(push, 0.9), parent));
    }
    // contact feedback: the held point is pulled back toward where the limb really is, and loses its speed into the obstacle
    st.contact += ((touching > 0.002 ? 1 : 0) - st.contact) * 0.3;
    if (touching > 0.002) {
      const endW = parent.localToWorld(vH.clone());
      if (kind.startsWith("arm")) {
        // the solved point is the wrist-to-palm end of a two-bone chain, which matches the held palm point
      }
      nrm.subVectors(endW, st.eff); const dist = nrm.length();
      if (dist > 1e-4) {
        nrm.multiplyScalar(1 / dist);
        const vn = st.vel.dot(nrm);
        if (vn < 0) st.vel.addScaledVector(nrm, -vn);                      // no more speed into the obstacle
        st.eff.addScaledVector(nrm, dist * 0.5);                             // resistance: it can't sink in
      }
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
    const e = solveWithCollisions(kind, T, S, L1, L2, ARM_POLE.clone().setX(ARM_POLE.x * side), 1, 2.5, parent, qa);
    // pulled beyond its reach: the body leans toward the pull a little
    st.over = st.on ? Math.max(0, want.distanceTo(S) - (L1 + L2)) : 0;
    st.overDir.copy(robot.worldToLocal(parent.localToWorld(want.clone()))).sub(robot.worldToLocal(parent.localToWorld(S.clone()))).normalize();
    outUpper.copy(qa).multiply(qb.copy(upper.quaternion).invert());          // on top of whatever the clip does
    outElbow.setFromAxisAngle(X, -clamp(e, 0, 2.5)).multiply(qb.copy(fore.quaternion).invert());
  }
  // a pose's hand target (hL/hR): the same arm IK and collisions, aimed at a point instead of the pointer
  const OUT_POLE = new THREE.Vector3(), reachPole = new THREE.Vector3();
  // hands on knees (Twerk): where that hand should rest, just in front of and outside its own knee
  const KNEE_OFF = { armL: new THREE.Vector3(0.11, 0.07, 0.17), armR: new THREE.Vector3(-0.11, 0.07, 0.17) };
  const handKnee = { armL: 9, armR: 9 };
  function kneeSpot(kind, out) {
    const L = RIG.legs[kind === "armL" ? "L" : "R"];
    if (!L) return null;
    rig.worldToLocal(L.knee.getWorldPosition(out)).add(KNEE_OFF[kind]);
    return rig.localToWorld(out);
  }
  // drives that arm's IK toward a world point (with collisions), weight 0..1; a held (dragged) limb ignores pins
  function pinHand(kind, world, weight, piv, elbowP, upper, fore, qa1, qa2) {
    if (weight <= 0.01 || IK[kind].on) return;
    solveReach(kind, piv, elbowP, upper, fore, world, 0, qa1, qa2);
    piv.quaternion.slerp(qa1, Math.min(1, weight)); elbowP.quaternion.slerp(qa2, Math.min(1, weight));
  }
  function solveReach(kind, piv, elbowP, upper, fore, world, poleOut, outUpper, outElbow) {
    const parent = piv.parent, side = kind === "armL" ? 1 : -1;
    parent.updateWorldMatrix(true, false);
    const T = parent.worldToLocal(world.clone()), S = piv.position;
    T.z = Math.max(T.z, S.z - 0.28);
    const L1 = elbowP.position.length(), L2 = 0.42;
    reachPole.copy(ARM_POLE).setX(ARM_POLE.x * side).lerp(OUT_POLE.set(side, -0.25, 0.15).normalize(), poleOut).normalize();
    const e = solveWithCollisions(kind, T, S, L1, L2, reachPole, 1, 2.5, parent, qa);
    outUpper.copy(qa).multiply(qb.copy(upper.quaternion).invert());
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
    const e = solveWithCollisions(kind, T, H, L.L1, L.L2, LEG_POLE, -1, 2.3, parent, outHip);
    st.over = st.on ? Math.max(0, want.distanceTo(H) - (L.L1 + L.L2)) : 0;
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
  const reachV = new THREE.Vector3(), qR1 = new THREE.Quaternion(), qR2 = new THREE.Quaternion();
  const lean = { x: 0, z: 0 };
  const handState = { L: { g: 0.3, p: 0, s: 0.1 }, R: { g: 0.3, p: 0, s: 0.1 } };

  /* ---------- test hook (only with ?shaotest in the address): read the robot's state from a test ---------- */
  const TEST = /[?&]shaotest\b/.test(location.search);
  const applied = { ...POSE0 }, prevApplied = { ...POSE0 };
  let frameDelta = 0, heldPose = null;                     // (tests: hold one pose to look at it)
  if (TEST) {
    // the smallest gap between body parts right now (negative = two parts overlap), the same volumes the drag physics uses
    let clearWho = "";
    const clearance = () => {
      for (const k of LIMBS) otherSegs[k] = liveSegs(k);
      let gap = Infinity;
      const headC = robot.worldToLocal(headP.localToWorld(HEAD_C.clone()));
      for (const kind of LIMBS) {
        const isLeg = kind.startsWith("leg");
        for (const sg of otherSegs[kind]) {
          const steps = sg.a === sg.b ? 1 : 6;
          for (let i = 0; i < steps; i++) {
            const t = steps === 1 ? 0 : sg.tmin + (1 - sg.tmin) * (i / (steps - 1));
            ptmp.copy(sg.a).lerp(sg.b, t);
            if (isLeg && ptmp.y < HIP_Y + 0.1) continue;
            const push = torsoPush(ptmp, sg.r, nrm);
            if (push > 0 && -push < gap) { gap = -push; clearWho = kind + "/torso"; }
            if (!isLeg) { const g = ptmp.distanceTo(headC) - HEAD_R - sg.r; if (g < gap) { gap = g; clearWho = kind + "/head"; } }
          }
          for (const other of LIMBS) {
            if (other <= kind) continue;
            for (const og of otherSegs[other]) { segSeg(sg.a, sg.b, og.a, og.b, c1, c2); const g = c1.distanceTo(c2) - sg.r - og.r; if (g < gap) { gap = g; clearWho = kind + "/" + other; } }
          }
        }
      }
      return gap;
    };
    window.__shao = {
      request: (name, opts) => request(name, opts),
      poke: () => poke(),
      playAllSongs: () => {},                                     // (tests: every song with its video plays now)
      clearance,
      clearanceWho: () => clearWho,
      snap: () => { renderer.render(scene, camera); return renderer.domElement.toDataURL("image/png"); },   // (a frame, as drawn now)
      gearsVisible: () => gears.visible(), gearSpread: () => gears.spread(), gearSpin: () => gears.spin(),
      screen: (kind) => { const v = (kind === "head" ? headP.localToWorld(HEAD_C.clone()) : endPoint(kind, new THREE.Vector3())).project(camera), r = cv.getBoundingClientRect(); return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height }; },
      maxFrameDelta: () => frameDelta,
      resetFrameDelta: () => { frameDelta = 0; },
      joints: () => {                                       // where the shoulders, elbows and hands are (robot space, metres)
        const at = (o) => robot.worldToLocal(o.getWorldPosition(new THREE.Vector3())).toArray().map((v) => +v.toFixed(3));
        const hand = (k) => robot.worldToLocal(endPoint(k, new THREE.Vector3())).toArray().map((v) => +v.toFixed(3));
        return { shL: at(armLP), elL: at(elbowLP), haL: hand("armL"), shR: at(armRP), elR: at(elbowRP), haR: hand("armR"), head: at(headP) };
      },
      hold: (o) => { heldPose = o ? P(o) : null; if (o) { actionW = lastW = 1; if (!action) action = { name: "flex", t0: now(), endAt: null, held: true }; } else if (action && action.held) action = null; },
      state: () => {
        const bad = Object.values(applied).some((v) => !Number.isFinite(v)) || !Number.isFinite(rig.rotation.y) || !Number.isFinite(rig.position.y);
        const facing = (((rig.rotation.y - ttA) % TAU) + TAU) % TAU;   // the body's own turn, on the platform
        return { action: dance && !dance.stopping ? "dance" : action && action.endAt === null ? action.name : null,
          expr, tint: cur.tAmt,
          routine: dance && !dance.stopping ? (dance.kind === "song" ? dance.sd.moveAt(dance.beat) : dance.choreo.routineAt(dance.beat)) : null,
          track: dance && !dance.stopping ? dance.track : null, beat: dance ? dance.beat : null,
          music: !!(songPlayer && songPlayer.state === "playing"),
          songState: songPlayer ? songPlayer.state : "none",
          twerkBeat: lastTwerkBeat, gears: gears.active(), bonk: +bonk.toFixed(3), turntable: ttA, platform: platW, lift: lastLift, facing, handKnee: [+handKnee.armL.toFixed(3), +handKnee.armR.toFixed(3)], pose: { ...applied }, bad, gesture: gesture ? gesture.name : null };
      },
    };
  }
  let lastStepT = now();
  const tick = () => {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05), T = now();
    mixer.update(dt);

    // idle: after 5 s with nobody interacting, a random funny move (never the same twice in a row);
    // after 6 in a row it dozes off. Never while it talks, tells a joke, dances, is dragged or the chat is open.
    const chatOpen = !!document.querySelector(".rb-panel:not([hidden])");
    if (!dance && !action && !gesture && !jk && !sleepy && !drag && !talking && !chatOpen && T - lastTouch > 5 && T > nextIdleAt) {
      if (idleCount >= 6) sleepy = true;
      else { idleCount++; startGesture(pick(IDLES, "idle"), "idle"); }
    }
    // the pose logic (moves, weights, smoothing). In tests it runs in 1/60 s steps between renders, so the
    // frame-to-frame check measures what a 60 fps screen shows (the test browser renders ~2 frames a second)
    const step = (dt, T) => {
      if (gesture) {
        const G = GESTURES[gesture.name], gt = Math.max(0, T - gesture.t0);
        if (G.faces && gesture.fi < G.faces.length && gt >= G.faces[gesture.fi][0] && !jk) { const [, e, d] = G.faces[gesture.fi]; feel(e, d); gesture.fi++; }
        if (gesture.ending || gt > gesture.len) {
          gestureW = Math.max(0, gestureW - dt * 3.5);
          if (gestureW === 0) { if (gesture.kind === "idle") nextIdleAt = T + 3 + Math.random() * 4; gesture = null; }
        } else gestureW = Math.min(1, gestureW + dt * 4);
      }
      // dancing: only when someone presses "Make Me Dance!"
      if (dance && chatOpen && !dance.stopping) stopDance();
      if (chatOpen) stopLoud();
      // one run per press: the whole song, until its video ends (a song that couldn't play: its estimated length;
      // the generic dance: RUN_BEATS), then it finishes by itself. Twerk's song starts again if it ends mid-twerk.
      if (dance && !dance.stopping) {
        const sp = songPlayer ? songPlayer.state : "none";
        if (dance.kind === "song" ? (dance.failed ? dance.beat >= dance.song.endBeat : sp === "ended") : dance.beat >= RUN_BEATS) stopDance();
      }
      if (twerkSongOn && songPlayer && songPlayer.state === "ended" && T > twerkReplayAt) { twerkReplayAt = T + 3; songPlayer.play(TWERK_SONG, TWERK_SONG.start); }
      if (dance) {
        if (dance.stopping) {
          danceW = Math.max(0, danceW - dt * 3);
          if (danceW === 0) { dance = null; notesEl.hidden = true; nextIdleAt = T + 5; lastTouch = T; paintBar(); }
        } else danceW = Math.min(1, danceW + dt * 2.5);
      }
      // actions from the toolbar (twerk, flex, levitate)
      let actPose = null;
      if (action) {
        const A = ACTIONS[action.name], at = Math.max(0, T - action.t0), te = action.endAt === null ? null : Math.max(0, T - action.endAt);
        if (action.endAt === null && at > A.len) { endAction(); }
        const te2 = action.endAt === null ? null : Math.max(0, T - action.endAt);
        let finished = false;
        if (action.name === "levitate" && te2 !== null && te2 > 1.12) boosters.shutdown();      // flames cut out at touchdown
        finished = te2 !== null && te2 > A.endLen;                                              // its own way back to rest is done
        actPose = A.pose(Math.min(at, A.len), te2);
        if (finished) {
          actionW = Math.max(0, actionW - dt * 3.5);
          if (actionW === 0) { action = null; nextIdleAt = T + 5; lastTouch = T; const q = queued; queued = null; paintBar(); if (q) request(q); }
        } else actionW = Math.min(1, actionW + dt * 4);
      }
      if (jk && jk.until && T > jk.until) jokeNext();
      let want = heldPose ? heldPose : dance ? dancePose(dance, T) : actPose ? actPose : gesture ? GESTURES[gesture.name].pose(Math.max(0, T - gesture.t0)) : POSE0;
      if (switchFrom) {
        switchFrom.spin -= TAU * Math.round((switchFrom.spin - want.spin) / TAU);     // turn the short way
        const f = (T - switchT) / 0.6; if (f >= 1) switchFrom = null; else if (f > 0) want = mix(switchFrom, want, go(f)); else want = switchFrom;
      }
      const target = clampPose(want);   // inside the joint limits
      const kk = Math.min(1, dt * 16);
      smooth.spin += TAU * Math.round((target.spin - smooth.spin) / TAU);              // whole turns already done don't unwind
      for (const key in smooth) smooth[key] += (target[key] - smooth[key]) * kk;
      const w = dance ? danceW : action ? actionW : gestureW;
      lastW = w;
      if (TEST) { for (const k in smooth) applied[k] = smooth[k] * w; if (w < 1) applied.spin = (smooth.spin - TAU * Math.round(smooth.spin / TAU)) * w; prevApplied.spin += TAU * Math.round((applied.spin - prevApplied.spin) / TAU); frameDelta = Math.max(frameDelta, poseDelta(applied, prevApplied)); Object.assign(prevApplied, applied); }
    };
    if (TEST) { const from = Math.max(lastStepT, T - 1), n = Math.max(1, Math.ceil((T - from) * 60)); for (let i = 1; i <= n; i++) step((T - from) / n, from + (T - from) * i / n); }
    else step(dt, T);
    lastStepT = T;
    const D = smooth, w = lastW;
    const breathe = Math.sin(T * 1.6) * 0.012 * (1 - w);

    // springs (limbs) on top of the dance, then grabbed limbs follow the pointer (IK)
    Object.values(S).forEach((s) => stepSpring(s, dt));
    // the body leans a little toward a limb that's pulled past its reach
    let leanX = 0, leanZ = 0;
    for (const k in IK) { const st = IK[k]; if (st.on && st.over > 0) { const f = Math.min(0.25, st.over * 0.7); leanZ += -st.overDir.x * f; leanX += st.overDir.z * f; } }
    lean.x += (leanX - lean.x) * Math.min(1, dt * 6); lean.z += (leanZ - lean.z) * Math.min(1, dt * 6);
    if (chestP) chestP.rotation.set(D.cX * w + breathe + lean.x, D.cY * w, D.cZ * w + lean.z, "YXZ");
    if (chestP) { const pf = 1 + 0.05 * D.puff * w; chestP.scale.set(pf, 1, pf); }   // chest out (Flex)
    // arms: shoulder + elbow
    // shoulders first (the arm hangs from them): dance shrugs and rolls, a hunch when poked, a little shrug when talking
    const hunch = T < hunchUntil ? Math.sin(clamp((hunchUntil - T) / 1.1, 0, 1) * Math.PI) * 0.16 : 0;
    const talkShrug = talking && !dance ? Math.max(0, Math.sin(T * 1.7)) * 0.04 : 0;
    const clavSet = (c, side, up, fwd) => { if (c) c.rotation.set(0, -side * fwd, side * (up + hunch + talkShrug), "YXZ"); };
    clavSet(clavL, 1, D.uL * w + S.shL.a, D.fL * w);
    clavSet(clavR, -1, D.uR * w + S.shR.a, D.fR * w);
    const down = new THREE.Vector3(), pinV = new THREE.Vector3(), restV2 = new THREE.Vector3();
    const armSet = (piv, elbowP, upper, fore, kind, ax, az, sp, sx, eAng, cap, clav, side, ay) => {
      if (!piv) return;
      piv.quaternion.setFromEuler(eu.set(ax + sx.a, ay, az + sp.a, "XZY"));        // twist first, then raise, then swing
      elbowP.rotation.set(clamp(eAng, -2.5, 0.05), 0, 0);
      const st = IK[kind];
      // the pose wants the hand at a point (body space): IK on top of the angles (a held limb ignores it)
      const L = kind === "armL", rw = (L ? D.hL : D.hR) * w;
      if (rw > 0.001 && !st.on) {
        reachV.set(L ? D.hLx : D.hRx, L ? D.hLy : D.hRy, L ? D.hLz : D.hRz);
        solveReach(kind, piv, elbowP, upper, fore, robot.localToWorld(reachV), L ? D.hLp : D.hRp, qR1, qR2);
        piv.quaternion.slerp(qR1, Math.min(1, rw)); elbowP.quaternion.slerp(qR2, Math.min(1, rw));
      }
      const pin = (L ? D.pinL : D.pinR) * w;
      if (pin > 0.01 && kneeSpot(kind, pinV)) pinHand(kind, pinV, pin, piv, elbowP, upper, fore, qR1, qR2);
      if (kneeSpot(kind, pinV)) handKnee[kind] = rig.worldToLocal(endPoint(kind, restV2)).distanceTo(rig.worldToLocal(pinV));
      if (st.on || st.active || st.push.lengthSq() > 2e-5) {   // held, swinging back, or shoved by another limb: physics + IK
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
    // legs first (hip, knee, and the ankle keeps the foot flat), so the arms are solved against where the legs are now
    const dip = D.dip * w;
    const legSet = (L, kind, hx, hz, sp, kAng) => {
      if (!L) return;
      L.hip.quaternion.setFromEuler(eu.set(hx - dip, 0, hz + sp.a));
      let knee = clamp(kAng + 2 * dip, 0, 2.3);
      const st = IK[kind];
      L.knee.rotation.set(knee, 0, 0);
      L.ankle.quaternion.copy(L.hip.quaternion).multiply(L.knee.quaternion).invert();
      if (!st.on && !st.active) restAnkle[kind === "legL" ? "L" : "R"] = L.ankle.getWorldPosition(restV) && L.hip.parent.worldToLocal(restV.clone()).y;
      if (st.on || st.active || st.push.lengthSq() > 2e-5) {
        stepIK(st, endPoint(kind, restV), dt);
        if (st.active) { const e = solveLeg(kind, qU); L.hip.quaternion.slerp(qU, st.w); knee += (e - knee) * st.w; }
      }
      L.knee.rotation.set(knee, 0, 0);
      L.ankle.quaternion.copy(L.hip.quaternion).multiply(L.knee.quaternion).invert();
      L.ankle.rotateX(Math.max(0, -hx) * 0.35 * (1 - st.w));                // toes point a little when the knee comes up
    };
    legSet(RIG.legs.L, "legL", D.lLx * w, D.lLz * w, S.legLz, D.kL * w);
    legSet(RIG.legs.R, "legR", D.lRx * w, D.lRz * w, S.legRz, D.kR * w);
    const talkArm = talking && !dance ? Math.sin(T * 2.3) * 0.12 : 0;
    armSet(armLP, elbowLP, upperL, foreL, "armL", D.aLx * w, D.aLz * w, S.armLz, S.armLx, D.eL * w - talkArm, capLP, clavL, 1, D.aLy * w);
    armSet(armRP, elbowRP, upperR, foreR, "armR", D.aRx * w, D.aRz * w, S.armRz, S.armRx, D.eR * w - talkArm * 0.6, capRP, clavR, -1, D.aRy * w);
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
    { const tN = now(); turntable(ttT ? Math.min(0.25, tN - ttT) : 0); ttT = tN; }   // (on real time, like the gears)
    rig.rotation.y = yaw + ttA + (w < 1 ? D.spin - TAU * Math.round(D.spin / TAU) : D.spin) * w;   // (the move's own turn: fading in or out, the short way round)
    rig.rotation.z = D.roll * w;
    rig.position.y = D.bounce * w - sink + D.lift * w;
    rig.position.x = (D.shift + D.px) * w;
    lastLift = D.lift * w;
    boosters.update(dt, T, lastLift);
    // the camera rises a little with the robot, so a levitating robot stays in view
    camLift += (lastLift * 0.6 - camLift) * Math.min(1, dt * 3);
    camera.position.y = camBase.py + camLift; camera.lookAt(camBase.x, camBase.ly + camLift, camBase.z);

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
    // the bonk: the head snaps back, then wobbles side to side and settles (about a second)
    const wt = T - wobbleAt; bonk = wt < 1.2 ? Math.exp(-wt * 4.5) : 0;
    const wob = bonk * Math.sin(wt * 13) * 0.22, bonkPitch = -0.16 * bonk * Math.cos(wt * 16), bonkYaw = 0.12 * bonk * Math.sin(wt * 9);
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
    const laughing = expr === "laughing", dizzy = expr === "dizzy" || expr === "bonkedDizzy";
    const laugh = laughing ? Math.abs(Math.sin(T * 14)) * 0.08 : 0;
    const droop = expr === "sleepy" ? Math.sin(T * 0.8) * 0.05 : 0;
    if (headP) headP.rotation.set(lookPitch * (1 - w) + D.hx * w + nod - laugh + cur.hp + droop + bonkPitch, lookYaw * (1 - w) + D.hy * w + bonkYaw, wob + cur.hz + (dizzy ? Math.sin(T * 6) * 0.08 : 0), "YXZ");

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
    if (visorMat) visorMat.emissive.copy(curTint).multiplyScalar(0.32 * tintAmt * (E.tint === "gold" || E.tint === "yellow" ? 0 : 1));   // a soft glow on the glass: red when angry, a blush when embarrassed
    starsEl.hidden = !dizzy; zzzEl.hidden = expr !== "sleepy"; qEl.hidden = expr !== "confused"; exEl.hidden = expr !== "surprised" && expr !== "bonked";
    sweatEl.hidden = expr !== "embarrassed";

    // jokes: finish if the voice never reports the end; tell one now and then on its own
    if (!jk && !gesture && !dance && !action && !talking && !chatOpen && !sleepy && autoJokes < 3 && T - lastTouch > 40 && Math.random() < dt / 25) { autoJokes++; joke(); }

    // floating bits follow the head; the shadow follows the feet
    if (headP) {
      const hs = screenOf(headP), sr = stage.getBoundingClientRect();
      fx.style.setProperty("--hx", hs.x - sr.left + "px");
      fx.style.setProperty("--hy", hs.y - sr.top + "px");
    }
    if (floor) { floor.style.transform = `translateX(calc(-50% + ${((D.shift + D.px) * w * 0.96 * stage.clientHeight / size.y).toFixed(1)}px)) scaleX(${Math.max(0.4, 1 - D.bounce * w * 4 - lastLift * 1.4)})`; floor.style.opacity = String(Math.max(0.35, 1 - lastLift * 1.8)); }

    { const gT = now(); gears.update(gearT ? Math.min(0.25, gT - gearT) : 0); gearT = gT; }   // the bonk gears, on real time
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };

  // render only while the About section is on screen and the tab is visible
  const setRun = () => {
    const on = onScreen && !document.hidden;
    if (on && !running) { running = true; clock.getDelta(); requestAnimationFrame(tick); const p = player(); if (p) p.warm(); }   // (YouTube's player gets ready now, before any press)
    else if (!on) { running = false; stopDance(); stopLoud(); }
  };
  new IntersectionObserver(([en]) => {
    onScreen = en.isIntersecting; setRun();
    if (onScreen && !greeted) { greeted = true; setTimeout(doWave, 400); lastTouch = now(); }
  }, { rootMargin: "120px" }).observe(stage);
  document.addEventListener("visibilitychange", setRun);
  renderer.render(scene, camera);
}

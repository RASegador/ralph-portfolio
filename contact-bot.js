/* =====================================================================
   A second, half-body robot above "Have a project in mind?" (Contact).
   Same model as the main robot (img/ras-robot.glb), shown from the waist up.

   - it stands in its own box, arms crossed over its chest (confident, a little intimidating)
   - its head and eyes follow the mouse, gently (the body barely turns)
   - when it comes into view it waves with both hands, then now and then does one of its other moves
     (two thumbs up, pointing over at the contact form, flexing, clapping, typing), folding its arms
     again in between; it breathes and sways a little
   - when the Contact section scrolls into view it says "Do you have a project in mind? Don't be shy!"
     (voice only, no caption), moving its mouth, head and body as it talks; once per visit to the
     section: it says it again only after you've scrolled away and come back
   - poke it: it goes red-faced and angry, says one of its lines, and turns away annoyed;
     the angry face always wins over waving and following the mouse until it calms down
   Separate from the main robot (mascot.js): it has its own scene and loads only when the
   Contact section gets close, and only renders while it's on screen.
   ===================================================================== */
import { rigRobot, shapeHand } from "./robot-rig.js";

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const glOK = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (_) { return false; } })();
const LINES = ["Stop it!", "Please don't!", "It hurts!", "I have feelings too!", "I'm gonna tell on you!", "This is why AI will someday take over the world!"];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function boot() {
  const host = document.getElementById("contactBot");
  if (!host) return;
  if (reduceMotion || !glOK) { host.classList.add("is-flat"); return; }
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    import("./vendor/three-bundle.min.js").then((THREE) => build(THREE, host)).catch((e) => console.warn("contact bot", e));
  }, { rootMargin: "700px 0px" });
  io.observe(host);
}
if (document.readyState === "complete") setTimeout(boot, 1500);
else addEventListener("load", () => setTimeout(boot, 1500), { once: true });

async function build(THREE, host) {
  const { GLTFLoader, RoomEnvironment } = THREE;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const cv = renderer.domElement;
  cv.className = "cb-canvas";
  host.appendChild(cv);

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(1.5, 3, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff3355, 2.2); rim.position.set(-2.5, 1.8, -2); scene.add(rim);
  const back = new THREE.DirectionalLight(0xbfd4ff, 1.1); back.position.set(2, 2, -3); scene.add(back);
  scene.add(new THREE.AmbientLight(0xffffff, 0.3));
  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 60);

  const gltf = await new GLTFLoader().loadAsync("img/ras-robot.glb");
  const robot = gltf.scene, rig = new THREE.Group();
  rig.add(robot); scene.add(rig);
  const N = (n) => robot.getObjectByName(n);
  const pivotFor = (node) => {
    if (!node) return null;
    const p = new THREE.Group(); p.position.copy(node.position); node.parent.add(p); node.position.set(0, 0, 0); p.add(node);
    return p;
  };
  // the arms are posed here (crossed / waving), so the clips only keep their body and head movement
  gltf.animations.forEach((a) => { a.tracks = a.tracks.filter((t) => !/^(UpperArm|Forearm|Hand|Shoulder)_/.test(t.name)); });
  const RIG = rigRobot(THREE, robot, { legStretch: 1 });            // wrists + finger joints (legs unchanged)
  const headP = pivotFor(N("Head"));
  const arm = {};
  for (const side of ["L", "R"]) {
    const elbow = pivotFor(N("Forearm_" + side)), shoulder = pivotFor(N("UpperArm_" + side)), cap = pivotFor(N("Shoulder_" + side));
    arm[side] = { shoulder, elbow, cap, hand: RIG.hands[side], g: { g: 0.6, p: 0, s: 0.1 }, wig: [0, 0, 0, 0, 0] };
  }
  const eyeL = N("Eye_L"), eyeR = N("Eye_R"), smile = N("Smile");
  const eyeBase = eyeL ? eyeL.scale.clone() : new THREE.Vector3(1, 1, 1), smileBase = smile ? smile.scale.clone() : new THREE.Vector3(1, 1, 1);
  const eyeP0 = eyeL && eyeR ? [eyeL.position.clone(), eyeR.position.clone()] : null;
  let faceMat = null, visorMat = null;
  robot.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material.name === "Glow_Face") { o.material = o.material.clone(); faceMat = o.material; }
    if (o.name === "Visor_Mesh") { o.material = o.material.clone(); visorMat = o.material; }
  });
  const faceCol = faceMat ? faceMat.emissive.clone() : new THREE.Color(0.45, 0.86, 1), faceGlow = faceMat ? faceMat.emissiveIntensity : 1;
  const RED = new THREE.Color(1, 0.08, 0.08);
  if (visorMat) { visorMat.emissive = new THREE.Color(0, 0, 0); visorMat.emissiveIntensity = 1; }

  // the built-in Idle clip (breathing, a little sway); the arms are posed below
  const mixer = new THREE.AnimationMixer(robot);
  const idleClip = gltf.animations.find((a) => a.name === "Idle");
  if (idleClip) mixer.clipAction(idleClip).play();

  /* the arm poses. Arm values: x swings forward (-), y twists the arm, z raises it sideways (left +, right -),
     e bends the elbow (-), wx/wz the wrist; g grip (0 open … 1 fist), sp finger spread */
  const CROSSED = {
    L: { x: -0.5, y: -1.0, z: 0.16, e: -2.05, wx: 0.1, wz: 0.15, g: 0.55, sp: 0.05 },   // left forearm on top
    R: { x: -0.32, y: 1.0, z: -0.16, e: -1.95, wx: 0.1, wz: -0.15, g: 0.55, sp: 0.05 },
  };
  // every pose has the same fields (th: thumb out of a fist, pt: index pointing, wg: fingers drumming)
  const DEF = { x: 0, y: 0, z: 0, e: 0, wx: 0, wz: 0, g: 0.5, sp: 0.1, th: 0, pt: 0, wg: 0 };
  const full = (P) => ({ ...DEF, ...P });
  const mirror = (P) => ({ ...P, y: -P.y, z: -P.z, wz: -P.wz });       // a left-arm pose for the right arm
  CROSSED.L = full(CROSSED.L); CROSSED.R = full(CROSSED.R);
  const lerpPose = (a, b, f) => { const o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * f; return o; };
  // waving: upper arm out to the side, forearm up (the twist turns the elbow's bend upward), hand open, waving at the elbow and wrist
  const wavePose = (t) => full({ x: -0.3, y: 1.45, z: 0.42, e: -2.05 + 0.25 * Math.sin(t * 9), wz: 0.3 * Math.sin(t * 9 + 1.2), g: 0.03, sp: 0.75 });

  /* its moves: f(t) gives both arms (left pose, right pose) and, if it likes, a head turn (hp, hy, hr) */
  const MOVES = {
    // both hands up, waving (a touch out of step, like a real person)
    wave: { len: 3.4, face: "happy", f: (t) => ({ L: wavePose(t), R: mirror(wavePose(t + 0.35)) }) },
    // two thumbs up, with a little pump and a nod
    thumbs: { len: 2.8, face: "happy", f: (t) => {
      const b = Math.max(0, Math.sin(t * 7)) * 0.1;
      const P = full({ x: -0.6 - b, y: 0.5, z: 0.3, e: -1.9 - b, wx: 0, wz: 0.45, g: 1, sp: 0, th: 1 });
      return { L: P, R: mirror(P), hp: Math.sin(t * 7) * 0.05 };
    } },
    // points across to the contact form ("over there!") and looks that way, the other arm stays folded
    point: { len: 2.8, face: "happy", f: (t) => {
      const jab = Math.max(0, Math.sin(t * 5.5)) * 0.1;
      return { L: full({ x: -1.0 - jab, y: 0, z: 0.42, e: -0.3, g: 1, sp: 0, pt: 1 }), R: CROSSED.R, hy: 0.3, hr: -0.05 };
    } },
    // makes a muscle with both arms
    flex: { len: 2.8, face: "happy", f: (t) => {
      const pump = Math.sin(t * 6) * 0.12;
      const P = full({ x: -0.1, y: 1.45, z: 0.62, e: -2.15 + pump, wx: 0.2, wz: -0.2, g: 1, sp: 0 });
      return { L: P, R: mirror(P), hp: -0.06 };
    } },
    // claps in front of its chest
    clap: { len: 2.6, face: "happy", f: (t) => {
      const c = 0.5 + 0.5 * Math.sin(t * 13);                         // 0 hands apart … 1 together
      const P = full({ x: -0.62, y: -0.42 - c * 0.22, z: 0.05, e: -1.5, wx: 0, wz: 0.35, g: 0.05, sp: 0.15 });
      return { L: P, R: mirror(P) };
    } },
    // types on an invisible keyboard, very busy
    type: { len: 3.0, face: null, f: (t) => {
      const P = full({ x: -0.42, y: -0.18, z: 0.08, e: -1.35, wx: -0.35, wz: 0.1, g: 0.25, sp: 0.2, wg: 1 });
      return { L: P, R: mirror(P), hp: 0.18, hy: Math.sin(t * 1.4) * 0.12 };
    } },
  };
  const OTHERS = Object.keys(MOVES).filter((k) => k !== "wave");
  const eu = new THREE.Euler(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  function setArm(side, P) {
    const A = arm[side];
    if (!A.shoulder) return;
    A.shoulder.quaternion.setFromEuler(eu.set(P.x, P.y, P.z, "XZY"));      // twist, then raise, then swing
    A.elbow.rotation.set(Math.max(-2.4, Math.min(0.05, P.e)), 0, 0);
    if (A.cap) { const q = A.shoulder.quaternion; A.cap.quaternion.identity().slerp(qa.copy(q).multiply(qb.set(0, q.y, 0, q.w).normalize().invert()), 0.42); }
    if (A.hand) {
      A.hand.wrist.rotation.set(P.wx, 0, P.wz);
      A.g.g += (P.g - A.g.g) * 0.2; A.g.s += (P.sp - A.g.s) * 0.2; A.g.p += (P.pt - A.g.p) * 0.2;
      // the thumb sticks out of the fist for a thumbs up; the fingers drum when it types
      const T = performance.now() / 1000;
      for (let i = 0; i < 5; i++) A.wig[i] = i === 0 ? -P.th * A.g.g * 0.85 : P.wg * 0.35 * Math.sin(T * 16 + i * 1.7 + (side === "R" ? 0.8 : 0));
      shapeHand(THREE, A.hand, A.g.g, A.g.p, A.g.s, A.wig);
    }
  }

  // framing: from the waist up (the lower half is below the frame, fading out)
  robot.updateWorldMatrix(true, true);
  const all = new THREE.Box3().setFromObject(robot);
  const waistObj = N("Abdomen") || N("Pelvis");
  const waist = waistObj ? new THREE.Box3().setFromObject(waistObj).getCenter(new THREE.Vector3()).y : all.min.y + (all.max.y - all.min.y) * 0.45;
  const top = all.max.y + 0.03, cx = (all.min.x + all.max.x) / 2, cz = (all.min.z + all.max.z) / 2;
  // half the width to keep in view: the arms at rest, or the raised waving hand (which reaches further out), plus a margin
  const halfW = Math.max(all.max.x - cx, cx - all.min.x, 0.8) * 1.06;
  const resize = () => {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const spanY = (top + 0.08 - waist) / 0.92;                  // a little room above the beret for the waving hand
    const spanX = (halfW * 2 + 0.12) / (w / h);                 // and both arms inside the width
    const span = Math.max(spanY, spanX);
    const dist = span / 2 / Math.tan((camera.fov * Math.PI) / 360);
    const midY = top + 0.08 - span * 0.5 - span * 0.04;
    camera.position.set(cx, midY + 0.04, cz + dist);
    camera.lookAt(cx, midY, cz);
    camera.updateProjectionMatrix();
  };
  resize();
  new ResizeObserver(resize).observe(host);
  host.classList.add("is-3d");

  /* ---------- state ---------- */
  const now = () => performance.now() / 1000;
  const pointer = { x: innerWidth / 2, y: innerHeight / 2, t: -9 };
  addEventListener("pointermove", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = now(); }, { passive: true });
  let face = "neutral", faceUntil = 0;
  function setFace(name, secs) { if (face === "angry" && name !== "angry" && now() < faceUntil) return; face = name; faceUntil = now() + secs; }
  const F = {
    neutral: { eX: 1, eY: 1, tilt: 0, mx: 1, my: 1, tint: 0 },
    happy: { eX: 1.05, eY: 0.8, tilt: 0, mx: 1.2, my: 1.35, tint: 0 },
    angry: { eX: 1, eY: 0.8, tilt: 0.55, mx: 0.85, my: -0.9, tint: 1 },
  };
  const cur = { ...F.neutral };
  let angryAt = -9, nextMove = now() + 2.5 + Math.random() * 2, blinkAt = now() + 2, yaw = 0, pitch = 0, roll = 0, eyeX = 0, eyeY = 0;
  let lastLine = "";
  // the routine: a two-hand wave first, then the other moves in a shuffled order, then a wave again …
  let move = null, moveName = "", moveAt = -9, moveW = 0, queue = ["wave"];
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const startMove = (name) => {
    move = MOVES[name]; moveName = name; moveAt = now();
    if (move.face) setFace(move.face, move.len);
  };
  const nextName = () => {
    if (!queue.length) {
      queue = shuffle(OTHERS.slice());
      if (queue[0] === moveName) queue.push(queue.shift());          // never the same move twice in a row
      queue.push("wave");
    }
    return queue.shift();
  };

  // poke: click/tap on the robot itself
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const onRobot = (x, y) => {
    const r = cv.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObject(robot, true).length > 0;
  };
  host.addEventListener("pointermove", (e) => { host.classList.toggle("is-hover", onRobot(e.clientX, e.clientY)); });
  host.addEventListener("pointerdown", (e) => {
    if (!onRobot(e.clientX, e.clientY)) return;
    angryAt = now();
    face = "angry"; faceUntil = now() + 2.6;                  // the angry face wins until it calms down
    move = null;                                               // whatever it was doing stops; the arms fold back
    nextMove = now() + 5 + Math.random() * 4;
    let line = LINES[(Math.random() * LINES.length) | 0];
    if (line === lastLine) line = LINES[(LINES.indexOf(line) + 1) % LINES.length];
    lastLine = line;
    if (window.RASBot && window.RASBot.say) window.RASBot.say(line, { pitch: 1.4, rate: 1.12 });
  });
  host.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const r = cv.getBoundingClientRect(); host.dispatchEvent(new PointerEvent("pointerdown", { clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.3 })); } });

  /* ---------- the spoken greeting when the Contact section comes into view ---------- */
  const GREETING = "Do you have a project in mind? Don't be shy!";
  // (the Questions & Contact section is tall, so it listens to the robot's own corner of it)
  const section = host.closest(".contact-info") || host;
  let armed = true, greetTimer = 0, mine = false, talking = false, talkW = 0;
  let pending = 0;                                                  // asked to speak, waiting for the voice to start
  addEventListener("rasbot:speaking", (e) => {
    const on = !!(e.detail && e.detail.on);
    if (on && mine) { talking = true; pending = 0; }
    if (!on) {
      if (pending) armed = true;                                    // the browser didn't let it speak (no click yet): try again next visit
      talking = false; mine = false; pending = 0;
    } else if (!mine) talking = false;                              // someone else is speaking (the chat): don't lip-sync it
  });
  setInterval(() => { if (pending && now() - pending > 2.5) { pending = 0; mine = false; armed = true; } }, 1000);
  function greet() {
    if (!window.RASBot || !window.RASBot.say) return;
    if (face === "angry" && now() < faceUntil) return;
    mine = true;
    const heard = window.RASBot.say(GREETING, { pitch: 1.3, rate: 1.02 });
    if (!heard) { mine = false; return; }                           // voice muted or not available: stay quiet
    armed = false; pending = now();
    setFace("happy", 3.5);
    queue = queue.filter((n) => n !== "wave");
    if (!move || moveName !== "wave") startMove("wave");          // it waves with both hands as it says hello
    nextMove = now() + MOVES.wave.len + 2;
  }
  new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { if (armed) { clearTimeout(greetTimer); greetTimer = setTimeout(greet, 700); } }
    else { clearTimeout(greetTimer); armed = true; }                // left the section: it may greet again next time
  }), { threshold: 0.5 }).observe(section);

  /* ---------- loop (only while on screen) ---------- */
  const clock = new THREE.Clock();
  const hv = new THREE.Vector3();
  let running = false;
  const tick = () => {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05), T = now();
    mixer.update(dt);
    const angry = face === "angry" && T < faceUntil;
    if (T > faceUntil && face !== "neutral") face = "neutral";

    // the routine (never while angry): unfold the arms, do the move, fold them again, rest a little
    if (!angry && !move && T > nextMove) startMove(nextName());
    const mt = T - moveAt;
    if (move && mt > move.len) { move = null; nextMove = T + 2.2 + Math.random() * 2.5; }
    const moveTarget = move ? (mt < move.len - 0.55 ? 1 : 0) : 0;
    moveW += (moveTarget - moveW) * Math.min(1, dt * 5.5);
    const mv = move ? move.f(mt) : (moveW > 0.001 && moveName ? MOVES[moveName].f(mt) : null);
    const at0 = T - angryAt, jolt = at0 < 0.45 ? Math.sin(at0 / 0.45 * Math.PI) : 0;
    // angry: the arms clamp tighter across the chest with a quick jolt
    const tight = (face === "angry" && T < faceUntil ? 0.12 : 0) + jolt * 0.12;
    const cl = { ...CROSSED.L, e: CROSSED.L.e - tight, x: CROSSED.L.x - tight * 0.5 }, cr = { ...CROSSED.R, e: CROSSED.R.e - tight, x: CROSSED.R.x - tight * 0.5 };
    const breathe = Math.sin(T * 1.6) * 0.02;
    cl.x += breathe; cr.x += breathe;
    const armBob = talkW * Math.sin(T * 4.4) * 0.05; cl.x += armBob; cr.x += armBob * 0.8;   // the crossed arms bob as it talks
    const mw = mv ? ease(clamp(moveW, 0, 1)) : 0;
    setArm("L", mw > 0.001 ? lerpPose(cl, mv.L, mw) : cl);
    setArm("R", mw > 0.001 ? lerpPose(cr, mv.R, mw) : cr);

    // where the pointer is, relative to the head on screen
    headP.getWorldPosition(hv); hv.project(camera);
    const r = cv.getBoundingClientRect();
    const hx = r.left + (hv.x + 1) / 2 * r.width, hy = r.top + (1 - hv.y) / 2 * r.height;
    const recent = T - pointer.t < 6;
    let ty = recent ? clamp((pointer.x - hx) / 650, -1, 1) * 0.55 : Math.sin(T * 0.3) * 0.2;
    let tp = recent ? clamp((pointer.y - hy) / 450, -1, 1) * 0.32 : Math.sin(T * 0.23) * 0.05;
    // annoyed: it turns its head away from you and gives a little shake
    const at = T - angryAt;
    if (angry) { ty = -Math.sign(ty || 1) * 0.35 + (at < 0.6 ? Math.sin(at * 30) * 0.08 * (1 - at / 0.6) : 0); tp = 0.08; }
    const k = Math.min(1, dt * (angry ? 9 : 4.5));            // smooth, no jitter
    yaw += (ty - yaw) * k; pitch += (tp - pitch) * k; roll += (-yaw * 0.25 - roll) * k;
    const recoil = at < 0.5 ? Math.sin(at / 0.5 * Math.PI) * 0.1 : 0;
    talkW += ((talking ? 1 : 0) - talkW) * Math.min(1, dt * 6);
    // talking: little nods and tilts of the head, a gentle sway of the body
    const tNod = (Math.sin(T * 5.2) * 0.045 + Math.sin(T * 2.3) * 0.02) * talkW, tTilt = Math.sin(T * 2.9) * 0.05 * talkW;
    const mh = mv && !angry ? mw : 0;                               // the move's own head turn, if it has one
    headP.rotation.set(pitch - recoil * 0.6 + tNod + (mv && mv.hp || 0) * mh, yaw + (mv && mv.hy || 0) * mh,
      roll + tTilt + (angry ? Math.sin(T * 3) * 0.02 : 0) + (mv && mv.hr || 0) * mh, "YXZ");
    rig.rotation.y = yaw * 0.12 + Math.sin(T * 1.7) * 0.035 * talkW;   // the body follows only a touch
    rig.rotation.z = Math.sin(T * 2.2) * 0.012 * talkW;
    rig.position.z = -recoil * 0.25;
    rig.position.y = Math.sin(T * 1.3) * 0.004;

    // eyes: look toward the pointer, blink now and then
    eyeX += ((angry ? -Math.sign(yaw) * 0.006 : clamp(yaw / 0.55, -1, 1) * 0.012) - eyeX) * k;
    eyeY += ((angry ? 0 : -clamp(pitch / 0.32, -1, 1) * 0.008) - eyeY) * k;
    if (T > blinkAt) blinkAt = T + 2.4 + Math.random() * 3.5;
    const blink = blinkAt - T < 0.12 ? 0.12 : 1;
    const E = F[face] || F.neutral, kf = Math.min(1, dt * 8);
    for (const key in cur) cur[key] += (E[key] - cur[key]) * kf;
    if (eyeL && eyeR && eyeP0) {
      eyeL.scale.set(eyeBase.x * cur.eX, eyeBase.y * cur.eY * blink, eyeBase.z);
      eyeR.scale.set(eyeBase.x * cur.eX, eyeBase.y * cur.eY * blink, eyeBase.z);
      eyeL.position.set(eyeP0[0].x + eyeX, eyeP0[0].y + eyeY, eyeP0[0].z);
      eyeR.position.set(eyeP0[1].x + eyeX, eyeP0[1].y + eyeY, eyeP0[1].z);
      eyeL.rotation.z = cur.tilt; eyeR.rotation.z = -cur.tilt;
    }
    const mouth = talkW > 0.01 ? 1 - talkW + talkW * (0.45 + 0.85 * Math.abs(Math.sin(T * 13) * Math.sin(T * 4.7 + 1))) : 1;   // opens and closes while it talks
    if (smile) smile.scale.set(smileBase.x * cur.mx * (1 + 0.12 * talkW), smileBase.y * cur.my * mouth, smileBase.z);
    if (faceMat) { faceMat.emissive.copy(faceCol).lerp(RED, cur.tint); faceMat.emissiveIntensity = faceGlow * (1 - 0.1 * cur.tint); }
    if (visorMat) visorMat.emissive.copy(RED).multiplyScalar(0.32 * cur.tint);

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };
  new IntersectionObserver((es) => {
    const vis = es.some((e) => e.isIntersecting);
    if (vis && !running) {
      running = true; clock.getDelta();
      if (!move) { queue = ["wave", ...queue.filter((n) => n !== "wave")]; nextMove = now() + 1.2; }   // back in view: a wave first
      requestAnimationFrame(tick);
    }
    else if (!vis) running = false;
  }).observe(host);
}

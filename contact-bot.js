/* =====================================================================
   A second, half-body robot above "Have a project in mind?" (Contact).
   Same model as the main robot (img/ras-robot.glb), shown from the waist up.

   - its head and eyes follow the mouse, gently (the body barely turns)
   - it waves now and then (at random), and breathes and sways a little in between
   - poke it: it goes red-faced and angry, says one of its lines, and turns away annoyed;
     the angry face always wins over waving and following the mouse until it calms down
   Separate from the main robot (mascot.js): it has its own scene and loads only when the
   Contact section gets close, and only renders while it's on screen.
   ===================================================================== */
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const glOK = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (_) { return false; } })();
const LINES = ["Stop it!", "Please don't!", "It hurts!", "I have feelings too!", "I'm gonna tell on you!", "This is why AI will someday take over the world!"];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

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
  const headP = pivotFor(N("Head"));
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

  // the built-in clips: Idle (breathing, little arm sway) and Wave
  const mixer = new THREE.AnimationMixer(robot);
  const clip = (n) => gltf.animations.find((a) => a.name === n);
  const idle = clip("Idle") && mixer.clipAction(clip("Idle")), wave = clip("Wave") && mixer.clipAction(clip("Wave"));
  if (idle) idle.play();
  if (wave) wave.setLoop(THREE.LoopOnce, 1);
  let waving = false;
  const doWave = () => {
    if (!wave || waving) return;
    waving = true; wave.reset().setEffectiveWeight(1).fadeIn(0.3).play(); if (idle) idle.fadeOut(0.3);
    setFace("happy", 3);
  };
  mixer.addEventListener("finished", (e) => { if (e.action !== wave) return; waving = false; wave.fadeOut(0.4); if (idle) idle.reset().fadeIn(0.4).play(); });

  // framing: from the waist up (the lower half is below the frame, fading out)
  robot.updateWorldMatrix(true, true);
  const all = new THREE.Box3().setFromObject(robot);
  const waistObj = N("Abdomen") || N("Pelvis");
  const waist = waistObj ? new THREE.Box3().setFromObject(waistObj).getCenter(new THREE.Vector3()).y : all.min.y + (all.max.y - all.min.y) * 0.45;
  const top = all.max.y + 0.03, cx = (all.min.x + all.max.x) / 2, cz = (all.min.z + all.max.z) / 2;
  const resize = () => {
    const w = cv.clientWidth, h = cv.clientHeight;          // the canvas is wider than its box, so a waving arm never gets cut off
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const span = (top - waist) / 0.94;                         // the robot from waist to beret fills the height
    const dist = span / 2 / Math.tan((camera.fov * Math.PI) / 360);
    const midY = top - span / 2 + span * 0.03;
    camera.position.set(cx, midY + 0.05, cz + dist);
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
  let angryAt = -9, nextWave = now() + 2.5 + Math.random() * 3, blinkAt = now() + 2, yaw = 0, pitch = 0, roll = 0, eyeX = 0, eyeY = 0;
  let lastLine = "";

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
    if (waving && wave) { wave.fadeOut(0.15); waving = false; if (idle) idle.reset().fadeIn(0.2).play(); }
    nextWave = now() + 5 + Math.random() * 4;
    let line = LINES[(Math.random() * LINES.length) | 0];
    if (line === lastLine) line = LINES[(LINES.indexOf(line) + 1) % LINES.length];
    lastLine = line;
    if (window.RASBot && window.RASBot.say) window.RASBot.say(line, { pitch: 1.4, rate: 1.12 });
  });
  host.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const r = cv.getBoundingClientRect(); host.dispatchEvent(new PointerEvent("pointerdown", { clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.3 })); } });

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

    // an occasional wave (never while angry)
    if (!angry && !waving && T > nextWave) { doWave(); nextWave = T + 7 + Math.random() * 9; }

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
    headP.rotation.set(pitch - recoil * 0.6, yaw, roll + (angry ? Math.sin(T * 3) * 0.02 : 0), "YXZ");
    rig.rotation.y = yaw * 0.12;                               // the body follows only a touch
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
    if (smile) smile.scale.set(smileBase.x * cur.mx, smileBase.y * cur.my, smileBase.z);
    if (faceMat) { faceMat.emissive.copy(faceCol).lerp(RED, cur.tint); faceMat.emissiveIntensity = faceGlow * (1 - 0.1 * cur.tint); }
    if (visorMat) visorMat.emissive.copy(RED).multiplyScalar(0.32 * cur.tint);

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };
  new IntersectionObserver((es) => {
    const vis = es.some((e) => e.isIntersecting);
    if (vis && !running) { running = true; clock.getDelta(); nextWave = Math.min(nextWave, now() + 1.2); requestAnimationFrame(tick); }
    else if (!vis) running = false;
  }).observe(host);
}

/* =====================================================================
   The 3D robot assistant (img/ras-robot.glb), in the About section.
   - idles, blinks and follows the mouse with its head
   - waves when you hover, and when the chat opens
   - talks (mouth, nods, glow) while the assistant's voice is speaking
   - click / Enter opens the chat
   Loads after the page, only where WebGL works and motion isn't reduced;
   otherwise the flat robot button from chatbot.js stays.
   ===================================================================== */
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const okGL = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (_) { return false; } })();

function start() {
  if (!document.getElementById("aboutBot")) return;
  wireButtons();
  if (reduce || !okGL) return;      // the flat robot picture stays
  import("./vendor/three-bundle.min.js").then(build).catch((e) => console.warn("mascot", e));
}
if (document.readyState === "complete") setTimeout(start, 1200);
else addEventListener("load", () => setTimeout(start, 1200), { once: true });

/* the questions and the button next to the robot open the chat (works without 3D too) */
function wireButtons() {
  const ab = document.getElementById("aboutBot");
  ab.querySelectorAll(".ab-qs button").forEach((b) => b.addEventListener("click", () => { if (window.RASBot) { window.RASBot.open(); window.RASBot.send(b.textContent); } }));
  const op = ab.querySelector(".ab-open");
  if (op) op.addEventListener("click", () => window.RASBot && window.RASBot.open());
  const st = ab.querySelector(".ab-stage");
  st.addEventListener("click", () => window.RASBot && window.RASBot.open());
  st.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); window.RASBot && window.RASBot.open(); } });
  addEventListener("rasbot:speaking", (e) => ab.classList.toggle("is-talking", !!e.detail.on));
}

async function build(THREE) {
  const { GLTFLoader, RoomEnvironment } = THREE;
  const about = document.getElementById("aboutBot");
  const box = about.querySelector(".ab-stage");
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  box.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(1.5, 3, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff3355, 2.2); rim.position.set(-2.5, 1.8, -2); scene.add(rim);   // crimson edge light, like the site
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);

  /* ---------- model ---------- */
  const gltf = await new GLTFLoader().loadAsync("img/ras-robot.glb");
  const robot = gltf.scene;
  scene.add(robot);
  const N = (n) => robot.getObjectByName(n);
  const head = N("Head"), smile = N("Smile");
  const faceMats = new Set();
  robot.traverse((o) => { if (o.isMesh && o.material && /Glow_Face|RAS_Logo/.test(o.material.name)) faceMats.add(o.material); });
  const baseGlow = new Map([...faceMats].map((m) => [m, m.emissiveIntensity]));
  const smileBase = smile ? smile.scale.clone() : null;
  // a pivot above the head carries the "look at the mouse" turn, so it never stacks up frame after frame
  const pivot = new THREE.Group();
  if (head) { pivot.position.copy(head.position); head.parent.add(pivot); head.position.set(0, 0, 0); pivot.add(head); }

  const mixer = new THREE.AnimationMixer(robot);
  const clip = (n) => gltf.animations.find((a) => a.name === n);
  const idle = clip("Idle") && mixer.clipAction(clip("Idle"));
  const wave = clip("Wave") && mixer.clipAction(clip("Wave"));
  if (idle) idle.play();
  if (wave) { wave.setLoop(THREE.LoopOnce, 1); wave.clampWhenFinished = false; }
  let waving = false;
  const doWave = () => {
    if (!wave || waving) return;
    waving = true;
    wave.reset().setEffectiveWeight(1).fadeIn(0.25).play();
    if (idle) idle.fadeOut(0.25);
  };
  mixer.addEventListener("finished", (e) => {
    if (e.action !== wave) return;
    waving = false;
    wave.fadeOut(0.35);
    if (idle) idle.reset().fadeIn(0.35).play();
  });

  /* ---------- framing ---------- */
  const bb = new THREE.Box3().setFromObject(robot);
  const size = bb.getSize(new THREE.Vector3()), mid = bb.getCenter(new THREE.Vector3());
  const resize = () => {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fit = (Math.max(size.y * 1.12, size.x * 1.25 / camera.aspect)) / 2 / Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(mid.x, mid.y + size.y * 0.04, mid.z + fit);
    camera.lookAt(mid.x, mid.y, mid.z);
    camera.updateProjectionMatrix();
  };

  /* ---------- swap the flat picture for the live robot ---------- */
  about.classList.add("has-3d");
  resize();
  new ResizeObserver(resize).observe(box);

  /* ---------- interaction ---------- */
  const pointer = { x: 0, y: 0, active: false, t: 0 };
  addEventListener("pointermove", (e) => {
    const r = box.getBoundingClientRect();
    const hx = r.left + r.width / 2, hy = r.top + r.height * 0.22;          // roughly the head
    pointer.x = Math.max(-1, Math.min(1, (e.clientX - hx) / 700));
    pointer.y = Math.max(-1, Math.min(1, (e.clientY - hy) / 500));
    pointer.active = true; pointer.t = performance.now();
  }, { passive: true });
  box.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") doWave(); });
  box.addEventListener("click", doWave);
  let talking = false;
  addEventListener("rasbot:speaking", (e) => { talking = !!e.detail.on; });
  addEventListener("rasbot:open", (e) => { if (e.detail.on) doWave(); });

  /* ---------- loop (only while the page is visible) ---------- */
  const clock = new THREE.Clock();
  let yaw = 0, pitch = 0, nod = 0, running = true;
  const tick = () => {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    mixer.update(dt);

    // head follows the mouse, wanders a little when it's still
    const still = performance.now() - pointer.t > 4000 || !pointer.active;
    const tx = still ? Math.sin(t * 0.35) * 0.25 : pointer.x * 0.55;
    const ty = still ? Math.sin(t * 0.27) * 0.06 : pointer.y * 0.3;
    yaw += (tx - yaw) * Math.min(1, dt * 6);
    pitch += (ty - pitch) * Math.min(1, dt * 6);
    nod = talking ? Math.sin(t * 7.5) * 0.04 + Math.sin(t * 3.1) * 0.025 : nod * 0.9;
    pivot.rotation.set(pitch + nod, yaw, 0, "YXZ");

    // the mouth moves while talking (the Idle clip already blinks the eyes)
    if (smile && smileBase) {
      const open = talking ? 1 + Math.abs(Math.sin(t * 11)) * 1.1 + Math.abs(Math.sin(t * 4.3)) * 0.5 : 1;
      smile.scale.set(smileBase.x * (talking ? 0.92 : 1), smileBase.y * open, smileBase.z);
    }
    for (const [m, g] of baseGlow) m.emissiveIntensity = g * (talking ? 1.15 + Math.sin(t * 9) * 0.15 : 1);

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };
  // render only while the About section is on screen and the tab is visible
  let onScreen = false;
  const setRun = () => {
    const on = onScreen && !document.hidden;
    if (on && !running) { running = true; clock.getDelta(); requestAnimationFrame(tick); }
    else if (!on) running = false;
  };
  running = false;
  let greeted = false;
  new IntersectionObserver(([en]) => {
    onScreen = en.isIntersecting; setRun();
    if (onScreen && !greeted) { greeted = true; setTimeout(doWave, 400); }   // waves hello the first time you scroll to it
  }, { rootMargin: "100px" }).observe(box);
  document.addEventListener("visibilitychange", setRun);
  renderer.render(scene, camera);
}

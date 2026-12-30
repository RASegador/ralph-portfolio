/* Rigging for the 3D robot (img/ras-robot.glb), done when the model loads.

   The model ships each hand and leg as a few solid meshes (one per material), but every
   finger segment, knuckle, knee cap and boot is a separate piece inside those meshes.
   This splits them apart and hangs them on joints:

     legs:  hip (the Leg node) -> knee -> ankle            (thigh, shin, foot)
     hands: wrist (pivot above the Hand node) -> 5 fingers x 3 joints each
            (4 fingers + thumb, each segment bends at its own knuckle)

   It also makes the legs 30% longer by stretching the thigh and shin (the boots keep their size).
   Nothing is skinned or deformed: every piece moves rigidly with its joint, so nothing
   stretches, tears apart or changes shape when the joints bend. */

export function rigRobot(THREE, robot, opts = {}) {
  const STRETCH = opts.legStretch ?? 1.3;
  const N = (n) => robot.getObjectByName(n);
  const v3 = () => new THREE.Vector3();

  /* ---------- helpers ---------- */
  // connected pieces of a mesh (triangles that share corners; corners at the same spot count as shared)
  function pieces(geo) {
    const pos = geo.attributes.position, n = pos.count;
    const par = new Int32Array(n); for (let i = 0; i < n; i++) par[i] = i;
    const f = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    const u = (a, b) => { a = f(a); b = f(b); if (a !== b) par[b] = a; };
    const idx = geo.index ? geo.index.array : null;
    if (idx) for (let i = 0; i < idx.length; i += 3) { u(idx[i], idx[i + 1]); u(idx[i], idx[i + 2]); }
    const seen = new Map();
    for (let i = 0; i < n; i++) {
      const k = Math.round(pos.getX(i) * 2e4) + "," + Math.round(pos.getY(i) * 2e4) + "," + Math.round(pos.getZ(i) * 2e4);
      const j = seen.get(k); if (j === undefined) seen.set(k, i); else u(i, j);
    }
    const root = new Int32Array(n); for (let i = 0; i < n; i++) root[i] = f(i);
    return root;
  }
  // for each piece: its vertices and its centre, in the limb's space (the mesh's parent)
  function piecesInLimb(mesh) {
    mesh.updateMatrix();
    const geo = mesh.geometry, pos = geo.attributes.position, root = pieces(geo);
    const map = new Map(), p = v3();
    for (let i = 0; i < pos.count; i++) {
      let e = map.get(root[i]);
      if (!e) { e = { verts: [], c: v3(), n: 0 }; map.set(root[i], e); }
      p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrix);
      e.verts.push(i); e.c.add(p); e.n++;
    }
    for (const e of map.values()) e.c.divideScalar(e.n);
    return { root, list: [...map.values()], map };
  }
  // put the pieces of `mesh` onto joints: assign(piece) returns the joint (an Object3D) and its
  // position in the limb's space; the mesh is replaced by one mesh per joint that holds its pieces
  function distribute(mesh, info, assign, name) {
    const geo = mesh.geometry, idx = geo.index.array, root = info.root;
    const byPiece = new Map();
    info.list.forEach((e) => { const a = assign(e); byPiece.set(e, a); });
    const groups = new Map();                              // joint -> { at, tris: [] }
    const pieceOfRoot = new Map(); info.map.forEach((e, r) => pieceOfRoot.set(r, e));
    for (let i = 0; i < idx.length; i += 3) {
      const a = byPiece.get(pieceOfRoot.get(root[idx[i]]));
      let g = groups.get(a.joint); if (!g) { g = { at: a.at, tris: [] }; groups.set(a.joint, g); }
      g.tris.push(idx[i], idx[i + 1], idx[i + 2]);
    }
    groups.forEach((g, joint) => {
      const sub = new THREE.BufferGeometry();
      for (const k in geo.attributes) sub.setAttribute(k, geo.attributes[k]);
      sub.setIndex(new THREE.BufferAttribute(new Uint32Array(g.tris), 1));
      sub.computeBoundingBox(); sub.computeBoundingSphere();
      const m = new THREE.Mesh(sub, mesh.material);
      m.name = mesh.name + "_" + (joint.name || name);
      m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow;
      m.scale.copy(mesh.scale); m.quaternion.copy(mesh.quaternion);
      m.position.copy(mesh.position).sub(g.at);
      joint.add(m);
    });
    mesh.parent.remove(mesh);
  }

  /* ---------- legs: hip -> knee -> ankle, and longer ---------- */
  const KNEE_Y = -0.226, ANKLE_Y = -0.40;           // where the knee cap and the ankle sit, in the leg's space
  const legs = {};
  for (const side of ["L", "R"]) {
    const leg = N("Leg_" + side);
    if (!leg) continue;
    const meshes = leg.children.filter((c) => c.isMesh);
    const infos = meshes.map((m) => [m, piecesInLimb(m)]);
    // the knee cap gives the joint's exact x/z
    let kx = 0, kz = 0;
    infos.forEach(([m, inf]) => { if (/Black/.test(m.name)) inf.list.forEach((e) => { if (e.c.y < -0.17 && e.c.y > -0.3) { kx = e.c.x; kz = e.c.z; } }); });
    const mapY = (y) => (y >= ANKLE_Y ? y * STRETCH : ANKLE_Y * STRETCH + (y - ANKLE_Y));
    // stretch: the long white covers stretch; every other piece just moves with its spot on the leg
    infos.forEach(([m, inf]) => {
      const geo = m.geometry, pos = geo.attributes.position, out = new Float32Array(pos.count * 3);
      const M = m.matrix, Mi = M.clone().invert(), p = v3();
      const stretchy = /Shell/.test(m.name);
      inf.list.forEach((e) => {
        const dy = mapY(e.c.y) - e.c.y;
        e.verts.forEach((i) => {
          p.fromBufferAttribute(pos, i).applyMatrix4(M);
          if (stretchy) p.y = mapY(p.y); else p.y += dy;
          p.applyMatrix4(Mi);
          out[i * 3] = p.x; out[i * 3 + 1] = p.y; out[i * 3 + 2] = p.z;
        });
        e.c.y = mapY(e.c.y);
      });
      geo.setAttribute("position", new THREE.BufferAttribute(out, 3));
      geo.computeBoundingBox(); geo.computeBoundingSphere();
    });
    const kneeAt = new THREE.Vector3(kx, KNEE_Y * STRETCH, kz), ankleAt = new THREE.Vector3(kx, ANKLE_Y * STRETCH, 0);
    const knee = new THREE.Group(); knee.name = "Knee_" + side; knee.position.copy(kneeAt); leg.add(knee);
    const ankle = new THREE.Group(); ankle.name = "Ankle_" + side; ankle.position.copy(ankleAt).sub(kneeAt); knee.add(ankle);
    const thighY = -0.17 * STRETCH, shinY = -0.385 * STRETCH;
    infos.forEach(([m, inf]) => distribute(m, inf, (e) => (
      e.c.y > thighY ? { joint: leg, at: new THREE.Vector3() } :
      e.c.y > shinY ? { joint: knee, at: kneeAt } : { joint: ankle, at: ankleAt }), "Thigh"));
    legs[side] = { hip: leg, knee, ankle, L1: kneeAt.length(), L2: ankle.position.length(), sole: 0.529 - ANKLE_Y };
  }
  const lift = -ANKLE_Y * (STRETCH - 1);                  // raise the robot so the longer legs still stand on the floor
  robot.position.y += lift;

  /* ---------- hands: a wrist and 5 fingers with 3 joints each ---------- */
  // mirror a hand mesh across the hand's x = 0 plane (in the hand's space), keeping it lit and solid
  function mirrorHand(mesh) {
    mesh.updateMatrix();
    const geo = mesh.geometry.clone();                     // the two hands may share one geometry
    // the model stores points in compressed whole numbers; use plain decimals so the mirrored values fit
    for (const k of Object.keys(geo.attributes)) {
      const a = geo.attributes[k];
      if (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute) continue;
      const out = new Float32Array(a.count * a.itemSize);
      for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) out[i * a.itemSize + c] = a.getComponent ? a.getComponent(i, c) : [a.getX(i), a.getY(i), a.getZ(i), a.getW(i)][c];
      geo.setAttribute(k, new THREE.BufferAttribute(out, a.itemSize));
    }
    const M = mesh.matrix.clone(), Mi = M.clone().invert();
    const F = new THREE.Matrix4().multiplyMatrices(Mi, new THREE.Matrix4().makeScale(-1, 1, 1)).multiply(M);
    geo.applyMatrix4(F);                                   // moves the points and turns the normals
    if (geo.index) {                                       // a mirror turns triangles inside out: swap two corners back
      const a = geo.index.array;
      for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; }
      geo.index.needsUpdate = true;
    }
    if (geo.attributes.tangent) geo.deleteAttribute("tangent");
    mesh.geometry = geo;
  }
  const hands = {};
  for (const side of ["L", "R"]) {
    const hand = N("Hand_" + side);
    if (!hand) continue;
    const meshes = hand.children.filter((c) => c.isMesh);
    // the model's hands are built mirror-reversed (the thumb sits on the little-finger side), so flip
    // each hand left-to-right across its own centre line: the thumb lands next to the index finger
    meshes.forEach(mirrorHand);
    const infos = meshes.map((m) => [m, piecesInLimb(m)]);
    const blackInfo = infos.find(([m]) => /Black/.test(m.name));
    if (!blackInfo) continue;
    // knuckles: the small black joint balls (not the palm plate, not the wrist ball)
    const knuckles = blackInfo[1].list.filter((e) => e.n < 200 && e.c.length() > 0.045).map((e) => e.c.clone());
    if (knuckles.length !== 15) { console.warn("rig: hand", side, "has", knuckles.length, "knuckles"); continue; }
    const thumbK = knuckles.filter((k) => k.y > -0.13).sort((a, b) => b.y - a.y);
    const rest = knuckles.filter((k) => k.y <= -0.13);
    // fingers: group by sideways position, closest to the thumb first (index, middle, ring, little)
    const tx = thumbK[0].x;
    rest.sort((a, b) => Math.abs(a.x - tx) - Math.abs(b.x - tx));
    const fingersK = [0, 1, 2, 3].map((i) => rest.slice(i * 3, i * 3 + 3).sort((a, b) => b.y - a.y));
    const chainsK = [thumbK, ...fingersK];                // 0 thumb, 1 index, 2 middle, 3 ring, 4 little
    const palmC = new THREE.Vector3(0, -0.13, 0.015);
    const fingers = chainsK.map((ks, ci) => {
      const bones = [];
      let parent = hand, prev = new THREE.Vector3();
      ks.forEach((k, j) => {
        const b = new THREE.Group(); b.name = `Finger_${side}_${ci}_${j}`;
        b.position.copy(k).sub(prev); parent.add(b); bones.push(b);
        parent = b; prev = k;
      });
      const dir = ks[2].clone().sub(ks[0]).normalize();
      // the bending axis: fingers curl toward the palm side (+z), the thumb folds across toward the palm
      const toward = ci === 0 ? palmC.clone().sub(ks[0]).normalize() : new THREE.Vector3(0, 0, 1);
      const axis = new THREE.Vector3().crossVectors(dir, toward).normalize();
      return { bones, at: ks, axis, dir };
    });
    // which knuckle each piece hangs from: the nearest finger, then the last knuckle before it along that finger
    const assign = (e) => {
      let best = null, bd = 1e9;
      fingers.forEach((f, ci) => f.at.forEach((k) => { const d = k.distanceTo(e.c); if (d < bd) { bd = d; best = ci; } }));
      if (bd > 0.045) return { joint: hand, at: new THREE.Vector3() };       // the palm, the wrist ball
      const f = fingers[best], t = (p) => p.clone().sub(f.at[0]).dot(f.dir);
      let j = 0; const tc = t(e.c);
      for (let q = 0; q < 3; q++) if (t(f.at[q]) <= tc + 0.004) j = q;
      return { joint: f.bones[j], at: f.at[j] };
    };
    infos.forEach(([m, inf]) => distribute(m, inf, assign, "Palm"));
    // the wrist: a pivot above the Hand node (the clips also turn the hand, so add on top)
    const wrist = new THREE.Group(); wrist.name = "Wrist_" + side;
    wrist.position.copy(hand.position); hand.parent.add(wrist); hand.position.set(0, 0, 0); wrist.add(hand);
    hands[side] = { wrist, hand, fingers, mirror: side === "R" };
  }

  return { legs, hands, lift };
}

/* Shape a hand.
   grip: 0 open … 1 fist · point: 0 … 1 straightens the index finger · spread: fingers fan out
   wiggle: per-finger extra curl (array of 5) for playful moves */
const FINGER_CURL = [0.95, 1.2, 0.95];
const THUMB_CURL = [0.55, 0.5, 0.6];
export function shapeHand(THREE, h, grip, point = 0, spread = 0, wiggle = null) {
  if (!h) return;
  const q = shapeHand.q || (shapeHand.q = new THREE.Quaternion()), q2 = shapeHand.q2 || (shapeHand.q2 = new THREE.Quaternion());
  const n = shapeHand.n || (shapeHand.n = new THREE.Vector3(0, 0, 1));
  h.fingers.forEach((f, ci) => {
    let c = ci === 0 ? grip * 0.85 : grip;
    if (ci === 1) c = c * (1 - point);
    if (wiggle) c += wiggle[ci];
    c = Math.max(-0.12, Math.min(1.1, c));                // joint limits: a hint of stretch back, never bent backwards
    const fan = ci === 0 ? 0 : (ci - 2.5) * 0.11 * spread * (1 - grip * 0.8);
    const curls = ci === 0 ? THUMB_CURL : FINGER_CURL;
    f.bones.forEach((b, j) => {
      q.setFromAxisAngle(f.axis, curls[j] * c);
      if (j === 0) { q2.setFromAxisAngle(n, fan * (h.mirror ? 1 : -1)); q.premultiply(q2); }   // (hands are mirrored in the rig)
      b.quaternion.copy(q);
    });
  });
}

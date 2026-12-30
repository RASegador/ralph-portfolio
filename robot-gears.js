/* Shao Shao's "bonk" gears: a few small spinning gears pop out of the head, fly outward, then shrink away.
   A fixed pool (no garbage, never a pile-up); everything is plain Three.js meshes in the robot's own space. */

const POOL = 12, PER_BONK = 5, LIFE = 0.9;

// one gear: a toothed outline with a hole, extruded thin
function gearGeometry(THREE, r, teeth) {
  const s = new THREE.Shape(), inner = r * 0.78, n = teeth * 2;
  for (let i = 0; i <= n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2, tooth = Math.floor(i / 2) % 2 === 0;
    const rr = tooth ? r : inner;
    if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.3, 0, Math.PI * 2, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: r * 0.32, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, 0, -r * 0.16);
  return g;
}

export function createGears(THREE, parent) {
  const mats = [
    new THREE.MeshStandardMaterial({ color: 0xd9dde3, metalness: 0.85, roughness: 0.3 }),   // steel
    new THREE.MeshStandardMaterial({ color: 0xc8963e, metalness: 0.9, roughness: 0.35 }),   // brass
    new THREE.MeshStandardMaterial({ color: 0xd42a4a, metalness: 0.5, roughness: 0.4 }),    // the robot's red
  ];
  const geos = [gearGeometry(THREE, 0.055, 8), gearGeometry(THREE, 0.075, 10), gearGeometry(THREE, 0.045, 7)];
  const gears = [];
  for (let i = 0; i < POOL; i++) {
    const m = new THREE.Mesh(geos[i % 3], mats[i % 3]);
    m.visible = false; m.frustumCulled = false;
    parent.add(m);
    gears.push({ m, v: new THREE.Vector3(), spin: new THREE.Vector3(), age: LIFE, from: new THREE.Vector3() });
  }
  let next = 0;
  return {
    // pop a few gears out of `at` (the top of the head, in parent space)
    burst(at) {
      for (let k = 0; k < PER_BONK; k++) {
        const g = gears[next]; next = (next + 1) % POOL;
        const a = (k / PER_BONK) * Math.PI * 2 + Math.random() * 0.8, out = 0.9 + Math.random() * 0.5;
        g.from.copy(at);
        g.m.position.copy(at);
        g.v.set(Math.cos(a) * out, 1.6 + Math.random() * 0.8, Math.sin(a) * out * 0.6 + 0.25);   // outward and up, a little toward the viewer
        g.spin.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() < 0.5 ? -1 : 1) * (12 + Math.random() * 8));
        g.m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        g.age = 0; g.m.visible = true; g.m.scale.setScalar(0.01);
      }
    },
    update(dt) {
      for (const g of gears) {
        if (g.age >= LIFE) continue;
        g.age += dt;
        if (g.age >= LIFE) { g.m.visible = false; continue; }
        g.v.y -= 4.2 * dt;                                       // a little gravity
        g.m.position.addScaledVector(g.v, dt);
        g.m.rotation.x += g.spin.x * dt; g.m.rotation.y += g.spin.y * dt; g.m.rotation.z += g.spin.z * dt;
        const f = g.age / LIFE;                                   // pop in fast, shrink away at the end
        g.m.scale.setScalar(Math.min(1, f / 0.12) * (f > 0.65 ? 1 - (f - 0.65) / 0.35 : 1));
      }
    },
    // (tests) how many are flying, how far on average from where they started, how fast they spin
    active: () => gears.filter((g) => g.age < LIFE).length,
    visible: () => gears.filter((g) => g.m.visible).length,
    spread: () => { const a = gears.filter((g) => g.age < LIFE); return a.length ? a.reduce((s, g) => s + g.m.position.distanceTo(g.from), 0) / a.length : 0; },
    spin: () => { const a = gears.filter((g) => g.age < LIFE); return a.length ? Math.max(...a.map((g) => Math.abs(g.spin.z))) : 0; },
  };
}

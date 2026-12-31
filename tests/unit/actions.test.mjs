import { test } from "node:test";
import assert from "node:assert/strict";
import { POSE0, clampPose, poseDelta } from "../../robot-pose.js";
import { twerkPose, flexPose, flexPoseName, levitatePose, ACTION_SPECS } from "../../robot-actions.js";

const near = (a, b, eps) => Math.abs(a - b) < eps;
const range = (a, b, step) => { const o = []; for (let x = a; x <= b + 1e-9; x += step) o.push(x); return o; };

test("twerk turns away from the viewer", () => {
  assert.equal(twerkPose(0, null).spin, 0);
  assert.ok(near(twerkPose(1.2, null).spin, Math.PI, 1e-6));
});

test("twerk bends over with both hands on the knees", () => {
  const p = twerkPose(1.5, null);
  assert.equal(p.pinL, 1); assert.equal(p.pinR, 1);
  assert.ok(p.cX > 0.55, `cX ${p.cX}`); assert.ok(p.dip > 0.35, `dip ${p.dip}`);   // bent well over (Ralph: "bend the back more")
});

test("twerk hips bump on the beat", () => {
  const beat = (t) => t * 2;
  const ts = range(1.5, 3.5, 1 / 240), bs = ts.map((t) => twerkPose(t, null, beat).bounce);
  assert.ok(Math.max(...bs) - Math.min(...bs) >= 0.04, "bounce range");
  // local maxima of bounce fall on whole beats
  let peaks = 0;
  for (let i = 1; i < bs.length - 1; i++) if (bs[i] > bs[i - 1] && bs[i] >= bs[i + 1] && bs[i] > Math.max(...bs) * 0.8) {
    const b = beat(ts[i]); assert.ok(Math.abs(b - Math.round(b)) <= 0.05, `peak at beat ${b}`); peaks++;
  }
  assert.ok(peaks >= 3, `peaks ${peaks}`);
});

test("twerk returns to the front when stopped", () => {
  const p = twerkPose(5, ACTION_SPECS.twerk.endLen);
  for (const k in POSE0) if (k !== "spin") assert.ok(near(p[k], POSE0[k], 1e-6), `${k} ${p[k]}`);
  const m = ((p.spin % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  assert.ok(m < 1e-6 || 2 * Math.PI - m < 1e-6, `spin ${p.spin}`);
});

test("flex cycles through all five poses", () => {
  const names = [0, 1, 2, 3, 4].map((k) => flexPoseName(1.3 + 2 * k));
  assert.deepEqual(names, ["doubleBiceps", "sideChest", "oneArmBicep", "mostMuscular", "alternating"]);
  assert.equal(flexPoseName(11.3), "doubleBiceps");
});

test("flex poses have their shapes", () => {
  // hands placed by IK (body space): fists up beside the head, elbows out
  const db = flexPose(1.3, null);
  assert.ok(db.hL === 1 && db.hR === 1 && db.hLy > 1.35 && db.hRy > 1.35 && db.hLx > 0.45 && db.hRx < -0.45 && db.hLp === 1 && db.gL > 0.9, "double biceps");
  // side chest: body turned, both hands clasped low in front
  const sc = flexPose(3.3, null);
  assert.ok(Math.abs(sc.cY) > 0.3 && sc.hLz > 0.2 && sc.hRz > 0.2 && Math.abs(sc.hLx - sc.hRx) < 0.15 && sc.puff > 0.7, "side chest");
  // one arm flexed up, the other hand on the hip
  const one = flexPose(5.3, null);
  assert.ok(one.hLy > 1.35 && one.hRy < 0.95 && one.hRx < -0.25, "one-arm bicep");
  // most muscular: fists together in front of the belly, shoulders up, chest out
  const mm = flexPose(7.3, null);
  assert.ok(Math.abs(mm.hLx - mm.hRx) < 0.25 && mm.hLz > 0.2 && mm.hLy < 0.95 && mm.puff > 0.5 && mm.uL > 0.1, "most muscular");
  // alternating: the two fists pump at different times
  const ts = range(8.6, 9.8, 1 / 120);
  const maxAt = (key) => ts[ts.map((t) => flexPose(t, null)[key]).reduce((bi, v, i, a) => (v > a[bi] ? i : bi), 0)];
  assert.ok(Math.abs(maxAt("hLy") - maxAt("hRy")) >= 0.25, "alternating");
});

test("flex holds each pose but keeps breathing", () => {
  for (let k = 0; k < 4; k++) {
    let moved = false;
    for (const t of range(2 * k + 0.7, 2 * k + 1.8, 0.05)) {
      const d = poseDelta(flexPose(t, null), flexPose(t + 0.1, null));
      assert.ok(d < 0.12, `pose ${k} t ${t} delta ${d}`);
      if (d > 0.005) moved = true;
    }
    assert.ok(moved, `pose ${k} frozen`);
  }
});

test("all actions stay inside the joint limits and never snap", () => {
  const fns = { twerk: twerkPose, flex: flexPose, levitate: levitatePose };
  for (const [name, f] of Object.entries(fns)) {
    const spec = ACTION_SPECS[name];
    for (const t of range(0, 20, 1 / 60)) {
      const a = f(Math.min(t, spec.len), null), b = f(Math.min(t + 1 / 60, spec.len), null);
      assert.deepEqual(clampPose(a), a, `${name} limits t ${t}`);
      assert.ok(poseDelta(a, b) < 0.25, `${name} snap t ${t}`);
    }
    for (const te of range(0, spec.endLen + 0.5, 1 / 60)) {
      const t = 6, a = f(t, te), b = f(t, te + 1 / 60);
      assert.deepEqual(clampPose(a), a, `${name} limits te ${te}`);
      assert.ok(poseDelta(a, b) < 0.25, `${name} snap te ${te}`);
    }
  }
});

test("twerk wiggles its butt side to side, twice a beat", () => {
  const beat = (s) => s * 2.2, ts = range(2, 2 + 1 / 2.2, 1 / 480);          // one beat, well into the twerk
  const roll = ts.map((t) => twerkPose(t, null, beat).roll), shift = ts.map((t) => twerkPose(t, null, beat).shift);
  assert.ok(Math.max(...roll) - Math.min(...roll) > 0.15, `roll swing ${Math.max(...roll) - Math.min(...roll)}`);
  assert.ok(Math.max(...shift) - Math.min(...shift) > 0.06, `shift swing ${Math.max(...shift) - Math.min(...shift)}`);
  let flips = 0; for (let i = 1; i < roll.length; i++) if (Math.sign(roll[i] - roll[i - 1]) !== Math.sign(roll[i - 1] - (roll[i - 2] ?? roll[i - 1])) && i > 1) flips++;
  assert.ok(flips >= 3, `only ${flips} direction changes in a beat`);
});

test("twerk goes up and down: squats lower every other beat", () => {
  const beat = (s) => s * 2.2, ts = range(2, 2 + 2 / 2.2, 1 / 240);
  const dip = ts.map((t) => twerkPose(t, null, beat).dip);
  assert.ok(Math.max(...dip) - Math.min(...dip) > 0.08, `dip swing ${Math.max(...dip) - Math.min(...dip)}`);
  for (const t of ts) { const p = twerkPose(t, null, beat); assert.deepEqual(clampPose(p), p); }   // within the joint limits
});

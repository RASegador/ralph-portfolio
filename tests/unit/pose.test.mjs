import { test } from "node:test";
import assert from "node:assert/strict";
import { P, POSE0, JOINT_LIMITS, clampPose, poseDelta, mix, accent } from "../../robot-pose.js";

test("clampPose clamps values past the joint limits", () => {
  const p = clampPose(P({ eL: -3, kL: 3 }));
  assert.equal(p.eL, JOINT_LIMITS.eL[0]);
  assert.equal(p.kL, JOINT_LIMITS.kL[1]);
});
test("clampPose leaves the rest pose alone", () => {
  assert.deepEqual(clampPose(POSE0), POSE0);
});
test("poseDelta is the largest difference over all keys", () => {
  assert.ok(Math.abs(poseDelta(P({ aLz: 0.2 }), POSE0) - 0.2) < 1e-12);
});
test("POSE0 has the new pin and puff fields at zero", () => {
  assert.equal(POSE0.pinL, 0); assert.equal(POSE0.pinR, 0); assert.equal(POSE0.puff, 0);
});

test("POSE0 has the hand-reach fields switched off", () => {
  assert.equal(POSE0.hL, 0); assert.equal(POSE0.hR, 0);
  assert.equal(clampPose({ ...POSE0, hL: 2 }).hL, 1);
});

test("blending into a hand target keeps the target point, only the weight fades", () => {
  const B = P({ hL: 1, hLx: 0.5, hLy: 1.4, hLz: 0.1 });
  const m = mix(POSE0, B, 0.3);
  assert.equal(m.hLx, 0.5); assert.equal(m.hLy, 1.4);
  assert.ok(Math.abs(m.hL - 0.3) < 1e-12);
  const back = mix(B, POSE0, 0.7);
  assert.equal(back.hLy, 1.4); assert.ok(Math.abs(back.hL - 0.3) < 1e-12);
});

test("accent hits hard just after the beat but never snaps", () => {
  assert.ok(accent(3.08) > 0.5, `accent ${accent(3.08)}`);
  for (let b = 0; b < 4; b += 0.005) assert.ok(Math.abs(accent(b + 0.005) - accent(b)) < 0.15, `snap at ${b}`);
});

test("poseDelta ignores where an unused hand target points", () => {
  assert.equal(poseDelta(P({ hL: 0, hLx: 0.5, hLy: 1.4 }), POSE0), 0);
  assert.ok(Math.abs(poseDelta(P({ hL: 0.5, hLy: 1.0 }), P({ hL: 0.5, hLy: 0.8 })) - 0.1) < 1e-9);
});

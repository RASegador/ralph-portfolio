/* Pose helpers for the robot (Shao Shao): every move is a function that returns a "pose", a flat
   object of joint values (see POSE0 for what each field does). Pure: no Three.js, no DOM. */

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ease = (t) => t * t * (3 - 2 * t);
export const go = (x) => ease(clamp(x, 0, 1));
export const pulse = (b) => Math.pow(0.5 - 0.5 * Math.cos(TAU * b), 2);             // a soft bump on every beat
// a quick accent right on the beat: rises over the first 6% of the beat (so it never snaps), then decays
export const accent = (b, sharp = 6) => { const f = b - Math.floor(b); return Math.exp(-sharp * f) * ease(Math.min(1, f / 0.06)); };
export const mix = (A, B, f) => {
  const o = {}; for (const k in A) o[k] = A[k] + ((B[k] ?? 0) - A[k]) * f;
  // a hand target that only one side uses: keep its point, so only the weight fades (no swing in from the floor)
  for (const s of ["L", "R"]) {
    const w = "h" + s, src = !A[w] && B[w] ? B : A[w] && !B[w] ? A : null;
    if (src) for (const c of ["x", "y", "z", "p"]) o[w + c] = src[w + c];
  }
  return o;
};

/* Shoulders: uL/uR lift, fL/fR roll forward · Arms: aLz/aRz raise sideways (left +, right -), aLx/aRx swing
   forward (-) and back (+), aLy/aRy twist, eL/eR bend the elbows (-) · Wrists: wLx/wRx flex, wLz/wRz tilt ·
   Hands: gL/gR grip (0 open … 1 fist), pL/pR point the index finger, sL/sR spread, wgL/wgR drum the fingers,
   pinL/pinR hold the hand on the same-side knee (0 … 1) · hL/hR reach the hand (palm) to a point (0 … 1), the point
   hLx/hLy/hLz, hRx/hRy/hRz in body space (metres: x left +, y up from the feet, z forward +), with the elbow
   pointing back (hLp/hRp 0) or out to the side (1); the arm's angles are then worked out by IK · Body: cX lean forward, cY twist, cZ side bend,
   puff chest out · Hips: shift (side step), roll · Head: hx nod, hy turn, hz tilt · Legs: lLx/lRx swing the
   thigh forward (-), kL/kR bend the knee, lLz/lRz step out (left +, right -) · dip: both knees bend and the
   body sinks · bounce / lift: rise · px: move sideways · spin: whole turn */
export const POSE0 = { px: 0, lift: 0, wgL: 0, wgR: 0, aLy: 0, aRy: 0, aLz: 0, aRz: 0, aLx: 0, aRx: 0, eL: 0, eR: 0,
  wLx: 0, wRx: 0, wLz: 0, wRz: 0, gL: 0.3, gR: 0.3, pL: 0, pR: 0, sL: 0.1, sR: 0.1,
  uL: 0, uR: 0, fL: 0, fR: 0, cX: 0, cY: 0, cZ: 0, hx: 0, hy: 0, hz: 0, shift: 0, roll: 0,
  lLx: 0, lRx: 0, kL: 0, kR: 0, lLz: 0, lRz: 0, dip: 0, bounce: 0, spin: 0, pinL: 0, pinR: 0, puff: 0,
  hL: 0, hLx: 0, hLy: 0, hLz: 0, hLp: 0, hR: 0, hRx: 0, hRy: 0, hRz: 0, hRp: 0 };
export const P = (o) => ({ ...POSE0, ...o });

/* How far each joint may go (radians, or 0…1 for hands). Positions (px, lift, bounce, shift, spin) are free.
   Every existing dance and move fits inside these. */
export const JOINT_LIMITS = {
  aLz: [-0.6, 2.55], aRz: [-3.0, 0.6], aLx: [-2.6, 1.0], aRx: [-2.6, 1.0], aLy: [-3.0, 3.0], aRy: [-3.0, 3.0],   // (the left arm's raise stops at 2.55: on this model it goes over the head past that)
  eL: [-2.5, 0.05], eR: [-2.5, 0.05], wLx: [-1.1, 1.1], wRx: [-1.1, 1.1], wLz: [-0.6, 0.6], wRz: [-0.6, 0.6],
  gL: [-0.15, 1.1], gR: [-0.15, 1.1], pL: [0, 1], pR: [0, 1], sL: [0, 1], sR: [0, 1], wgL: [0, 1], wgR: [0, 1],
  pinL: [0, 1], pinR: [0, 1], puff: [0, 1], hL: [0, 1], hR: [0, 1], hLp: [0, 1], hRp: [0, 1],
  uL: [-0.1, 0.3], uR: [-0.1, 0.3], fL: [-0.25, 0.25], fR: [-0.25, 0.25],
  cX: [-0.3, 0.7], cY: [-0.9, 0.9], cZ: [-0.3, 0.3], roll: [-0.12, 0.12],
  hx: [-0.45, 0.5], hy: [-1.2, 1.2], hz: [-0.35, 0.35],
  lLx: [-1.6, 0.6], lRx: [-1.6, 0.6], kL: [0, 2.3], kR: [0, 2.3], lLz: [-0.15, 0.5], lRz: [-0.5, 0.15], dip: [0, 0.6],
};
export function clampPose(p) {
  const o = { ...p };
  for (const k in JOINT_LIMITS) if (k in o) o[k] = clamp(o[k], JOINT_LIMITS[k][0], JOINT_LIMITS[k][1]);
  return o;
}
// the largest difference between two poses, over every field
// (a hand target's point only counts as much as the target is in use)
const TARGET = /^h([LR])([xyzp])$/;
export function poseDelta(a, b) {
  let m = 0;
  for (const k in a) {
    let d = Math.abs(a[k] - (b[k] ?? 0));
    const t = TARGET.exec(k);
    if (t) d *= Math.max(a["h" + t[1]] || 0, b["h" + t[1]] || 0);
    if (d > m) m = d;
  }
  return m;
}

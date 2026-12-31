/* The toolbar actions for the robot, as pure pose functions (see robot-pose.js for the fields).
   pose(t, te): t = seconds since the action started, te = seconds since it was stopped (null while it runs).
   Once te reaches the action's endLen the pose is back at rest (POSE0; a full turn counts as rest). */
import { TAU, go, mix, POSE0, P } from "./robot-pose.js";

export const ACTION_SPECS = {
  twerk: { len: Infinity, endLen: 1.1, face: "excited" },
  flex: { len: Infinity, endLen: 0.6, face: "smugYellow" },
  levitate: { len: 14, endLen: 1.7, face: "excited" },
};

// a smooth bump centred on every beat (0 between beats), and one centred on the half beat
const onBeat = (b, w = 0.12) => { const f = b - Math.floor(b), d = f < 0.5 ? f : f - 1; return Math.exp(-(d / w) * (d / w)); };
const offBeat = (b, w = 0.1) => onBeat(b + 0.5, w);

/* ---------- Twerk: turns its back to you, hands on its knees, hips popping on every beat ---------- */
function twerkActive(t, beat) {
  const turn = go(t / 0.6), bend = go((t - 0.5) / 0.4), b = beat(t);
  const pop = onBeat(b), counter = offBeat(b), sway = Math.sin(Math.PI * b);
  const wig = Math.sin(TAU * 2 * b);                    // the butt wiggle: side to side, twice a beat
  const ud = 0.5 - 0.5 * Math.cos(Math.PI * b);         // up and down: squatting lower every other beat
  return P({
    spin: Math.PI * turn,
    // bent over, wide stance, knees bent
    cX: (0.58 + 0.1 * pop - 0.04 * counter) * bend, dip: (0.34 + 0.12 * ud) * bend, kL: (0.1 + 0.06 * ud) * bend, kR: (0.1 + 0.06 * ud) * bend,   // (cX peaks at 0.68 of the 0.7 limit)
    lLz: 0.12 * bend, lRz: -0.12 * bend,
    // the hips: a sharp pop up on the beat, a smaller one on the "and", rocking side to side, and the butt wiggling
    // fast (the shoulders counter it so the hands stay on the knees)
    bounce: (0.045 * pop + 0.015 * counter) * bend, roll: (0.03 * sway + 0.085 * wig) * bend,
    shift: (0.012 * sway + 0.036 * wig) * bend, cZ: (-0.03 * sway - 0.06 * wig) * bend,
    // arms reach down to the knees (the hands are held there by the arm IK: pinL/pinR)
    aLx: -0.9 * bend, aRx: -0.9 * bend, aLz: 0.22 * bend, aRz: -0.22 * bend, eL: -0.35 * bend, eR: -0.35 * bend,
    gL: 0.3 + 0.4 * bend, gR: 0.3 + 0.4 * bend, pinL: bend, pinR: bend,
    // looking back over its shoulder at you, bobbing with the beat
    hy: 0.9 * bend, hx: (-0.22 + 0.06 * pop) * bend, hz: 0.1 * sway * bend,
  });
}
export function twerkPose(t, te, beat = (s) => s * 2.2) {
  const a = twerkActive(t, beat);
  if (te === null || te === undefined) return a;
  // stopped: straighten up, then turn back the way it came to face the front (ending at 0, so nothing has to unwind)
  const ts = Math.max(0, t - te), spinA = Math.PI * go(ts / 0.6);
  const o = mix(a, POSE0, go(te / 0.6));
  o.spin = spinA * (1 - go((te - 0.4) / 0.7));
  return o;
}

/* ---------- Flex: five bodybuilding poses, each struck and held, with a smug yellow face ---------- */
export const FLEX_ORDER = ["doubleBiceps", "sideChest", "oneArmBicep", "mostMuscular", "alternating"];
const SLOT = 2.0, MOVE = 0.6;
const breath = (t) => ({ puff: 0.08 * Math.sin(t * 2.2), u: 0.02 * Math.sin(t * 4.4) });
// hands are placed by IK (hL/hR: body space, metres); fists clenched, chest out, shoulders working
const fistsUp = (o = {}) => ({ hL: 1, hLx: 0.56, hLy: 1.45, hLz: 0.05, hLp: 1, hR: 1, hRx: -0.56, hRy: 1.45, hRz: 0.05, hRp: 1, gL: 1, gR: 1, ...o });
const FLEX = {
  doubleBiceps: (t) => { const br = breath(t); return P(fistsUp({
    uL: 0.12 + br.u, uR: 0.12 + br.u, puff: 0.6 + br.puff, cX: -0.05, hx: -0.1, lLz: 0.08, lRz: -0.08 })); },
  sideChest: (t) => { const br = breath(t); return P({
    cY: 0.45, hy: -0.4, hz: 0.08, hL: 1, hLx: 0.1, hLy: 0.95, hLz: 0.3, hR: 1, hRx: 0.02, hRy: 0.92, hRz: 0.34, gL: 1, gR: 0.6,
    uL: 0.1 + br.u, uR: 0.05 + br.u, puff: 0.85 + br.puff, kL: 0.25, lLx: -0.12, lLz: 0.05 }); },
  oneArmBicep: (t) => { const br = breath(t); return P({
    hL: 1, hLx: 0.56, hLy: 1.45, hLz: 0.05, hLp: 1, gL: 1, hR: 1, hRx: -0.34, hRy: 0.8, hRz: -0.02, hRp: 1, gR: 0.6,
    uL: 0.14 + br.u, puff: 0.5 + br.puff, hy: 0.3, hz: -0.1, hx: -0.08, cZ: -0.04 }); },
  mostMuscular: (t) => { const br = breath(t); return P({
    hL: 1, hLx: 0.09, hLy: 0.82, hLz: 0.3, hLp: 1, hR: 1, hRx: -0.09, hRy: 0.82, hRz: 0.3, hRp: 1, gL: 1, gR: 1,
    uL: 0.2 + br.u, uR: 0.2 + br.u, puff: 0.8 + br.puff, cX: 0.15, dip: 0.12, hx: 0.08, lLz: 0.1, lRz: -0.1 }); },
  alternating: (t) => {
    const br = breath(t), ph = TAU * t / 1.2;
    const l = Math.max(0, Math.sin(ph)), r = Math.max(0, Math.sin(ph + Math.PI));
    return P(fistsUp({ hLy: 1.32 + 0.16 * l, hRy: 1.32 + 0.16 * r, hLx: 0.58 - 0.05 * l, hRx: -0.58 + 0.05 * r,
      uL: 0.1 + 0.08 * l + br.u, uR: 0.1 + 0.08 * r + br.u, puff: 0.6 + br.puff, hy: 0.25 * (l - r), cZ: 0.04 * (r - l) }));
  },
};
export function flexPoseName(t) { return FLEX_ORDER[Math.floor((t % (SLOT * FLEX_ORDER.length)) / SLOT)]; }
function flexActive(t) {
  const k = Math.floor(t / SLOT), u = t - k * SLOT;
  const cur = FLEX[FLEX_ORDER[k % FLEX_ORDER.length]](t);
  const prev = k === 0 ? POSE0 : FLEX[FLEX_ORDER[(k - 1) % FLEX_ORDER.length]](t);
  return mix(prev, cur, go(u / MOVE));
}
export function flexPose(t, te) {
  const a = flexActive(t);
  return te === null || te === undefined ? a : mix(a, POSE0, go(te / ACTION_SPECS.flex.endLen));
}

/* ---------- Levitate: boosters fire, it rises and hovers with a gentle sway; stopped, it sinks and lands on bent knees ---------- */
export function levitatePose(t, te) {
  te = te === undefined ? null : te;
  const rise = go((t - 0.35) / 1.4), down = te === null ? 0 : go(te / 1.2);
  const touch = te === null ? 0 : (te > 1.15 ? Math.exp(-(te - 1.15) * 5) * Math.sin(Math.min(1, (te - 1.15) / 0.15) * Math.PI / 2) : 0);
  const air = rise * (1 - down), hov = Math.sin(t * 2.1);
  return P({ lift: 0.34 * air + 0.022 * hov * air, roll: 0.03 * Math.sin(t * 1.3) * air, cZ: -0.03 * Math.sin(t * 1.3) * air,
    aLz: 0.65 * air, aRz: -0.65 * air, aLx: -0.15 * air, aRx: -0.15 * air, eL: -0.25 * air, eR: -0.25 * air, gL: 0.12, gR: 0.12, sL: 0.6 * air, sR: 0.6 * air,
    lLx: -0.12 * air, lRx: 0.06 * air, kL: 0.3 * air, kR: 0.18 * air, dip: 0.3 * touch, hx: -0.12 * air + 0.06 * hov * air });
}

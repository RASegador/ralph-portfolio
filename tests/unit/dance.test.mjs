import { test } from "node:test";
import assert from "node:assert/strict";
import { clampPose, poseDelta } from "../../robot-pose.js";
import { ROUTINES, Choreographer } from "../../robot-dance.js";

export function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const range = (a, b, step) => { const o = []; for (let x = a; x <= b + 1e-9; x += step) o.push(x); return o; };
const NEW = ["sideStep", "shuffle", "bodyWave", "shoulderRoll", "handJive", "spinTurn", "freestyle"];
const OLD = ["groove", "disco", "raiseTheRoof", "jog", "floss", "twist", "showtime"];

// the phrases a choreographer plays: [start beat, routine] for the first n
function phrases(c, n) {
  const out = []; let last = null;
  for (let b = 0; out.length < n; b += 0.5) { const r = c.routineAt(b); if (r !== last) { out.push([b, r]); last = r; } }
  return out;
}

test("there are 14 routines: the 7 old dances and 7 new ones", () => {
  for (const n of [...OLD, ...NEW]) assert.equal(typeof ROUTINES[n], "function", n);
});

test("phrases change only on the bar, lasting 8 or 16 beats", () => {
  const ph = phrases(new Choreographer({ random: mulberry32(7) }), 30);
  for (let i = 0; i < ph.length; i++) {
    assert.equal(ph[i][0] % 8, 0, `phrase ${i} starts at ${ph[i][0]}`);
    if (i) assert.ok([8, 16].includes(ph[i][0] - ph[i - 1][0]), `phrase ${i - 1} lasts ${ph[i][0] - ph[i - 1][0]}`);
  }
});

test("no routine follows itself, all routines come up, intensity varies", () => {
  const c = new Choreographer({ random: mulberry32(7) });
  const ph = phrases(c, 200);
  for (let i = 1; i < 40; i++) assert.notEqual(ph[i][1], ph[i - 1][1], `phrase ${i}`);
  const seen = new Set(ph.map((p) => p[1]));
  for (const n of [...OLD, ...NEW]) assert.ok(seen.has(n), `never danced ${n}`);
  const ks = new Set(ph.slice(0, 40).map((p) => c.intensityAt(p[0] + 1).toFixed(3)));
  for (const k of ks) assert.ok(+k >= 0.7 && +k <= 1.15, `intensity ${k}`);
  assert.ok(ks.size >= 3, `only ${ks.size} intensities`);
});

test("transitions between phrases are smooth", () => {
  const c = new Choreographer({ random: mulberry32(7) });
  for (const b of range(0, 400, 0.02)) assert.ok(poseDelta(c.pose(b), c.pose(b + 0.02)) < 0.3, `jump at beat ${b}`);
});

test("every routine stays inside the joint limits", () => {
  for (const [n, f] of Object.entries(ROUTINES)) for (const k of [0.7, 1, 1.15]) for (const b of range(0, 32, 0.05)) {
    const p = f(b, k); assert.deepEqual(clampPose(p), p, `${n} k ${k} beat ${b}`);
  }
});

test("the body sits over the standing leg in the stepping routines", () => {
  for (const n of ["sideStep", "shuffle"]) for (const b of range(0, 16, 0.02)) {
    const p = ROUTINES[n](b, 1);
    if (p.lLz > 0.05) assert.ok(p.shift < 0, `${n} beat ${b}: left foot out, shift ${p.shift}`);
    if (p.lRz < -0.05) assert.ok(p.shift > 0, `${n} beat ${b}: right foot out, shift ${p.shift}`);
  }
});

test("the new routines have their signature moves", () => {
  const over = (n, key, a, b, step = 0.01) => range(a, b, step).map((x) => [x, ROUTINES[n](x, 1)[key]]);
  // spinTurn: a full turn within 16 beats
  assert.ok(over("spinTurn", "spin", 0, 16).some(([, v]) => Math.abs(v) >= 2 * Math.PI - 0.05), "spinTurn spins");
  // bodyWave: the wave rolls down from the head to the chest to the hips
  const peak = (key) => over("bodyWave", key, 0, 4).reduce((m, [x, v]) => (v > m[1] ? [x, v] : m), [0, -Infinity])[0];
  const tH = peak("hx"), tC = peak("cX"), tS = peak("shift");
  assert.ok(tC - tH >= 0.1 && tS - tC >= 0.1, `wave order ${tH} ${tC} ${tS}`);
  // shoulderRoll: one shoulder, then the other
  const sr = over("shoulderRoll", "uL", 0, 2), sr2 = over("shoulderRoll", "uR", 0, 2);
  const pL = sr.reduce((m, v) => (v[1] > m[1] ? v : m))[0], pR = sr2.reduce((m, v) => (v[1] > m[1] ? v : m))[0];
  assert.ok(Math.abs(pL - pR) >= 0.4, `shoulders roll together ${pL} ${pR}`);
  // handJive: pointing fingers and open hands
  const hj = range(0, 8, 0.05).map((x) => ROUTINES.handJive(x, 1));
  assert.ok(hj.some((p) => p.pL > 0.5 || p.pR > 0.5) && hj.some((p) => p.gL < 0.2), "handJive gestures");
  // shuffle: knees take turns every half beat
  for (const b of range(0.25, 4, 0.5)) {
    const p = ROUTINES.shuffle(b, 1), q = ROUTINES.shuffle(b + 0.5, 1);
    assert.ok(Math.sign(p.kL - p.kR) !== Math.sign(q.kL - q.kR), `shuffle beat ${b}`);
  }
});

/* Song-specific choreography: each licensed song has its own moves ("cells", 4 or 8 beats long, inspired by
   the song's well-known dance steps and performance style), a plan for each part of the song (which cells
   are danced in the intro, verses, choruses …) and a signature pose that lands on the last beat of each
   chorus. SongDance(song).pose(beat) follows the song's cue sheet (songs.js): parts start on the bar,
   every chorus repeats the same hook, cells blend into each other over the last half beat. */
import { TAU, clamp, go, pulse, mix, P, clampPose } from "./robot-pose.js";
import { ROUTINES } from "./robot-dance.js";

const up = (v) => Math.max(0, v);
const sn = Math.sin, cs = Math.cos;
const frac = (b) => b - Math.floor(b);
// a smooth bump centred on every beat, and one on the half beat
const onBeat = (b, w = 0.12) => { const f = frac(b), d = f < 0.5 ? f : f - 1; return Math.exp(-(d / w) * (d / w)); };
// hits that snap and hold: step through poses on each beat, moving only during the first `t` of the beat
const hits = (b, poses, t = 0.12) => { const i = Math.floor(b), n = poses.length; return mix(poses[(i - 1 + n) % n], poses[i % n], go(frac(b) / t)); };
// a side step: the stepping foot goes out, the body stays over the other leg
const stepOut = (s, amt = 0.15) => ({ lLz: amt * up(-s), lRz: -amt * up(s), kL: 0.25 * up(-s), kR: 0.25 * up(s), shift: 0.04 * s, roll: -0.025 * s });
// shuffle legs: knees take turns every half beat (running man)
const shuffleLegs = (b) => { const s2 = sn(TAU * b); return { kL: 0.1 + 0.9 * up(s2), kR: 0.1 + 0.9 * up(-s2), lLx: -0.6 * up(s2), lRx: -0.6 * up(-s2), bounce: 0.025 * pulse(2 * b) }; };
const cell = (len, fn) => ({ len, fn: (b, k = 1) => clampPose(fn(b, k)) });
const shared = (name, len = 4) => ({ len, fn: ROUTINES[name] });

/* ===================== Beat It — Michael Jackson =====================
   sharp and tight: the snap-walk on 2 and 4, kicks with a point, head and shoulder isolations, clenched fists */
const BEAT_IT = {
  cells: {
    snapWalk: cell(4, (b) => { const s = sn(Math.PI * b), snap = onBeat(b - 1, 0.08) * (Math.floor(b) % 2 ? 1 : 0) + onBeat(b, 0.08) * (Math.floor(b + 1) % 2 ? 0 : 0);
      const sp = onBeat(b, 0.1) * (Math.floor(b + 0.5) % 2);
      return P({ ...stepOut(s, 0.1), lLx: -0.25 * up(-s), lRx: -0.25 * up(s), aLx: -0.35 + 0.25 * s, aRx: -0.35 - 0.25 * s, aLz: 0.25, aRz: -0.25,
        eL: -1.3, eR: -1.3, gL: 0.5 + 0.5 * sp, gR: 0.5 + 0.5 * sp, uL: 0.1 * sp, uR: 0.1 * sp, hx: 0.12 * sp, hy: 0.12 * s, cY: 0.1 * s, dip: 0.1 * pulse(b) + 0.0 * snap }); }),
    kickPoint: cell(4, (b) => { const kick = Math.exp(-Math.pow((b - 1.5) / 0.35, 2)), prep = Math.exp(-Math.pow((b - 0.8) / 0.3, 2)), iso = onBeat(b - 3, 0.15) * (b > 2.5 ? 1 : 0);
      return P({ lRx: -0.95 * kick, kR: 0.4 * prep + 0.15 * kick, kL: 0.2 * kick + 0.15, dip: 0.12 + 0.1 * prep, shift: 0.03 * kick, roll: -0.02 * kick,
        aRx: -1.25 * kick - 0.3, aRz: -0.15, eR: -0.2 - 0.9 * (1 - kick), pR: clamp((kick - 0.15) * 3, 0, 1), gR: 1, wRx: -0.1,
        aLx: -0.3, aLz: 0.35, eL: -1.4, gL: 1, cX: 0.12 * kick + 0.05, cY: -0.2 * kick, hy: -0.25 * kick + 0.3 * iso, hx: 0.1 * prep, uR: 0.1 * kick, uL: 0.12 * iso }); }),
    isolate: cell(4, (b) => hits(b, [
      P({ hy: 0.4, uL: 0.18, aLz: 0.3, aRz: -0.3, aLx: -0.4, aRx: -0.4, eL: -1.4, eR: -1.4, gL: 1, gR: 1, cY: 0.15, dip: 0.08 }),
      P({ hy: 0, uL: 0, uR: 0, aLz: 0.3, aRz: -0.3, aLx: -0.4, aRx: -0.4, eL: -1.4, eR: -1.4, gL: 1, gR: 1, cX: 0.12, dip: 0.14, hx: 0.15 }),
      P({ hy: -0.4, uR: 0.18, aLz: 0.3, aRz: -0.3, aLx: -0.4, aRx: -0.4, eL: -1.4, eR: -1.4, gL: 1, gR: 1, cY: -0.15, dip: 0.08 }),
      P({ hy: 0, hx: -0.12, aLz: 0.3, aRz: -0.3, aLx: -0.55, aRx: -0.55, eL: -1.6, eR: -1.6, gL: 1, gR: 1, cX: -0.05, dip: 0.04, uL: 0.06, uR: 0.06 }),
    ], 0.15)),
    fistSwing: cell(4, (b) => { const s = sn(Math.PI * b), n = pulse(b);
      return P({ aLx: -0.6 * up(s) + 0.2, aRx: -0.6 * up(-s) + 0.2, aLz: 0.2 + 0.35 * up(s), aRz: -0.2 - 0.35 * up(-s), eL: -0.9 - 0.5 * up(s), eR: -0.9 - 0.5 * up(-s),
        gL: 1, gR: 1, cY: 0.22 * s, cX: 0.1, dip: 0.18 + 0.12 * n, kL: 0.12, kR: 0.12, hx: 0.1 * n, hy: -0.15 * s, fL: 0.1 * s, fR: -0.1 * s }); }),
    spinLean: cell(8, (b) => { const turn = go((b - 4) / 1.5), lean = Math.exp(-Math.pow((b - 6.5) / 0.9, 2));
      const p = mix(BEAT_IT.cells.fistSwing.fn(b), P({ aLz: 0.9, aRz: -0.9, eL: -0.3, eR: -0.3, gL: 1, gR: 1, cX: 0.25, dip: 0.2, hx: 0.25 }), clamp(turn * 2 - 0.2, 0, 1));
      p.spin = TAU * turn; p.cX += 0.15 * lean; return p; }),
  },
  // crouched low, one fist raised, head down
  signature: P({ dip: 0.36, cX: 0.3, hR: 1, hRx: -0.42, hRy: 1.72, hRz: 0.12, hRp: 1, gR: 1, hL: 1, hLx: 0.22, hLy: 0.95, hLz: 0.28, hLp: 1, gL: 1,
    hx: 0.3, hy: -0.2, kL: 0.2, uR: 0.12 }),
  plan: { intro: ["isolate", "snapWalk"], verse: ["snapWalk", "isolate", "snapWalk", "fistSwing"], pre: ["fistSwing", "isolate"],
    chorus: ["kickPoint", "fistSwing", "kickPoint", "isolate"], bridge: ["spinLean", "isolate", "fistSwing"], outro: ["fistSwing", "isolate"] },
};

/* ===================== Uptown Funk — Mark Ronson ft. Bruno Mars =====================
   the strut: step-together with pointing hands, shoulders bouncing in turn, hip rolls, a confident freeze */
const UPTOWN = {
  cells: {
    funkStep: cell(4, (b) => { const s = sn(Math.PI * b), pt = onBeat(b, 0.18);
      return P({ ...stepOut(s, 0.14), aLx: -0.9 - 0.2 * pt, aRx: -0.9 - 0.2 * pt, aLz: 0.35, aRz: -0.35, eL: -0.6, eR: -0.6, gL: 1, gR: 1, pL: 1, pR: 1,
        wLz: 0.25 * s, wRz: 0.25 * s, cY: 0.18 * s, hy: 0.2 * s, hx: 0.08 * pulse(b), dip: 0.12 * pulse(b), uL: 0.08 * pt, uR: 0.08 * pt }); }),
    shoulderBounce: cell(4, (b) => { const s = sn(Math.PI * b);
      return P({ uL: 0.22 * up(s), uR: 0.22 * up(-s), fL: 0.08 * up(s), fR: 0.08 * up(-s), aLz: 0.25, aRz: -0.25, aLx: -0.35, aRx: -0.35, eL: -1.5, eR: -1.5,
        gL: 0.7, gR: 0.7, hz: 0.12 * s, hx: 0.1 * pulse(b), dip: 0.1 * pulse(b), cZ: 0.04 * s, kL: 0.15 * up(-s), kR: 0.15 * up(s) }); }),
    hipRoll: cell(4, (b) => { const a = TAU * b / 2;
      return P({ roll: 0.055 * sn(a), shift: 0.03 * cs(a), cZ: -0.06 * sn(a), cX: 0.05 * cs(a), dip: 0.16, kL: 0.12 + 0.1 * up(sn(a)), kR: 0.12 + 0.1 * up(-sn(a)),
        aLz: 0.75, aRz: -0.75, aLx: -0.2, aRx: -0.2, eL: -1.0, eR: -1.0, gL: 0.4, gR: 0.4, sL: 0.3, sR: 0.3, hz: -0.08 * sn(a), hy: 0.15 * cs(a) }); }),
    strut: cell(8, (b) => { const s = sn(Math.PI * b), swag = sn(Math.PI * b / 2);
      return P({ lLx: -0.3 * up(s), lRx: -0.3 * up(-s), kL: 0.3 * up(s), kR: 0.3 * up(-s), bounce: 0.015 * pulse(b), roll: 0.03 * s,
        aLx: 0.3 * s - 0.1, aRx: -0.3 * s - 0.1, aLz: 0.15, aRz: -0.15, eL: -0.5, eR: -0.5, gL: 0.6, gR: 0.6, cY: 0.2 * swag, hy: -0.25 * swag, hx: -0.06, uL: 0.06 * up(s), uR: 0.06 * up(-s) }); }),
    handFlick: cell(4, (b) => { const f = onBeat(b, 0.1), side = Math.round(b) % 2 ? 1 : -1;
      return P({ aLx: -0.8, aRx: -0.8, aLz: 0.5 + 0.3 * f * up(side), aRz: -0.5 - 0.3 * f * up(-side), eL: -1.1, eR: -1.1, wLx: -0.5 * f, wRx: -0.5 * f,
        gL: 0.1, gR: 0.1, sL: 0.6, sR: 0.6, dip: 0.12 * pulse(b), hy: 0.25 * side * f, uL: 0.1 * f, uR: 0.1 * f }); }),
  },
  // "just watch": one finger pointing up, the other hand on the hip, chin up, weight on one leg
  signature: P({ aRz: -2.3, aRx: -0.15, eR: -0.1, gR: 1, pR: 1, hL: 1, hLx: 0.33, hLy: 0.83, hLz: -0.02, hLp: 1, gL: 0.6, hz: 0.12, hx: -0.15, hy: -0.2, cZ: 0.06, kL: 0.2, lLx: -0.1 }),
  plan: { intro: ["shoulderBounce", "handFlick"], verse: ["funkStep", "shoulderBounce", "strut"], pre: ["hipRoll", "handFlick"],
    chorus: ["funkStep", "shoulderBounce", "funkStep", "hipRoll"], bridge: ["strut", "hipRoll"], outro: ["shoulderBounce", "funkStep"] },
};

/* ===================== Party Rock Anthem — LMFAO =====================
   "every day I'm shufflin'": running-man shuffle and T-step in the chorus, bouncing, hands shaking forward, arms thrown down */
const PARTY_ROCK = {
  cells: {
    shuffle: shared("shuffle"),
    runningPump: cell(4, (b) => { const s2 = sn(TAU * b), pump = up(sn(Math.PI * b));
      return P({ ...shuffleLegs(b), aLz: 1.2 + 1.0 * pump, aRz: -1.2 - 1.0 * up(-sn(Math.PI * b)), aLx: -0.2, aRx: -0.2, eL: -0.6, eR: -0.6, gL: 1, gR: 1,
        cX: 0.06, cY: -0.1 * s2, hx: 0.08 * pulse(2 * b) }); }),
    tShuffle: cell(4, (b) => { const s = sn(Math.PI * b);
      return P({ ...shuffleLegs(b), lLz: 0.1 * up(-s), lRz: -0.1 * up(s), shift: 0.035 * s, roll: -0.02 * s,
        aLx: -0.7, aRx: -0.7, aLz: 0.45, aRz: -0.45, eL: -1.3, eR: -1.3, gL: 0.9, gR: 0.9, wLz: 0.3 * s, wRz: 0.3 * s, cY: 0.12 * s, hy: 0.2 * s }); }),
    bounceArms: cell(4, (b) => { const n = pulse(b), alt = sn(Math.PI * b);
      return P({ bounce: 0.03 * n, dip: 0.1 * (1 - n), aLz: 1.6 + 0.8 * up(alt), aRz: -1.6 - 0.8 * up(-alt), eL: -0.5, eR: -0.5, gL: 0.95, gR: 0.95,
        hx: 0.12 * n, hy: 0.2 * alt, uL: 0.1 * up(alt), uR: 0.1 * up(-alt), kL: 0.1, kR: 0.1 }); }),
    handShake: cell(4, (b) => { const shake = sn(TAU * b * 2);
      return P({ aLx: -1.25, aRx: -1.25, aLz: 0.2, aRz: -0.2, eL: -0.25, eR: -0.25, wLz: 0.5 * shake, wRz: -0.5 * shake, gL: 0.05, gR: 0.05, sL: 0.8, sR: 0.8,
        cX: 0.12, dip: 0.15 + 0.06 * pulse(2 * b), hx: 0.1, hz: 0.08 * shake, kL: 0.12, kR: 0.12 }); }),
    tStep: cell(4, (b) => { const s = sn(Math.PI * b), tw = sn(TAU * b * 2);
      return P({ lRz: -0.14 * up(s) - 0.02, lLz: 0.14 * up(-s), shift: 0.04 * s + 0.0001, kR: 0.25 * up(s), kL: 0.25 * up(-s), roll: -0.03 * s,
        cY: 0.15 * tw, aLx: -0.4, aRx: -0.4, aLz: 0.4, aRz: -0.4, eL: -1.2, eR: -1.2, gL: 0.8, gR: 0.8, hy: 0.15 * tw, dip: 0.12 }); }),
  },
  // arms thrown down hard, crouched
  signature: P({ hL: 1, hLx: 0.58, hLy: 0.72, hLz: 0.12, hLp: 1, hR: 1, hRx: -0.58, hRy: 0.72, hRz: 0.12, hRp: 1, gL: 0.05, gR: 0.05, sL: 1, sR: 1,
    dip: 0.3, cX: 0.22, hx: 0.25, kL: 0.15, kR: 0.15 }),
  plan: { intro: ["bounceArms", "handShake"], verse: ["tStep", "bounceArms", "handShake"], pre: ["bounceArms", "handShake"],
    chorus: ["shuffle", "runningPump", "shuffle", "tShuffle"], bridge: ["handShake", "tStep"], outro: ["bounceArms", "shuffle"] },
};

/* ===================== Sweet Dreams (Are Made of This) — Eurythmics =====================
   cool and electronic: robot moves that snap and hold, a ticking head, arms sweeping together, slow body waves */
const L = (o) => P({ aLz: 0.3, aRz: -0.3, aLx: -0.5, aRx: -0.5, eL: -1.57, eR: -1.57, gL: 0.1, gR: 0.1, sL: 0.2, sR: 0.2, ...o });   // robot "L" arms
const SWEET = {
  cells: {
    robotHit: cell(4, (b) => hits(b, [
      L({ hy: 0.35, cY: 0.15 }),
      L({ aLz: 1.5, eL: -1.57, aLx: 0, hy: 0, hz: 0.15 }),
      L({ aRz: -1.5, eR: -1.57, aRx: 0, hy: -0.35, cY: -0.15 }),
      L({ aLz: 1.4, aRz: -1.4, aLx: 0, aRx: 0, eL: -0.2, eR: -0.2, hx: -0.1, dip: 0.1 }),
    ], 0.12)),
    tickHead: cell(4, (b) => { const i = Math.floor(b * 2), f = frac(b * 2), tick = [0.3, 0, -0.3, 0][i % 4], prevT = [0, 0.3, 0, -0.3][i % 4];
      return L({ hy: prevT + (tick - prevT) * go(f / 0.2), dip: 0.06, hz: 0.06 * Math.sign(tick) }); }),
    armSweep: cell(4, (b) => { const a = sn(Math.PI * b / 2);
      return P({ aLz: 1.1 + 0.6 * a, aRz: -1.1 + 0.6 * a, aLx: -0.4, aRx: -0.4, eL: -0.3, eR: -0.3, gL: 0.05, gR: 0.05, sL: 0.6, sR: 0.6,
        wLz: 0.3 * a, wRz: 0.3 * a, cZ: -0.08 * a, hz: -0.1 * a, shift: -0.02 * a, roll: 0.02 * a, dip: 0.08 }); }),
    robotWalk: cell(4, (b) => hits(b, [
      L({ lLx: -0.3, kL: 0.35, hy: 0.2 }), L({ lLx: 0, kL: 0, hy: 0, dip: 0.05 }), L({ lRx: -0.3, kR: 0.35, hy: -0.2 }), L({ dip: 0.05 }),
    ], 0.14)),
    bodyWave: shared("bodyWave"),
  },
  // head tilted, robot arms, very still
  signature: L({ hz: 0.3, hx: -0.12, hy: 0.15, aLz: 1.45, aLx: 0, eL: -1.57, cZ: -0.05 }),
  plan: { intro: ["tickHead", "armSweep"], verse: ["robotHit", "armSweep", "robotWalk", "bodyWave"], pre: ["tickHead", "robotHit"],
    chorus: ["robotHit", "armSweep", "robotHit", "tickHead"], bridge: ["bodyWave", "robotWalk"], outro: ["armSweep", "tickHead"] },
};

/* ===================== I Gotta Feeling — The Black Eyed Peas =====================
   party: side steps with a bounce, hands up and swaying in the chorus, clapping overhead, fist pumps on the build */
const FEELING = {
  cells: {
    sideBounce: cell(4, (b) => { const s = sn(Math.PI * b), n = onBeat(b, 0.15);
      return P({ ...stepOut(s, 0.14), bounce: 0.02 * n, aLx: -0.4 + 0.3 * s, aRx: -0.4 - 0.3 * s, aLz: 0.35, aRz: -0.35, eL: -1.1, eR: -1.1,
        gL: 0.5, gR: 0.5, hx: 0.08 * n, hy: 0.15 * s, cZ: 0.05 * s }); }),
    handsUp: cell(4, (b) => { const sway = sn(Math.PI * b / 2), n = onBeat(b, 0.15);
      return P({ aLz: 2.45 + 0.12 * sway, aRz: -2.45 + 0.12 * sway, aLx: -0.15, aRx: -0.15, eL: -0.25, eR: -0.25, gL: 0.05, gR: 0.05, sL: 0.9, sR: 0.9,
        wLz: 0.35 * sway, wRz: 0.35 * sway, bounce: 0.03 * n, dip: 0.08 * (1 - n), cZ: -0.1 * sway, hz: -0.12 * sway, hx: -0.15, shift: 0.02 * sway, roll: -0.02 * sway }); }),
    clapOverhead: cell(4, (b) => { const c = onBeat(b, 0.14);
      return P({ aLz: 2.5 - 0.25 * c, aRz: -2.5 + 0.25 * c, aLx: -0.25, aRx: -0.25, eL: -0.4 - 0.4 * c, eR: -0.4 - 0.4 * c, gL: 0.05, gR: 0.05, sL: 0.4, sR: 0.4,
        bounce: 0.025 * c, hx: -0.18, dip: 0.06 }); }),
    fistPump: cell(4, (b) => { const p = onBeat(b, 0.15), side = Math.round(b) % 2;   // (sides swap between pumps, where p ≈ 0)
      return P({ aRz: -1.6 - 0.8 * p * side, aRx: -0.3, eR: -1.4 + 1.0 * p * side, aLz: 1.6 + 0.8 * p * (1 - side), aLx: -0.3, eL: -1.4 + 1.0 * p * (1 - side),
        gL: 1, gR: 1, bounce: 0.02 * p, hx: 0.15 * p, dip: 0.12 * (1 - p), uL: 0.08 * p, uR: 0.08 * p }); }),
    partyWave: cell(4, (b) => { const w = sn(Math.PI * b);
      return P({ aLz: 2.2 + 0.25 * w, aRz: -2.2 + 0.25 * w, aLx: -0.15, aRx: -0.15, eL: -0.3, eR: -0.3, gL: 0.05, gR: 0.05, sL: 0.8, sR: 0.8,
        cZ: -0.12 * w, hz: -0.14 * w, roll: -0.03 * w, kL: 0.12 * up(w), kR: 0.12 * up(-w), dip: 0.1, bounce: 0.015 * onBeat(b) }); }),
  },
  // celebrating: a jump-up V with jazz hands
  signature: P({ aLz: 2.6, aRz: -2.6, aLx: -0.2, aRx: -0.2, eL: -0.1, eR: -0.1, gL: 0, gR: 0, sL: 1, sR: 1, hx: -0.22, cX: -0.06, bounce: 0.04, lLz: 0.08, lRz: -0.08 }),
  plan: { intro: ["sideBounce", "partyWave"], verse: ["sideBounce", "fistPump", "sideBounce", "partyWave"], pre: ["fistPump", "clapOverhead"],
    chorus: ["handsUp", "clapOverhead", "handsUp", "partyWave"], bridge: ["clapOverhead", "sideBounce"], outro: ["handsUp", "partyWave"] },
};

/* ===================== Boogie Wonderland — Earth, Wind & Fire =====================
   disco: the point up and across, the hustle, rolling arms, spins with the arms out */
const BOOGIE = {
  cells: {
    discoPoint: cell(8, (b) => { const ph = b % 4, upp = go((ph < 2 ? ph : 4 - ph) * 1.6 - 0.6), side = Math.floor(b / 4) % 2 ? -1 : 1, s = sn(Math.PI * b);
      const arm = { z: 0.4 + (-2.4 - 0.4) * upp, x: -0.75 + 0.45 * upp };
      const p = { aRz: arm.z, aRx: arm.x, eR: -0.12, gR: 1, pR: 1,
        hR: 1, hRx: -0.32 - 0.26 * upp, hRy: 0.85 + 0.95 * upp, hRz: 0.3 - 0.33 * upp, hRp: 0,   // the pointing hand: forward-down to the sky (IK)
        aLz: 0.45, aLx: 0.2, eL: -1.4, gL: 0.6, hL: 1, hLx: 0.34, hLy: 0.8, hLz: -0.02, hLp: 1,   // left hand on the hip (IK)
        hy: -(0.4 - 0.65 * upp), hx: -0.2 * upp, cZ: 0.08 - 0.16 * upp, shift: 0.03 * s, roll: -0.025 * s, kL: 0.2 * up(s), kR: 0.2 * up(-s), dip: 0.1 * pulse(b) };
      // every 4 beats the other arm takes over (blended over the last beat)
      const mir = { aLz: -p.aRz, aLx: p.aRx, eL: p.eR, gL: p.gR, pL: p.pR, aRz: -p.aLz, aRx: p.aLx, eR: p.eL, gR: p.gL, pR: 0, hy: -p.hy, cZ: -p.cZ,
        hL: 1, hLx: -p.hRx, hLy: p.hRy, hLz: p.hRz, hLp: 0, hR: 1, hRx: -0.34, hRy: 0.8, hRz: -0.02, hRp: 1 };
      const A = P(side > 0 ? p : { ...p, ...mir }), B = P(side > 0 ? { ...p, ...mir } : p);
      return mix(A, B, go((ph - 3)));
    }),
    hustle: cell(4, (b) => { const s = sn(Math.PI * b), back = up(sn(Math.PI * b / 2));
      return P({ ...stepOut(s, 0.12), lLx: 0.15 * back, kL: 0.25 * up(-s) + 0.1 * back, aLx: -0.6, aRx: -0.6, aLz: 0.4, aRz: -0.4, eL: -1.5, eR: -1.5,
        wLz: 0.4 * sn(TAU * b), wRz: -0.4 * sn(TAU * b), gL: 0.5, gR: 0.5, cY: 0.15 * s, hy: 0.25 * s, dip: 0.12 * pulse(b) }); }),
    rollArms: cell(4, (b) => { const a = TAU * b;
      return P({ aLx: -0.85 + 0.2 * sn(a), aRx: -0.85 + 0.2 * sn(a + Math.PI), aLz: 0.3, aRz: -0.3, eL: -1.6 + 0.25 * cs(a), eR: -1.6 + 0.25 * cs(a + Math.PI),
        gL: 0.8, gR: 0.8, shift: 0.025 * sn(Math.PI * b), roll: -0.02 * sn(Math.PI * b), dip: 0.14, hx: 0.08 * pulse(b), cY: 0.08 * sn(Math.PI * b) }); }),
    discoSpin: cell(8, (b) => { const turn = go((b - 2) / 2.5), arms = clamp(Math.min((b - 1.2) / 0.8, (6.5 - b) / 0.8), 0, 1);
      const p = mix(BOOGIE.cells.rollArms.fn(b), P({ aLz: 1.5, aRz: -1.5, eL: -0.1, eR: -0.1, gL: 0.05, gR: 0.05, sL: 0.9, sR: 0.9, hx: -0.12, bounce: 0.02 }), arms);
      p.spin = TAU * turn; return p; }),
    bumpHips: cell(4, (b) => { const s = sn(Math.PI * b), bump = onBeat(b, 0.15) * (Math.round(b) % 2 ? 1 : -1);
      return P({ shift: 0.045 * bump, roll: -0.05 * bump, cZ: 0.08 * bump, kL: 0.2 * up(-bump), kR: 0.2 * up(bump), dip: 0.15,
        hL: 1, hLx: 0.34, hLy: 0.8, hLz: -0.02, hLp: 1, hR: 1, hRx: -0.34, hRy: 0.8, hRz: -0.02, hRp: 1, gL: 0.3, gR: 0.3, hy: 0.25 * s, hz: 0.1 * bump }); }),   // hands on hips (IK)
  },
  // the disco pose: right finger up to the sky, left hand on the hip, hip out
  signature: P({ aRz: -2.4, aRx: -0.3, eR: -0.1, gR: 1, pR: 1, hR: 1, hRx: -0.58, hRy: 1.8, hRz: -0.03, hRp: 0, aLz: 0.45, aLx: 0.2, eL: -1.4, gL: 0.6, hL: 1, hLx: 0.34, hLy: 0.8, hLz: -0.02, hLp: 1, hy: 0.25, hx: -0.2, cZ: -0.08, shift: 0.035, roll: -0.03, kR: 0.2 }),
  plan: { intro: ["rollArms", "bumpHips"], verse: ["hustle", "rollArms", "discoPoint", "bumpHips"], pre: ["rollArms", "bumpHips"],
    chorus: ["discoPoint", "hustle", "discoSpin"], bridge: ["hustle", "rollArms"], outro: ["discoSpin", "bumpHips"] },
};

/* ===================== Do You Remember — Jay Sean ft. Sean Paul & Lil Jon =====================
   retro two-step, big arm swings, a "remember" point to the temple, rocking with the beat */
const REMEMBER = {
  cells: {
    retroStep: cell(4, (b) => { const s = sn(Math.PI * b), n = pulse(b);
      return P({ ...stepOut(s, 0.15), aLx: -0.45 + 0.45 * s, aRx: -0.45 - 0.45 * s, aLz: 0.3, aRz: -0.3, eL: -1.0, eR: -1.0, gL: 0.6, gR: 0.6,
        cY: 0.15 * s, hy: 0.2 * s, hx: 0.08 * n, dip: 0.14 * n, uL: 0.06 * up(s), uR: 0.06 * up(-s) }); }),
    armSwing: cell(4, (b) => { const s = sn(Math.PI * b), n = pulse(b);
      return P({ aLx: -1.0 * up(s) + 0.4 * up(-s), aRx: -1.0 * up(-s) + 0.4 * up(s), aLz: 0.2, aRz: -0.2, eL: -0.4, eR: -0.4, gL: 0.4, gR: 0.4,
        kL: 0.25 * up(s), kR: 0.25 * up(-s), dip: 0.12 * n, cX: 0.08 * n, cY: -0.12 * s, hx: 0.1 * n }); }),
    rememberPoint: cell(4, (b) => { const t = Math.exp(-Math.pow((b - 1) / 0.6, 2)), out = Math.exp(-Math.pow((b - 2.8) / 0.6, 2)), s = sn(Math.PI * b);
      return P({ hR: t, hRx: -0.2, hRy: 1.5, hRz: 0.12, hRp: 1, gR: 1, pR: Math.max(t, out),
        aRz: -1.7 * out, aRx: -0.9 * out, eR: -0.15 * out, aLz: 0.3, aLx: -0.3, eL: -1.2, gL: 0.5, hz: 0.15 * t, hy: -0.35 * out + 0.1 * s, hx: -0.06,
        dip: 0.1 * pulse(b), shift: 0.02 * s, roll: -0.02 * s }); }),
    bodyRock: cell(4, (b) => { const n = pulse(b), rock = sn(TAU * b);
      return P({ cX: 0.12 * rock, hx: 0.15 * n, dip: 0.16 * n + 0.05, aLz: 0.35, aRz: -0.35, aLx: -0.45, aRx: -0.45, eL: -1.4, eR: -1.4, gL: 0.8, gR: 0.8,
        uL: 0.08 * n, uR: 0.08 * n, kL: 0.12, kR: 0.12 }); }),
    bringBack: cell(4, (b) => { const pull = onBeat(b, 0.2), s = sn(Math.PI * b);
      return P({ aLx: -1.1 + 0.6 * pull, aRx: -1.1 + 0.6 * pull, aLz: 0.35, aRz: -0.35, eL: -0.3 - 1.0 * pull, eR: -0.3 - 1.0 * pull, gL: 0.2 + 0.7 * pull, gR: 0.2 + 0.7 * pull,
        cX: -0.06 * pull + 0.05, hx: -0.1 * pull, dip: 0.1, shift: 0.02 * s, roll: -0.02 * s }); }),
  },
  // one hand on the heart, the other pointing out, looking far away
  signature: P({ hL: 1, hLx: 0.1, hLy: 1.15, hLz: 0.2, hLp: 0, gL: 0.3, aRz: -1.6, aRx: -0.8, eR: -0.1, gR: 1, pR: 1, hy: -0.35, hx: -0.12, hz: 0.08 }),
  plan: { intro: ["bodyRock", "armSwing"], verse: ["retroStep", "armSwing", "retroStep", "bodyRock"], pre: ["bodyRock", "bringBack"],
    chorus: ["rememberPoint", "retroStep", "rememberPoint", "bringBack"], bridge: ["armSwing", "bringBack"], outro: ["retroStep", "bodyRock"] },
};

/* ===================== Macarena — Los del Río (Bayside Boys Remix) =====================
   the Macarena itself in the chorus, one hand per beat: right arm out, left arm out, palms up, hands to the
   opposite shoulders, behind the head, to the opposite front hips, to the back pockets, three hip circles,
   then a hop and a quarter turn to face the next wall ("Hey, Macarena!"). Rumba steps and claps elsewhere. */
const H = (x, y, z, p = 0) => ({ x, y, z, p });              // a hand position (body space, metres)
const handsAt = (R, L) => ({ ...(R ? { hR: 1, hRx: R.x, hRy: R.y, hRz: R.z, hRp: R.p } : { hR: 0 }),
  ...(L ? { hL: 1, hLx: L.x, hLy: L.y, hLz: L.z, hLp: L.p } : { hL: 0 }) });
const MAC = {   // where each hand is after each of the 8 arm beats, then the 4 hip beats (null = hanging loose)
  outR: H(-0.25, 1.1, 0.68), outL: H(0.25, 1.1, 0.68),
  shR: H(0.06, 1.18, 0.48, 1), shL: H(-0.06, 1.22, 0.54, 1),   // across to the opposite shoulder (forearms crossed in front of the chest, elbows out)
  headR: H(-0.36, 1.74, -0.17, 1), headL: H(0.37, 1.76, -0.19, 1),
  hipR: H(0.18, 0.82, 0.28), hipL: H(-0.18, 0.86, 0.32),
  backR: H(-0.3, 0.74, -0.2, 0.5), backL: H(0.3, 0.74, -0.2, 0.5),
};
const ARM_STEPS = [[MAC.outR, null, 0, 0], [MAC.outR, MAC.outL, 0, 0], [MAC.outR, MAC.outL, 1, 0], [MAC.outR, MAC.outL, 1, 1],
  [MAC.shR, MAC.outL, 0, 1], [MAC.shR, MAC.shL, 0, 0], [MAC.headR, MAC.shL, 0, 0], [MAC.headR, MAC.headL, 0, 0]];
const HIP_STEPS = [[MAC.hipR, MAC.headL], [MAC.hipR, MAC.hipL], [MAC.backR, MAC.hipL], [MAC.backR, MAC.backL]];
// one beat of the sequence: the new hand moves in the first 40% of the beat, then holds
const macStep = (steps, b, from, make) => {
  const i = Math.min(Math.floor(b), steps.length - 1), prev = i === 0 ? from : make(steps[i - 1]), next = make(steps[i]);
  const f = b >= steps.length ? 1 : go(frac(b) / 0.4), p = mix(prev, next, f), arc = 0.3 * Math.sin(Math.PI * f);
  // a hand on its way somewhere new travels on an arc out in front of the body and to its side, never through it
  for (const s of ["L", "R"]) if (p["h" + s] > 0 && Math.hypot(next["h" + s + "x"] - prev["h" + s + "x"], next["h" + s + "y"] - prev["h" + s + "y"], next["h" + s + "z"] - prev["h" + s + "z"]) > 0.05) {
    p["h" + s + "z"] += arc; p["h" + s + "x"] += (s === "L" ? 1 : -1) * 0.5 * arc;     // forward and out to its own side
  }
  return p;
};
const macBounce = (b) => { const s = sn(Math.PI * b); return { dip: 0.08 * pulse(b), shift: 0.02 * s, roll: -0.015 * s, kL: 0.12 * up(-s), kR: 0.12 * up(s) }; };
const LOOSE = P({ gL: 0.4, gR: 0.4 });
const MACARENA = {
  cells: {
    macArms: cell(8, (b) => {
      const make = ([R, L, palmR, palmL]) => P({ ...handsAt(R, L), gR: 0.1, gL: 0.1, sR: 0.5, sL: 0.5, wRx: 0.9 * palmR - 0.2, wLx: 0.9 * palmL - 0.2 });
      return P({ ...macStep(ARM_STEPS, b, LOOSE, make), ...macBounce(b), hx: 0.05 });
    }),
    macHips: cell(8, (b) => {
      const make = ([R, L]) => P({ ...handsAt(R, L), gR: 0.3, gL: 0.3 });
      const arms = b < 4 ? macStep(HIP_STEPS, b, make([MAC.headR, MAC.headL]), make) : make(HIP_STEPS[3]);
      const circ = clamp(b - 4, 0, 3), wig = b >= 4 && b < 7 ? 1 : 0;     // three hip circles on beats 5-7
      const hop = b >= 7 ? sn(Math.PI * clamp((b - 7) / 0.8, 0, 1)) : 0, turn = go((b - 6.6) / 1.0);
      const p = P({ ...arms, ...(wig ? { shift: 0.045 * sn(TAU * circ), roll: -0.04 * sn(TAU * circ), cZ: 0.06 * sn(TAU * circ), hz: 0.05 * cs(TAU * circ), dip: 0.12 }
        : macBounce(b)), bounce: 0.06 * hop, hx: -0.1 * hop });
      p.spin = (Math.PI / 2) * turn;                                     // a quarter turn to face the next wall
      return p;
    }),
    hipSway: cell(4, (b) => { const s = sn(Math.PI * b);
      return P({ ...handsAt(MAC.backR, MAC.backL), ...stepOut(s, 0.12), shift: 0.05 * s, roll: -0.04 * s, cZ: 0.05 * s, hy: 0.15 * s, dip: 0.1 * pulse(b), gL: 0.3, gR: 0.3 }); }),
    clapStep: cell(4, (b) => { const s = sn(Math.PI * b);   // step-touch, clapping on 2 and 4
      const clap = onBeat(b + 1, 0.16) * ((Math.round(b) % 2 + 2) % 2), gap = 0.22 * (1 - clap);
      return P({ ...handsAt(H(-0.06 - gap, 1.15, 0.42), H(0.06 + gap, 1.15, 0.42)), ...stepOut(s, 0.14), gL: 0.05, gR: 0.05, sL: 0.6, sR: 0.6,
        dip: 0.1 * pulse(b), hx: 0.06 * clap, cY: 0.1 * s }); }),
    salsaStep: cell(4, (b) => { const s = sn(Math.PI * b / 2), n = pulse(b);   // the rumba box: forward on 1, back on 3
      return P({ ...handsAt(H(-0.3, 0.98 + 0.04 * s, 0.32), H(0.3, 0.98 - 0.04 * s, 0.32)), lLx: -0.3 * up(s), lRx: 0.25 * up(-s), kL: 0.2 * up(s), kR: 0.2 * up(-s),
        shift: 0.04 * s, roll: -0.03 * s, cY: 0.12 * s, hy: 0.1 * s, dip: 0.08 * n, gL: 0.5, gR: 0.5 }); }),
  },
  // "¡Ay!": hands on the back pockets, hip popped out, chin up
  signature: P({ ...handsAt(MAC.backR, MAC.backL), shift: 0.05, roll: -0.04, cZ: 0.08, hx: -0.15, hy: 0.25, kR: 0.2, gL: 0.3, gR: 0.3 }),
  plan: { intro: ["hipSway", "clapStep"], verse: ["salsaStep", "hipSway", "clapStep"], pre: ["clapStep", "hipSway"],
    chorus: ["macArms", "macHips"], bridge: ["salsaStep", "clapStep"], outro: ["macArms", "macHips"] },
};

export const SONG_MOVES = {
  "beat-it": BEAT_IT, "uptown-funk": UPTOWN, "party-rock-anthem": PARTY_ROCK, "sweet-dreams": SWEET,
  "i-gotta-feeling": FEELING, "boogie-wonderland": BOOGIE, "do-you-remember": REMEMBER,
  macarena: MACARENA,
};
export const SONG_PLANS = Object.fromEntries(Object.entries(SONG_MOVES).map(([id, m]) => [id, m.plan]));

/* ---------- following a song ---------- */
export class SongDance {
  constructor(song) {
    this.song = song;
    const M = SONG_MOVES[song.id], plan = M.plan;
    this.moves = M; this.sig = clampPose(M.signature);
    // parts start on the bar; each part steps through its plan (choruses always from the top)
    const parts = song.sections.map((s, i) => ({ part: s.part, start: Math.round(s.beat / 4) * 4,
      end: i + 1 < song.sections.length ? Math.round(song.sections[i + 1].beat / 4) * 4 : song.endBeat }));
    this.chorusEnds = parts.filter((p) => p.part === "chorus").map((p) => p.end);
    this.timeline = [];
    let spinOff = 0;
    for (const p of parts) {
      const list = plan[p.part] || plan.verse;
      for (let b = p.start, i = 0; b < p.end; i++) {
        const name = list[i % list.length], c = M.cells[name], len = Math.min(c.len, Math.max(4, p.end - b));
        this.timeline.push({ name, start: b, len, spinOff });
        spinOff += c.fn(len, 1).spin;                       // turns carry on (a Macarena round ends a quarter turn round)
        b += len;
      }
    }
  }
  _at(b) { const t = this.timeline; let lo = 0, hi = t.length - 1; b = clamp(b, 0, this.song.endBeat); while (lo < hi) { const m = (lo + hi + 1) >> 1; if (t[m].start <= b) lo = m; else hi = m - 1; } return lo; }
  // past the planned end (the video runs longer than estimated): keep cycling the last 16 beats, carrying the turns on
  _wrap(b) {
    const e = this.song.endBeat, W = 16, s0 = e - W;
    if (b <= e) return [b, 0];
    const k = Math.floor((b - s0) / W);
    return [b - k * W, k];
  }
  moveAt(b) { return this.timeline[this._at(this._wrap(b)[0])].name; }
  pose(b) {
    const [w, k] = this._wrap(b), e = this.song.endBeat;
    if (k === 0 && b <= e - 2) return this._pose(b);
    const D = this._pose(e).spin - this._pose(e - 16).spin;
    let p = this._pose(w); p.spin += k * D;
    if (w > e - 2) {                                    // the last 2 beats of each cycle blend into where the next one starts
      const q = this._pose(w - 16); q.spin += (k + 1) * D;
      p = mix(p, q, go((w - (e - 2)) / 2));
    }
    return p;
  }
  _pose(b) {
    const i = this._at(b), seg = this.timeline[i], c = this.moves.cells[seg.name];
    const local = clamp(b - seg.start, 0, seg.len);
    let p = c.fn(local, 1); p.spin += seg.spinOff;
    const nx = this.timeline[i + 1];
    if (nx && local > seg.len - 0.5) {                     // blend into the next move over the last half beat
      const q = this.moves.cells[nx.name].fn(0, 1); q.spin += nx.spinOff;
      p = mix(p, q, go((local - (seg.len - 0.5)) / 0.5));
    }
    // the signature pose lands on the last beat of each chorus, and lets go over the next half beat
    let w = 0;
    for (const e of this.chorusEnds) {
      if (b > e - 1 && b <= e) w = Math.max(w, go((b - (e - 1)) / 0.8));
      else if (b > e && b < e + 0.5) w = Math.max(w, 1 - go((b - e) / 0.5));
    }
    if (w > 0) { const sig = { ...this.sig, spin: p.spin }; p = mix(p, sig, w); }
    return clampPose(p);
  }
}

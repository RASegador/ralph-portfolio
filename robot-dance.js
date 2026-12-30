/* Dance choreography for the built-in synth tracks (the licensed songs have their own, in robot-songs.js).
   Every routine is (b, k) => pose: b = beats since the routine began, k = intensity (how big the moves are).
   The Choreographer strings routines into phrases of 8 or 16 beats that start on the bar, in a random order
   (never the same twice in a row) at varying intensity, and cross-fades each into the next over a beat. */
import { TAU, clamp, go, pulse, accent, mix, POSE0, P, clampPose } from "./robot-pose.js";

// the closing pose for every dance: arms up in a V, jazz hands, chin up
export const TA_DA = P({ aLz: 2.35, aRz: -2.35, aLx: -0.15, aRx: -0.15, eL: -0.2, eR: -0.2, gL: 0, gR: 0, sL: 1, sR: 1, wLx: -0.2, wRx: -0.2,
  hx: -0.18, cX: -0.05, lLz: 0.12, lRz: -0.12, dip: 0.08 });

const RAW = {
  groove(b) {          // relaxed two-step: side steps, knees dipping on the beat, swinging bent arms, nodding head
    const s = Math.sin(Math.PI * b), n = pulse(b);
    return P({ shift: 0.035 * s, roll: -0.03 * s, cZ: 0.05 * s, cY: 0.14 * s, cX: 0.03 * n,
      aLz: 0.28, aRz: -0.28, aLx: -0.35 + 0.42 * s, aRx: -0.35 - 0.42 * s, eL: -1.25 + 0.2 * s, eR: -1.25 - 0.2 * s,
      wLx: 0.25 * s, wRx: -0.25 * s, gL: 0.6, gR: 0.6, uL: 0.07 * Math.max(0, s), uR: 0.07 * Math.max(0, -s), fL: 0.06 * s, fR: -0.06 * s,
      lLz: 0.14 * Math.max(0, -s), lRz: -0.14 * Math.max(0, s), kL: 0.25 * Math.max(0, -s), kR: 0.25 * Math.max(0, s), dip: 0.2 * n,
      hx: 0.1 * n, hz: -0.08 * s, hy: 0.12 * s });
  },
  disco(b) {           // point up to the sky, then down across the body; swaps arms every 8 beats (blended over the last beat)
    const sideOf = (x) => (((Math.floor(x / 8) % 2) + 2) % 2 ? -1 : 1);
    const into = go((((b % 8) + 8) % 8) - 7);
    return into > 0 ? mix(RAW.discoSide(b, sideOf(b)), RAW.discoSide(b, sideOf(b + 1)), into) : RAW.discoSide(b, sideOf(b));
  },
  discoSide(b, side) {
    const ph = ((b % 4) + 4) % 4, up = go((ph < 2 ? ph : 4 - ph) * 1.6 - 0.6);
    const z = 0.45 + (-2.5 - 0.45) * up, x = -0.75 + (-0.35 + 0.75) * up;
    const hipSway = Math.sin(Math.PI * b), n = pulse(b);
    const pose = { aRz: z, aRx: x, eR: -0.15, gR: 1, pR: 1, wRx: -0.15, uR: 0.1 * up,
      // the pointing hand (IK): down across the front of the body, then up and out on the diagonal
      hR: 1, hRx: 0.12 - 0.7 * up, hRy: 0.72 + 1.08 * up, hRz: 0.45 - 0.48 * up, hRp: 0,
      aLz: 0.3 + 0.08 * hipSway, aLx: -0.15 + 0.2 * hipSway, eL: -0.7, gL: 0.65, wLx: 0.2,   // the other arm loose, swinging with the hips
      hy: -(0.45 - 0.7 * up), hx: -0.25 * up + 0.12 * (1 - up), cZ: 0.08 - 0.16 * up, cY: 0.2 - 0.35 * up,
      shift: 0.04 * hipSway, roll: -0.035 * hipSway, lRz: -0.16 * Math.max(0, hipSway), lLz: 0.16 * Math.max(0, -hipSway),
      kR: 0.3 * Math.max(0, -hipSway), kL: 0.3 * Math.max(0, hipSway), dip: 0.14 * n };
    if (side < 0) {   // mirror: the left arm points
      return P({ aLz: -pose.aRz, aLx: pose.aRx, eL: pose.eR, gL: pose.gR, pL: pose.pR, wLx: pose.wRx, uL: pose.uR,
        hL: 1, hLx: -pose.hRx, hLy: pose.hRy, hLz: pose.hRz, hLp: 0,
        aRz: -pose.aLz, aRx: pose.aLx, eR: pose.eL, gR: pose.gL, wRx: pose.wLx,
        hy: -pose.hy, hx: pose.hx, cZ: -pose.cZ, cY: -pose.cY, shift: pose.shift, roll: pose.roll,
        lRz: pose.lRz, lLz: pose.lLz, kL: pose.kL, kR: pose.kR, dip: pose.dip });
    }
    return P(pose);
  },
  raiseTheRoof(b) {     // open palms pushing up on every beat, then a flowing arm wave
    const n = pulse(b), s = Math.sin(Math.PI * b), a = accent(b);
    const roof = P({ aLz: 2.45 + 0.22 * a, aRz: -2.45 - 0.22 * a, aLx: -0.25, aRx: -0.25, eL: -1.55 + 0.35 * a, eR: -1.55 + 0.35 * a,
      wLx: 0.9, wRx: 0.9, gL: 0.05, gR: 0.05, sL: 0.7, sR: 0.7, uL: 0.12 * a, uR: 0.12 * a,
      cX: -0.07, hx: 0.16 * n - 0.1, shift: 0.03 * s, roll: -0.03 * s, dip: 0.22 * n, lLz: 0.1, lRz: -0.1,
      // palms up beside the head, elbows out (IK), pushing up on the beat
      hL: 1, hLx: 0.56, hLy: 1.42 + 0.15 * a, hLz: 0.06, hLp: 1, hR: 1, hRx: -0.56, hRy: 1.42 + 0.15 * a, hRz: 0.06, hRp: 1 });
    const w = Math.sin(TAU * b / 2), w2 = Math.sin(TAU * b / 2 - 1.2);
    const wave = P({ aLz: 1.45 + 0.45 * w, aRz: -1.45 + 0.45 * w2,
      eL: -0.65 * Math.max(0, Math.sin(TAU * b / 2 - 0.8)), eR: -0.65 * Math.max(0, -Math.sin(TAU * b / 2 - 2)),
      wLz: 0.6 * Math.sin(TAU * b / 2 - 1.6), wRz: 0.6 * Math.sin(TAU * b / 2 - 2.8), gL: 0.1, gR: 0.1, sL: 0.4, sR: 0.4,
      aLx: -0.1, aRx: -0.1, cZ: -0.12 * w, hz: -0.14 * w, roll: 0.04 * w, shift: -0.03 * w, dip: 0.1 * n });
    return b % 16 < 8 ? mix(roof, wave, go(b % 8 - 7)) : mix(wave, roof, go(b % 8 - 7));
  },
  jog(b) {             // the running man: knees up in turn, fists pumping, bouncing on every beat
    const s = Math.sin(Math.PI * b), n = pulse(b), up = (v) => Math.max(0, v);
    return P({ lLx: -0.95 * up(s), lRx: -0.95 * up(-s), kL: 1.55 * up(s), kR: 1.55 * up(-s),
      aLx: 0.55 * s - 0.15, aRx: -0.55 * s - 0.15, aLz: 0.18, aRz: -0.18, eL: -1.55, eR: -1.55, gL: 0.95, gR: 0.95, fL: -0.12 * s, fR: 0.12 * s,
      cY: -0.14 * s, cX: 0.06, hx: 0.08 * n, hy: 0.08 * s, bounce: 0.03 * n, dip: 0.08 * (1 - n), roll: -0.02 * s });
  },
  floss(b) {           // hips one way, arms the other, one arm in front and one behind
    const h = Math.sin(Math.PI * b), f = Math.cos(Math.PI * b);
    return P({ shift: 0.05 * h, roll: -0.04 * h, aLz: 0.12 - 0.42 * h, aRz: -0.12 - 0.42 * h, aLx: -0.42 * f, aRx: 0.42 * f,
      eL: -0.12, eR: -0.12, gL: 0.75, gR: 0.75, wLz: -0.3 * h, wRz: -0.3 * h, fL: 0.12 * f, fR: -0.12 * f, uL: 0.05 * Math.max(0, -h), uR: 0.05 * Math.max(0, h),
      cZ: 0.06 * h, cY: 0.08 * f, hz: -0.1 * h, hy: -0.15 * h,
      // the hands (IK): swinging side to side at hip height, the crossing hand passing in front, then behind, of the body
      hL: 1, hLx: 0.22 - 0.3 * h, hLy: 0.74, hLz: 0.36 * Math.sin(Math.PI * (b - 1.5) / 2), hLp: 0,
      hR: 1, hRx: -0.22 - 0.3 * h, hRy: 0.74, hRz: 0.36 * Math.sin(Math.PI * (b - 0.5) / 2), hRp: 0,
      lLz: 0.1 * Math.max(0, h), lRz: -0.1 * Math.max(0, -h), kL: 0.2 * Math.max(0, -h), kR: 0.2 * Math.max(0, h), dip: 0.1 * pulse(b) });
  },
  twist(b) {           // low, knees bent, hips and shoulders twisting against each other
    const s = Math.sin(Math.PI * b), n = pulse(b);
    return P({ spin: 0.32 * s, cY: -0.62 * s, aLx: -0.9, aRx: -0.9, aLz: 0.55 + 0.15 * s, aRz: -0.55 + 0.15 * s, eL: -1.2, eR: -1.2,
      gL: 0.5, gR: 0.5, wLz: 0.3 * s, wRz: 0.3 * s, fL: -0.14 * s, fR: 0.14 * s,
      hy: 0.35 * s, hx: 0.06 * n, lLz: 0.1 * s, lRz: 0.1 * s, kL: 0.2 * Math.max(0, s), kR: 0.2 * Math.max(0, -s), dip: 0.32 + 0.1 * n });
  },
  showtime(b) {        // grooves, spins with arms out, then strikes a pose
    if (b < 10) return RAW.groove(b);
    const k = go((b - 10) / 4);
    const out = P({ aLz: 1.5, aRz: -1.5, aLx: 0, aRx: 0, eL: -0.1, eR: -0.1, gL: 0, gR: 0, sL: 0.8, sR: 0.8,
      hL: 1, hLx: 1.0, hLy: 1.12, hLz: 0.05, hLp: 0, hR: 1, hRx: -1.0, hRy: 1.12, hRz: 0.05, hRp: 0,   // arms straight out (IK)
      hx: -0.12, lLz: 0.08, lRz: -0.08, bounce: 0.05 * Math.sin(Math.PI * k), spin: TAU * k });
    return b < 11 ? mix(RAW.groove(b), out, go(b - 10)) : out;
  },
};

/* ---------- the newer routines ---------- */
const up = (v) => Math.max(0, v);
const bump = (x, c, w = 0.35) => Math.exp(-((x - c) / w) * ((x - c) / w));
Object.assign(RAW, {
  sideStep(b) {        // step-touch side to side, weight on the standing leg, snapping fingers on the beat
    const s = Math.sin(Math.PI * b), n = pulse(b), a = accent(b, 8);
    return P({ lLz: 0.16 * up(-s), lRz: -0.16 * up(s), kL: 0.28 * up(-s), kR: 0.28 * up(s), shift: 0.04 * s, roll: -0.03 * s,
      cZ: 0.06 * s, cY: 0.12 * s, dip: 0.16 * n, hx: 0.08 * n, hy: 0.15 * s, hz: -0.06 * s,
      aLx: -0.3 + 0.35 * s, aRx: -0.3 - 0.35 * s, aLz: 0.3, aRz: -0.3, eL: -1.25, eR: -1.25,
      gL: 0.55 + 0.4 * a, gR: 0.55 + 0.4 * a, uL: 0.06 * up(s), uR: 0.06 * up(-s) });
  },
  shuffle(b) {         // running man with a T-step: knees take turns every half beat, fists pumping, bouncing
    const s2 = Math.sin(TAU * b), s = Math.sin(Math.PI * b);
    return P({ kL: 0.1 + 0.9 * up(s2), kR: 0.1 + 0.9 * up(-s2), lLx: -0.6 * up(s2), lRx: -0.6 * up(-s2),
      lLz: 0.12 * up(-s), lRz: -0.12 * up(s), shift: 0.035 * s, roll: -0.02 * s,
      aLx: 0.5 * s2 - 0.2, aRx: -0.5 * s2 - 0.2, aLz: 0.2, aRz: -0.2, eL: -1.4, eR: -1.4, gL: 0.95, gR: 0.95,
      cX: 0.08, cY: -0.1 * s2, bounce: 0.025 * pulse(2 * b), hx: 0.08 * pulse(2 * b), hy: 0.1 * s });
  },
  bodyWave(b) {        // a wave that rolls down the body every 4 beats: head, then chest, then hips; arms flowing
    const x = ((b % 4) + 4) % 4, f = Math.sin(TAU * b / 4);
    return P({ hx: 0.25 * bump(x, 0.6) - 0.05, cX: 0.2 * bump(x, 1.2) - 0.04, shift: 0.04 * bump(x, 1.8), roll: -0.03 * bump(x, 1.8),
      dip: 0.12 + 0.1 * bump(x, 2.2), kL: 0.1 * bump(x, 2.4), kR: 0.1 * bump(x, 2.4),
      aLz: 1.0 + 0.3 * f, aRz: -1.0 + 0.3 * Math.sin(TAU * b / 4 - 0.8), eL: -0.5 - 0.3 * up(f), eR: -0.5 - 0.3 * up(-f),
      wLz: 0.4 * Math.sin(TAU * b / 4 - 1.2), wRz: 0.4 * Math.sin(TAU * b / 4 - 2), gL: 0.1, gR: 0.1, sL: 0.5, sR: 0.5, hz: 0.08 * f });
  },
  shoulderRoll(b) {    // shoulders roll one after the other, hips swaying with them, head tilting toward the rolling one
    const s = Math.sin(Math.PI * b), c = Math.cos(Math.PI * b), n = pulse(b);
    return P({ uL: 0.18 * up(s), uR: 0.18 * up(-s), fL: 0.14 * c, fR: -0.14 * c,
      aLz: 0.2 + 0.08 * up(s), aRz: -0.2 - 0.08 * up(-s), aLx: -0.3, aRx: -0.3, eL: -1.1, eR: -1.1, gL: 0.6, gR: 0.6,
      shift: -0.025 * s, roll: 0.025 * s, cZ: 0.05 * s, hz: 0.12 * s, hx: 0.06 * n, dip: 0.12 * n,
      kL: 0.18 * up(s), kR: 0.18 * up(-s) });
  },
  handJive(b) {        // hand gestures on an 8-beat pattern: pat, point and point, roll the hands, thumbs over the shoulders
    const x = ((b % 8) + 8) % 8, n = pulse(b), s = Math.sin(Math.PI * b);
    const pat = bump(x, 0.75, 0.7), point = bump(x, 2.75, 0.7), roll = bump(x, 4.75, 0.7), thumb = bump(x, 6.75, 0.7);
    const alt = Math.sin(Math.PI * x);
    return P({ aLx: -0.85 + 0.25 * thumb, aRx: -0.85 + 0.25 * thumb, aLz: 0.2 + 1.1 * thumb, aRz: -0.2 - 1.1 * thumb,
      eL: -1.35 - 0.6 * thumb + 0.2 * pat * alt, eR: -1.35 - 0.6 * thumb - 0.2 * pat * alt,
      gL: 0.4 - 0.35 * pat + 0.5 * point + 0.5 * thumb, gR: 0.4 - 0.35 * pat + 0.5 * point + 0.5 * thumb,
      pL: point * up(alt) * 1.2, pR: point * up(-alt) * 1.2, sL: 0.6 * pat, sR: 0.6 * pat,
      wLx: -0.5 * pat, wRx: -0.5 * pat, wLz: 0.5 * roll * Math.sin(TAU * b), wRz: -0.5 * roll * Math.sin(TAU * b),
      shift: 0.03 * s, roll: -0.025 * s, dip: 0.14 * n, hx: 0.08 * n, hy: 0.2 * point * alt, cY: 0.1 * s });
  },
  spinTurn(b) {        // steps, then a full turn on the spot with the arms out, then a pose with the arms up
    const groove = RAW.groove(b), turn = go((b - 10) / 2), arms = bump(b, 11, 1.2), pose = go((b - 12.2) / 0.8);
    const out = P({ aLz: 1.45, aRz: -1.45, eL: -0.1, eR: -0.1, gL: 0.05, gR: 0.05, sL: 0.8, sR: 0.8, hx: -0.1, cX: -0.04, lLz: 0.06, lRz: -0.06 });
    const p = mix(mix(groove, out, clamp(arms * 1.4, 0, 1)), TA_DA, pose);
    p.spin = TAU * turn;
    return p;
  },
  freestyle(b) {       // freestyle: 2-beat cells from the other routines, picked by the beat, blended into each other
    const cells = ["groove", "disco", "floss", "jog", "sideStep", "shoulderRoll", "handJive", "raiseTheRoof"];
    const cell = (i) => cells[Math.abs((i * 2654435761) ^ (i >>> 3)) % cells.length];
    const i = Math.floor(b / 2), into = go(((b % 2) + 2) % 2 * 2 - 3);           // blend over the last half beat of a cell
    return mix(RAW[cell(i)](b), RAW[cell(i + 1)](b), into);
  },
});

/* intensity: everything but the turn, the hands' shape and the hand targets is scaled around the rest pose */
const KEEP = new Set(["spin", "gL", "gR", "pL", "pR", "sL", "sR", "wgL", "wgR", "pinL", "pinR", "puff", "hL", "hR", "hLx", "hLy", "hLz", "hLp", "hRx", "hRy", "hRz", "hRp", "px", "lift"]);
const scaled = (p, k) => { if (k === 1) return p; const o = { ...p }; for (const key in o) if (!KEEP.has(key)) o[key] = POSE0[key] + (o[key] - POSE0[key]) * k; return o; };
export const ROUTINES = Object.fromEntries(Object.entries(RAW).filter(([n]) => n !== "discoSide").map(([n, f]) => [n, (b, k = 1) => clampPose(scaled(f(b), k))]));

const LONG = new Set(["spinTurn", "bodyWave", "freestyle", "showtime"]);   // these need 16 beats
export class Choreographer {
  constructor({ random = Math.random } = {}) { this.random = random; this.plan = []; }
  _extend(b) {
    while (!this.plan.length || this.plan[this.plan.length - 1].end <= b + 1) {
      const prev = this.plan[this.plan.length - 1], names = Object.keys(ROUTINES).filter((n) => !prev || n !== prev.name);
      const name = names[Math.floor(this.random() * names.length) % names.length];
      const len = LONG.has(name) ? 16 : this.random() < 0.5 ? 8 : 16;
      const k = Math.round((0.7 + this.random() * 0.45) * 20) / 20;
      const start = prev ? prev.end : 0;
      // a routine that ends turned all the way round hands the turn on, so nothing unwinds
      const spinOff = prev ? prev.spinOff + TAU * Math.round(ROUTINES[prev.name](prev.len, prev.k).spin / TAU) : 0;
      this.plan.push({ name, len, k, start, end: start + len, spinOff });
    }
  }
  _at(b) { b = Math.max(0, b); this._extend(b); let i = this.plan.length - 1; while (this.plan[i].start > b) i--; return i; }
  routineAt(b) { return this.plan[this._at(b)].name; }
  intensityAt(b) { return this.plan[this._at(b)].k; }
  pose(b) {
    const i = this._at(b), ph = this.plan[i];
    const p = ROUTINES[ph.name](b - ph.start, ph.k); p.spin += ph.spinOff;
    if (b <= ph.end - 1) return p;
    const nx = this.plan[i + 1], q = ROUTINES[nx.name](0, nx.k); q.spin += nx.spinOff;   // the next routine waits on its first beat while it fades in
    return mix(p, q, go(b - (ph.end - 1)));
  }
}

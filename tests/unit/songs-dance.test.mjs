import { test } from "node:test";
import assert from "node:assert/strict";
import { clampPose, poseDelta } from "../../robot-pose.js";
import { SONGS, chorusOf } from "../../songs.js";
import { SONG_MOVES, SONG_PLANS, SongDance } from "../../robot-songs.js";

const range = (a, b, step) => { const o = []; for (let x = a; x <= b + 1e-9; x += step) o.push(x); return o; };
const byId = Object.fromEntries(SONGS.map((s) => [s.id, s]));
// each part's [start, end) in beats, as SongDance sees them (starts on the bar)
const parts = (s) => s.sections.map((x, i) => [Math.round(x.beat / 4) * 4, i + 1 < s.sections.length ? Math.round(s.sections[i + 1].beat / 4) * 4 : s.endBeat, x.part]);

test("every song has its own moves and a signature pose", () => {
  for (const s of SONGS) {
    const m = SONG_MOVES[s.id];
    assert.ok(m, `no moves for ${s.id}`);
    const cells = Object.entries(m.cells);
    assert.ok(cells.length >= 5, `${s.id}: ${cells.length} cells`);
    assert.ok(m.signature && typeof m.signature === "object", `${s.id} signature`);
    const others = new Set(SONGS.filter((o) => o.id !== s.id).flatMap((o) => Object.values(SONG_MOVES[o.id].cells).map((c) => c.fn)));
    const own = cells.filter(([, c]) => !others.has(c.fn)).length;
    assert.ok(own >= 3, `${s.id}: only ${own} moves of its own`);
    for (const [n, c] of cells) assert.ok([4, 8].includes(c.len), `${s.id}.${n} length ${c.len}`);
  }
});

test("the routine follows the song's sections", () => {
  for (const s of SONGS) {
    const d = new SongDance(s);
    // moves change only on the bar (every 4 beats)
    let prev = d.moveAt(0);
    for (const b of range(0, s.endBeat, 0.25)) {
      const m = d.moveAt(b);
      if (m !== prev) assert.equal(b % 4, 0, `${s.id}: move changes at beat ${b}`);
      prev = m;
    }
    // every chorus dances the same moves (the hook), verses don't repeat a move back to back
    // (moves as danced, one entry per move, whether it lasts 4 or 8 beats)
    const seqOf = ([a, e]) => d.timeline.filter((t) => t.start >= a && t.start < e).map((t) => t.name);
    const choruses = parts(s).filter((p) => p[2] === "chorus").map(seqOf);
    for (const c of choruses) assert.deepEqual(c.slice(0, choruses[0].length), choruses[0].slice(0, c.length), `${s.id} choruses differ`);
    for (const v of parts(s).filter((p) => p[2] === "verse").map(seqOf)) for (let i = 1; i < v.length; i++) assert.notEqual(v[i], v[i - 1], `${s.id} verse repeats ${v[i]}`);
    // never the same move more than 4 times in a row anywhere
    let run = 1; let last = null;
    for (const t of d.timeline) { run = t.name === last ? run + 1 : 1; last = t.name; assert.ok(run <= 4, `${s.id}: ${t.name} ${run} times in a row at beat ${t.start}`); }
  }
});

test("each chorus ends on the song's signature pose", () => {
  for (const s of SONGS) {
    const d = new SongDance(s), sig = SONG_MOVES[s.id].signature;
    const ends = parts(s).filter((p) => p[2] === "chorus").map((p) => p[1]);
    assert.ok(ends.some((e) => { const p = d.pose(e - 0.02); return poseDelta({ ...p, spin: 0 }, { ...p, ...clampPose(sig), spin: 0 }) < 0.08; }), `${s.id} never hits its signature`);
  }
});

test("dances are smooth and inside the joint limits", () => {
  for (const s of SONGS) {
    const d = new SongDance(s), max = s.id === "sweet-dreams" ? 0.45 : 0.3;
    for (const b of range(0, s.endBeat, 0.02)) {
      const p = d.pose(b);
      assert.ok(poseDelta(p, d.pose(b + 0.02)) < max, `${s.id}: jump at beat ${b.toFixed(2)}`);
      assert.deepEqual(clampPose(p), p, `${s.id}: limits at beat ${b.toFixed(2)}`);
    }
  }
});

test("stepping moves keep the body over the standing leg", () => {
  for (const s of SONGS) for (const [n, c] of Object.entries(SONG_MOVES[s.id].cells)) for (const b of range(0, c.len, 0.02)) {
    const p = c.fn(b, 1);
    if (p.lLz > 0.05) assert.ok(p.shift < 0, `${s.id}.${n} beat ${b}: left foot out, shift ${p.shift}`);
    if (p.lRz < -0.05) assert.ok(p.shift > 0, `${s.id}.${n} beat ${b}: right foot out, shift ${p.shift}`);
  }
});

const anyCell = (id, pred, step = 0.02) => Object.values(SONG_MOVES[id].cells).some((c) => range(0, c.len, step).some((b) => pred(c.fn(b, 1), b)));

test("Beat It: kick with a point", () => {
  assert.ok(anyCell("beat-it", (p) => (p.lLx < -0.6 || p.lRx < -0.6) && (p.pL > 0.5 || p.pR > 0.5)));
});

test("Party Rock Anthem: the chorus is a shuffle, knees switching every half beat", () => {
  const s = byId["party-rock-anthem"], d = new SongDance(s);
  for (const [a, e] of parts(s).filter((p) => p[2] === "chorus")) for (let b = a + 0.25; b + 0.5 < e; b += 0.5) {
    const p = d.pose(b), q = d.pose(b + 0.5);
    assert.ok(Math.sign(p.kL - p.kR) !== Math.sign(q.kL - q.kR) && Math.abs(p.kL - p.kR) > 0.05, `chorus beat ${b}`);
  }
});

test("Sweet Dreams: robotic hits that snap and hold", () => {
  const s = byId["sweet-dreams"], d = new SongDance(s);
  let holds = 0, hits = 0;
  for (let b = 0; b < s.endBeat - 1; b += 0.05) {
    if (range(b, b + 0.25, 0.05).every((x) => poseDelta(d.pose(x), d.pose(x + 0.05)) < 0.02)) holds++;
    if (poseDelta(d.pose(b), d.pose(b + 0.15)) >= 0.3) hits++;
  }
  assert.ok(holds > 20 && hits > 20, `holds ${holds}, hits ${hits}`);
});

test("Uptown Funk: shoulders bounce in turn, hips roll", () => {
  const sb = Object.values(SONG_MOVES["uptown-funk"].cells).find((c) => {
    const peakAt = (key) => { const xs = range(0, 2, 0.01); return xs[xs.map((b) => c.fn(b, 1)[key]).reduce((m, v, i, a) => (v > a[m] ? i : m), 0)]; };
    return Math.abs(peakAt("uL") - peakAt("uR")) >= 0.8 && c.fn(0.5, 1).uL + c.fn(1.5, 1).uR > 0.2;
  });
  assert.ok(sb, "no shoulder bounce");
  assert.ok(anyCell("uptown-funk", (p) => Math.abs(p.roll) > 0.03), "no hip roll");
});

test("Boogie Wonderland: a disco point up and a full spin", () => {
  assert.ok(anyCell("boogie-wonderland", (p) => Math.abs(p.spin) >= 2 * Math.PI - 0.05), "no spin");
  assert.ok(anyCell("boogie-wonderland", (p) => (p.aRz < -2.2 && p.pR > 0.5) || (p.aLz > 2.2 && p.pL > 0.5)), "no disco point");
});

test("I Gotta Feeling: hands up and bouncing in the chorus", () => {
  const s = byId["i-gotta-feeling"], d = new SongDance(s);
  const [a, e] = parts(s).find((p) => p[2] === "chorus");
  assert.ok(range(a, e - 1, 1).some((b) => { const p = d.pose(b); return p.aLz > 2.2 && p.aRz < -2.2 && p.bounce > 0.005; }));
});

test("Macarena: the arm sequence on every beat, a quarter turn each round, back to the front after the chorus", () => {
  const s = byId["macarena"], d = new SongDance(s), c = chorusOf(s);
  assert.equal(d.moveAt(c.start + 1), "macArms"); assert.equal(d.moveAt(c.start + 9), "macHips");
  // a new hand position (or a palm turning up) on each of the 8 arm beats (held on the beat, so sample just before the next)
  const spots = [];
  for (let k = 0; k < 8; k++) { const p = d.pose(c.start + k + 0.6); spots.push([p.hRx * p.hR, p.hRy * p.hR, p.hLx * p.hL, p.hLy * p.hL, p.wRx, p.wLx].map((v) => v.toFixed(2)).join()); }
  assert.ok(new Set(spots).size >= 7, `only ${new Set(spots).size} distinct arm positions`);
  const sp = (b) => d.pose(b).spin;
  assert.ok(Math.abs(sp(c.start + 16.4) - sp(c.start + 0.4) - Math.PI / 2) < 0.02, "a quarter turn per round");
  const turned = (sp(c.end - 0.3) - sp(c.start + 0.4)) / (2 * Math.PI);
  assert.ok(Math.abs(turned - Math.round(turned)) < 0.01, `ends facing the front (${turned} turns)`);
});

test("a video that runs longer than planned: the dance keeps going smoothly, repeating its last 16 beats", () => {
  for (const s of SONGS) {
    const d = new SongDance(s), e = s.endBeat, max = s.id === "sweet-dreams" ? 0.45 : 0.3;   // (same limits as the smoothness test)
    let prev = d.pose(e - 4), worst = 0;
    for (let b = e - 4 + 0.02; b < e + 48; b += 0.02) { const p = d.pose(b); worst = Math.max(worst, poseDelta(p, prev)); prev = p; }
    assert.ok(worst < max, `${s.id}: jump ${worst.toFixed(2)} past the end`);
    assert.equal(d.moveAt(e + 3), d.moveAt(e - 13), `${s.id}: same move one cycle later`);
  }
});

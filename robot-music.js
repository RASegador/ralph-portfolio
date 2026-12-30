/* Dance music for the 3D robot (mascot.js).
   Four original, upbeat tracks synthesized live with the Web Audio API, so there
   are no audio files to download and nothing copyrighted.

   window.RASMusic
     .start(beats, name) -> { bpm, delay, name } or null (beats: Infinity plays until stop; name: a track, else random) (null: music is off or the browser hasn't allowed sound yet)
     .stop(fade)   -> fades out (seconds) and stops
     .playing      -> true while a track plays
     .enabled      -> on/off (always on; the Dance action starts and stops it)

   Browsers only allow sound after the visitor has clicked, tapped or pressed a key,
   so the first dances before that are silent. */
(() => {
  // music is tied to the Dance action: it always plays while dancing and never otherwise
  let enabled = true;

  let ctx = null, master = null, bus = null, noiseBuf = null;
  let timer = null, track = null, step = 0, nextAt = 0, endAt = 0, playing = false;

  const unlock = () => {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = 0;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16; comp.ratio.value = 4;
        bus = ctx.createGain(); bus.gain.value = 0.9;
        bus.connect(comp); comp.connect(master); master.connect(ctx.destination);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === "suspended") ctx.resume();
    } catch (_) {}
  };
  ["pointerdown", "keydown", "touchend"].forEach((ev) => addEventListener(ev, unlock, { passive: true }));

  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /* ---------- instruments ---------- */
  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function kick(t, v = 1) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    env(g, t, 0.003, 0.9 * v, 0.28); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.32);
  }
  function noise(t, type, f, q, peak, d) {
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    env(g, t, 0.002, peak, d); s.connect(fl); fl.connect(g); g.connect(bus); s.start(t); s.stop(t + d + 0.05);
  }
  const clap = (t) => { noise(t, "bandpass", 1600, 0.8, 0.5, 0.16); noise(t + 0.012, "bandpass", 1400, 0.8, 0.35, 0.12); };
  const hat = (t, open) => noise(t, "highpass", 7500, 0.6, open ? 0.16 : 0.12, open ? 0.2 : 0.035);
  function tone(t, freq, dur, { type = "square", peak = 0.12, cutoff = 2400, detune = 0, vib = 0, glideTo = 0 } = {}) {
    const g = ctx.createGain(), fl = ctx.createBiquadFilter();
    fl.type = "lowpass"; fl.frequency.value = cutoff; fl.Q.value = 2;
    const oscs = [0, detune].filter((d, i) => i === 0 || d).map((d) => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t); o.detune.value = d;
      if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
      o.connect(fl); return o;
    });
    if (vib) {
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 6; lg.gain.value = vib; lfo.connect(lg);
      oscs.forEach((o) => lg.connect(o.frequency)); lfo.start(t); lfo.stop(t + dur + 0.05);
    }
    env(g, t, 0.006, peak, dur);
    fl.connect(g); g.connect(bus);
    oscs.forEach((o) => { o.start(t); o.stop(t + dur + 0.05); });
  }
  function cowbell(t) { tone(t, 540, 0.12, { type: "square", peak: 0.05, cutoff: 3000 }); tone(t, 800, 0.12, { type: "square", peak: 0.04, cutoff: 3000 }); }
  function boing(t) { tone(t, 180, 0.32, { type: "sine", peak: 0.16, cutoff: 4000, vib: 30, glideTo: 620 }); }

  /* ---------- the four tracks ----------
     Patterns are 16 steps per bar (16th notes). Notes are semitones above the track's root.
     "x" = hit. Chords: one per bar, as semitone lists. */
  const _ = null;
  const TRACKS = [
    { name: "Funky Bot", bpm: 108, root: 40, swing: 0.08,           // E, funky
      kick:  "x.....x...x.....", clap: "....x.......x...", hat: "x.xxx.xxx.xxx.xx", open: "..............x.",
      bell:  "..x.......x..x..",
      chords: [[12, 15, 19, 22], [17, 21, 24, 27], [12, 15, 19, 22], [19, 22, 26, 29]],
      stab:  "...x..x....x.x..",
      bass:  [0, _, _, 0, _, _, 12, _, 10, _, 0, _, 3, _, 5, 7],
      lead: [[_, _, 24, _, 27, _, 29, _, 31, _, 29, 27, _, 24, _, _], [_, _, 29, _, 31, _, 34, _, 31, _, _, 29, 27, _, _, _]],
      leadType: "square" },
    { name: "Disco Circuit", bpm: 122, root: 45, swing: 0,           // A minor, four on the floor
      kick:  "x...x...x...x...", clap: "....x.......x...", hat: "..x...x...x...x.", open: "..x...x...x...x.",
      chords: [[12, 15, 19], [8, 12, 15], [3, 7, 10], [10, 14, 17]],
      stab:  "x.......x.......", pad: true,
      bassByChord: [0, -4, 3, -2], bass: "oc",                         // octave bass on 8ths
      lead: [[24, _, 27, _, 31, _, 27, _, 24, _, 27, _, 31, _, 34, _], [31, _, 29, _, 27, _, 24, _, 22, _, 24, _, 27, _, _, _]],
      leadType: "sawtooth" },
    { name: "Chip Bounce", bpm: 132, root: 48, swing: 0,            // C major, chiptune
      kick:  "x.....x.x.......", clap: "....x.......x...", hat: "x.x.x.x.x.x.x.x.",
      chords: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]],
      arp: true, bassByChord: [0, 7, 9, 5], bass: "bounce",
      lead: [[24, _, 24, 28, _, 31, _, 28, 26, _, 26, 29, _, 33, _, 31], [28, _, 28, 31, _, 36, _, 35, 33, _, 31, _, 28, _, 26, _]],
      leadType: "square" },
    { name: "Silly Shuffle", bpm: 100, root: 41, swing: 0.16,       // F major, bouncy oom-pah with boings
      kick:  "x.......x.......", clap: "....x.......x...", hat: "x.x.x.x.x.x.x.x.",
      chords: [[12, 16, 19], [7, 10, 14, 16], [12, 16, 19], [17, 21, 24]],
      stab:  "....x.......x...", boing: true,
      bassByChord: [0, -5, 0, 5], bass: "oompah",
      lead: [[24, _, 26, _, 28, _, 24, _, 31, _, _, _, 29, _, 28, _], [26, _, 24, _, 22, _, 26, _, 24, _, _, _, _, _, _, _]],
      leadType: "sawtooth", kazoo: true },
  ];

  /* ---------- sequencer ---------- */
  function playStep(t, s) {
    const tr = track, i = s % 16, bar = Math.floor(s / 16), ch = tr.chords[bar % tr.chords.length], sec = 60 / tr.bpm / 4;
    const on = (p) => p && p[i] === "x";
    const fullBand = bar > 0;                        // bar 1 is just drums and bass, then everyone joins in
    if (on(tr.kick)) kick(t);
    if (on(tr.clap)) clap(t);
    if (on(tr.hat)) hat(t, false);
    if (on(tr.open)) hat(t, true);
    if (on(tr.bell)) cowbell(t);
    // bass
    const br = tr.root - 12;
    if (Array.isArray(tr.bass)) { const n = tr.bass[i]; if (n !== null) tone(t, hz(br + n + (ch[0] - 12)), sec * 1.6, { type: "sawtooth", peak: 0.2, cutoff: 700 }); }
    else {
      const r = br + tr.bassByChord[bar % 4];
      if (tr.bass === "oc" && i % 2 === 0) tone(t, hz(r + (i % 4 === 2 ? 12 : 0)), sec * 1.5, { type: "sawtooth", peak: 0.2, cutoff: 800 });
      if (tr.bass === "bounce" && i % 4 === 0) tone(t, hz(r + (i % 8 === 4 ? 7 : 0)), sec * 2.5, { type: "triangle", peak: 0.32, cutoff: 1800 });
      if (tr.bass === "oompah" && i % 4 === 0) tone(t, hz(r + (i % 8 === 4 ? 7 : 0)), sec * 2, { type: "triangle", peak: 0.36, cutoff: 900 });
    }
    if (!fullBand) return;
    // chords
    if (on(tr.stab)) ch.forEach((n) => tone(t, hz(tr.root + n), sec * 1.4, { type: "triangle", peak: 0.06, cutoff: 3000 }));
    if (tr.pad && i === 0) ch.forEach((n) => tone(t, hz(tr.root + n), sec * 14, { type: "sawtooth", peak: 0.025, cutoff: 1400, detune: 9 }));
    if (tr.arp && i % 2 === 0) tone(t, hz(tr.root + 12 + ch[(i / 2) % ch.length]), sec * 0.9, { type: "square", peak: 0.035, cutoff: 4000 });
    // melody (every other 2 bars), and a boing now and then
    if (bar % 4 >= 2) {
      const n = tr.lead[bar % 2][i];
      if (n !== null) tone(t, hz(tr.root + n), sec * 1.7, tr.kazoo ? { type: "sawtooth", peak: 0.07, cutoff: 1500, vib: 9 } : { type: tr.leadType, peak: 0.07, cutoff: 3200, detune: 6 });
    }
    if (tr.boing && i === 14 && bar % 2 === 1) boing(t);
  }
  function pump() {
    if (!playing) return;
    const sec = 60 / track.bpm / 4;
    while (nextAt < ctx.currentTime + 0.15) {
      if (nextAt >= endAt) { stop(0.7); return; }
      const swing = step % 2 ? track.swing * sec * 2 : 0;
      playStep(nextAt + swing, step);
      step++; nextAt += sec;
    }
  }

  let lastTrack = -1;
  function start(beats = 24, name = null) {
    if (!enabled) return null;
    unlock();                                             // the Dance click itself counts as the visitor's go-ahead for sound
    if (!ctx) return null;
    if (ctx.state !== "running") ctx.resume();
    stop(0);
    let k = name ? TRACKS.findIndex((t) => t.name === name) : -1;    // a named track, or a random one (not the last one)
    if (k < 0) { k = (Math.random() * TRACKS.length) | 0; if (k === lastTrack) k = (k + 1) % TRACKS.length; }
    lastTrack = k; track = TRACKS[k];
    const delay = 0.08, t0 = ctx.currentTime + delay;
    step = 0; nextAt = t0; endAt = t0 + beats * 60 / track.bpm;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.32, t0 + 0.3);
    playing = true;
    clearInterval(timer); timer = setInterval(pump, 25); pump();
    return { bpm: track.bpm, delay, name: track.name };
  }
  function stop(fade = 0.5) {
    if (!ctx || !playing) return;
    playing = false; clearInterval(timer);
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), t);
    if (fade > 0) master.gain.exponentialRampToValueAtTime(0.0001, t + fade);
    else master.gain.setValueAtTime(0, t);
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(0); });

  window.RASMusic = {
    start, stop,
    get playing() { return playing; },
    get tracks() { return TRACKS.map((t) => t.name); },
    get enabled() { return enabled; },
    set enabled(v) { enabled = !!v; if (!enabled) stop(0.3); },
  };
})();

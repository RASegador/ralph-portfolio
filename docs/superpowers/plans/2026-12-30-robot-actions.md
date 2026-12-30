# Robot Actions (Dance · Twerk · Flex · Levitate) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Walk/Jump on Shao Shao's toolbar with Twerk and Flex, make Dance play a random song from an expanded playlist with that song's own choreography, play "Baby Got Back" for Twerk, and keep the robot's physics, poke and drag behaviour intact.

**Architecture:** Every move is a pure "pose" function (time or beat → joint values) applied by the existing frame loop in `mascot.js`. Pose helpers, generic choreography, song choreographies and the new action poses live in small, unit-testable ES modules. Licensed songs play through one shared YouTube embed (`song-player.js`) driven by per-song cue sheets (tempo, first downbeat, sections) that are recorded by tapping along with a small tool; the robot reads the song's current time each frame to stay on the beat. The four built-in synth tracks (`robot-music.js`) stay in the playlist and are the fallback when YouTube can't load.

**Tech Stack:** Vanilla JS (ES modules, no build step), Three.js 0.180 (`vendor/three-bundle.min.js`), WebAudio (`robot-music.js`), YouTube IFrame Player API. Tests: `node --test` (Node 22) for pure modules, `pytest` + Playwright (Python) driving headless Chrome for in-page behaviour.

**Spec:** `docs/superpowers/specs/2026-12-30-robot-actions-spec.md` (with addenda: Twerk music; Dance playlist and song choreography)

## Global Constraints

- Static site, no build step; new browser code is plain ES modules imported by `mascot.js`.
- Toolbar order and labels, exactly: **Dance**, **Twerk**, **Flex**, **Levitate** (`data-act`: `dance`, `twerk`, `flex`, `levitate`). Walk and Jump are removed completely (buttons, CSS, `ACTIONS.walk`, `ACTIONS.jump`, the `walk` check in `touch()`).
- One action at a time; pressing a lit button stops it; pressing another switches smoothly (a levitating robot lands first).
- Music starts and stops on its own with Dance and Twerk; no music toggle button anywhere.
- Dance playlist = the 4 existing synth tracks + 7 songs: Do You Remember, I Gotta Feeling (Black Eyed Peas), Boogie Wonderland (Earth, Wind & Fire), Beat It (Michael Jackson), Sweet Dreams (Are Made of This) (Eurythmics), Party Rock Anthem (LMFAO), Uptown Funk (Mark Ronson ft. Bruno Mars). Twerk song: Baby Got Back (Sir Mix-A-Lot).
- Licensed songs play only through the rights holder's official YouTube upload via the IFrame Player API (`youtube-nocookie.com`), in a visible player card (≥ 200×200 px) while playing. Never download, re-encode, host or commit any recording. Spotify is not used (its embed plays 30-second previews to most visitors).
- Inputs Ralph confirms before Task 6: which "Do You Remember" (artist); the official video link for each song (the implementer proposes them from research, Ralph confirms); each cue sheet (recorded with the Task 5 tool while listening).
- Song choreography is inspired by each song's well-known moves and performance style, adapted to the robot's joints; no generic random dancing for a song.
- Keep existing behaviour: poke → angry face and lines, limb dragging with IK + collisions, spin by dragging, mouse-follow head, jokes, idle moves, sleep.
- Ralph commits and pushes himself. A "Checkpoint" step means: copy the changed files into `C:\Users\Admin\Projects\ralph-portfolio-git` and verify them; never run git.
- `.env.local` is never read. `docs/`, `tests/` and `tools/` are not deployed (`.vercelignore`).

## Review Focus

1. **Rapid switching mid-transition** (Twerk → Flex within 0.2 s, Dance while levitating): only the newest button is lit, exactly one sound source plays, the robot settles/lands first. → Task 10.
2. **Voice or chat interrupts** during Dance or Twerk: the action stops, its music fades out, the button unlights. → Task 10.
3. **Dragging a limb during Twerk, Flex or a song dance**: the drag wins over pins and poses, no NaN, the limb settles back when released. → Task 8.
4. **YouTube unavailable or slow** (blocked, offline, ad or buffering delay before playback): Dance falls back to a synth track; a song dance never runs ahead of a stalled video (choreography follows the player's clock, holding position while it buffers). → Tasks 5 and 7.
5. **Tab hidden while music plays**: music stops/pauses at once; on return the action continues silently until pressed again. → Task 10.

---

### Task 1: Pose module, joint limits and test harness

**Files:**
- Create: `robot-pose.js`, `.vercelignore`, `tests/unit/pose.test.mjs`, `tests/browser/conftest.py`, `tests/browser/test_smoke.py`
- Modify: `mascot.js` (import helpers instead of defining them; add test hook)

**Interfaces:**
- Produces (`robot-pose.js`): `TAU`, `clamp(v,a,b)`, `ease(t)`, `go(x)`, `pulse(b)`, `accent(b, sharp=6)`, `mix(A,B,f)`, `POSE0` (all current fields plus `pinL: 0, pinR: 0, puff: 0`), `P(o)`, `JOINT_LIMITS` (`{ key: [min, max] }`), `clampPose(p) -> Pose`, `poseDelta(a,b) -> number` (largest absolute difference over all keys).
- Produces (`mascot.js`, only when the URL contains `?shaotest`): `window.__shao = { request(name), state(), clearance(), maxFrameDelta(), resetFrameDelta(), poke() }`; `state()` returns `{ action, expr, tint, routine, track, music, songState, lift, facing, pose, bad }` (`track` = current playlist id or null; `music` = any sound playing; `songState` = `"playing"|"paused"|"buffering"|"none"`; `facing` = `rig.rotation.y` mod 2π; `bad` = any joint value NaN).

- [ ] **Step 1: Write the failing tests**
  - `tests/unit/pose.test.mjs`: `clampPose(P({ eL: -3, kL: 3 })).eL === JOINT_LIMITS.eL[0]` and `.kL === JOINT_LIMITS.kL[1]`; `clampPose(POSE0)` deep-equals `POSE0`; `poseDelta(P({ aLz: 0.2 }), POSE0) === 0.2`; `POSE0.pinL === 0 && POSE0.puff === 0`.
  - `tests/browser/conftest.py`: session fixture serving the repo root on a free port; `page` fixture launching Chrome (`CHROME` env or `/usr/bin/google-chrome`) with `--use-angle=swiftshader --enable-unsafe-swiftshader --autoplay-policy=no-user-gesture-required`, setting `sessionStorage.rasIntroSeen = "1"`, opening `/?shaotest`, scrolling `#robot` into view, waiting for `window.__shao` (60 s). A `fake_youtube` fixture injects a fake `window.YT` that records calls and lets the test drive `getCurrentTime()` and player state.
  - `tests/browser/test_smoke.py::test_hook_ready`: `action is None`, `bad is False`, `expr == "neutral"`.
- [ ] **Step 2: Run:** `node --test tests/unit/ && pytest tests/browser/test_smoke.py -q` → FAIL (module missing, no hook).
- [ ] **Step 3: Implement** `robot-pose.js`; in `mascot.js` delete the local `TAU, pulse, accent, go, mix, POSE0, P, clamp, ease` and import them; apply `clampPose` to the frame's target pose before smoothing; add the hook. `JOINT_LIMITS` starts from the existing clamps (`e*: [-2.5, 0.05]`, `k*: [0, 2.3]`, `wLx/wRx: [-1.1, 1.1]`, `wLz/wRz: [-0.6, 0.6]`) plus ranges for every other pose key; widen a range rather than change an existing pose. `clearance()` = smallest signed gap (negative = overlap) between arm segments and torso/head and between any two limbs, from `liveSegs`, `torsoPush`, `segSeg`, `R` (skipping attached segment roots as `contacts()` does). `maxFrameDelta()` = largest `poseDelta` between consecutive applied poses since `resetFrameDelta()`. `.vercelignore`: `docs/`, `tests/`, `tools/`.
- [ ] **Step 4: Run:** same command → PASS.
- [ ] **Step 5: Checkpoint** — `robot-pose.js`, `mascot.js`, `.vercelignore`, `tests/`.

### Task 2: Twerk and Flex poses (pure)

**Files:**
- Create: `robot-actions.js`, `tests/unit/actions.test.mjs`
- Modify: `mascot.js` (move `levitate`'s pose function out, unchanged)

**Interfaces:**
- Produces: `twerkPose(t, te, beat = (t) => t * 2.2) -> Pose`, `flexPose(t, te) -> Pose`, `flexPoseName(t) -> "doubleBiceps"|"sideChest"|"oneArmBicep"|"mostMuscular"|"alternating"`, `levitatePose(t, te) -> Pose`, `ACTION_SPECS = { twerk: { len: Infinity, endLen: 1.1, face: "excited" }, flex: { len: Infinity, endLen: 0.6, face: "smugYellow" }, levitate: { len: 14, endLen: 1.7, face: "excited" } }`. `te` = seconds since stopped (`null` while active); at `te >= endLen` the pose equals `POSE0` (spin may be a multiple of 2π).

- [ ] **Step 1: Write the failing tests** (`tests/unit/actions.test.mjs`)
  - `twerk_turns_away`: `twerkPose(0,null).spin === 0`; `|twerkPose(1.2,null).spin − π| < 1e-6`.
  - `twerk_hands_on_knees_and_bent`: at `t = 1.5`: `pinL === 1 && pinR === 1`, `cX > 0.3`, `dip > 0.25`.
  - `twerk_on_the_beat`: with `beat = t => t * 2`, over `t ∈ [1.5, 3.5]`: `bounce` range ≥ 0.04 and its peaks fall within 0.05 beat of whole beats.
  - `twerk_returns_to_front`: `twerkPose(5, 1.1)` equals `POSE0` within 1e-6 except `spin`, and `spin mod 2π < 1e-6`.
  - `flex_cycles_all_poses`: `flexPoseName(1.3 + 2k)`, `k = 0..4`, gives the five names in order; `flexPoseName(11.3) === "doubleBiceps"`.
  - `flex_pose_shapes`: doubleBiceps (`t=1.3`): `aLz > 1.3, aRz < −1.3, eL < −1.8, eR < −1.8, gL > 0.9`; oneArmBicep (`t=5.3`): exactly one of `eL, eR < −1.8`; mostMuscular (`t=7.3`): `aLz < 0.6, aLx < −0.4, puff > 0.5, uL > 0.1`; alternating (`t ∈ [8.6, 9.8]`): `eL`/`eR` minima ≥ 0.25 s apart.
  - `flex_holds_with_life`: during each hold (`t ∈ [2k+0.7, 2k+1.9]`) `poseDelta(p(t), p(t+0.1)) < 0.12` and some key changes by > 0.005.
  - `all_actions_within_limits_and_smooth`: twerk/flex/levitate, `t ∈ [0,20]` step 1/60 and `te ∈ [0, endLen+0.5]`: `clampPose(p)` deep-equals `p`; `poseDelta(p(t), p(t+1/60)) < 0.25`.
- [ ] **Step 2: Run:** `node --test tests/unit/actions.test.mjs` → FAIL.
- [ ] **Step 3: Implement `robot-actions.js`.** Twerk: turn `0→π` over 0.6 s; from 0.5 s bend over 0.4 s (`cX ≈ 0.45`, `dip ≈ 0.32`) and `pinL/pinR → 1`; hips (`bounce`, `cX`, `roll`) driven by `beat(t)`: sharp up-stroke on each beat plus a half-beat counter-bump; head looks back over the shoulder (`hy ≈ 0.9`). On stop: release pins and straighten over 0.5 s, turn `π→2π` ending at 1.1 s. Flex: 2.0 s per pose (0.6 s move, 1.4 s hold with `puff` breathing and a small shoulder bounce) in the order above; alternating pumps one arm then the other every 0.6 s; stop eases to `POSE0` over 0.6 s. Levitate: the existing function unchanged.
- [ ] **Step 4: Run:** `node --test tests/unit/` → PASS.
- [ ] **Step 5: Checkpoint** — `robot-actions.js`, `mascot.js`, tests.

### Task 3: Toolbar, Twerk/Flex wiring, smug yellow face

**Files:**
- Modify: `index.html` (toolbar), `chatbot.css` (toolbar states), `mascot.js` (ACTIONS, faces, chest puff, `mood()`)
- Test: `tests/browser/test_toolbar.py`

**Interfaces:**
- Consumes: Task 2 exports.
- Produces: `EX.smugYellow`, `TINTS.yellow = (1, 0.82, 0.1)`; `mood()` returns the running action's `face` while it runs.

- [ ] **Step 1: Write the failing tests** (`tests/browser/test_toolbar.py`)
  - `test_buttons`: labels `["Dance","Twerk","Flex","Levitate"]`; no `[data-act=walk]`/`[data-act=jump]`; each button has its own `<svg>`.
  - `test_toggle_independent`: click Flex → only Flex `aria-pressed="true"`, `action == "flex"`; click again → none pressed, `action is None` within 1.5 s. Same for Twerk.
  - `test_flex_face`: 1 s into Flex `expr == "smugYellow"`, `tint > 0.8`; `poke()` → `angry`, back to `smugYellow` within 4 s; after stopping `expr == "neutral"`, `tint < 0.05` within 2 s.
  - `test_twerk_faces_away`: 1.5 s in `|facing − π| < 0.2`; 2 s after stopping `facing < 0.2` or `> 2π − 0.2`.
- [ ] **Step 2: Run:** `pytest tests/browser/test_toolbar.py -q` → FAIL.
- [ ] **Step 3: Implement.** Twerk (`data-act="twerk"`) and Flex (`data-act="flex"`) buttons with their own icons in the toolbar's 24×24 stroke style (Twerk: a peach outline with motion ticks; Flex: a flexed arm). CSS: remove `walk`/`jump` rules, add active animations `abShake` and `abPump`, keep the hover lift. `ACTIONS` from `ACTION_SPECS`; `len: Infinity` runs until stopped. `EX.smugYellow`: half-lidded eyes (`eLy 0.5, eRy 0.72`), brow tilt `0.14`, crooked grin `mr 0.32`, `tint "yellow", tAmt 1`, chin up `hp −0.08`. `puff`: `chestP.scale.set(1 + 0.05·puff·w, 1, 1 + 0.05·puff·w)`.
- [ ] **Step 4: Run:** `pytest tests/browser/test_toolbar.py tests/browser/test_smoke.py -q` → PASS.
- [ ] **Step 5: Checkpoint** — `index.html`, `chatbot.css`, `mascot.js`, tests.

### Task 4: Generic choreography for the synth tracks (pure)

**Files:**
- Create: `robot-dance.js`, `tests/unit/dance.test.mjs`
- Modify: `mascot.js` (remove `DANCES`, `TA_DA`; import them)

**Interfaces:**
- Produces: `ROUTINES` (the 7 existing dances moved unchanged, now `(b, k = 1) => Pose`, plus `sideStep`, `shuffle`, `bodyWave`, `shoulderRoll`, `handJive`, `spinTurn`, `freestyle`), `TA_DA`, `class Choreographer { constructor({ random = Math.random } = {}); pose(b): Pose; routineAt(b): string; intensityAt(b): number }`. The cells in `ROUTINES` are reused by the song choreographies (Task 6).

- [ ] **Step 1: Write the failing tests** (seeded `mulberry32(7)`)
  - `phrases_on_the_bar`: routine changes only at multiples of 8 beats; phrase lengths ∈ {8, 16}.
  - `no_repeats_and_variety`: 40 phrases, no routine follows itself; 200 phrases, all 14 appear; `intensityAt` ∈ [0.7, 1.15] with ≥ 3 distinct values.
  - `smooth_transitions`: `b ∈ [0, 400]` step 0.02: `poseDelta(pose(b), pose(b+0.02)) < 0.3`.
  - `within_limits`: every routine at `k ∈ {0.7, 1, 1.15}`, `b ∈ [0, 32]` step 0.05: `clampPose(p)` deep-equals `p`.
  - `weight_on_standing_leg`: in `sideStep` and `shuffle`, `lLz > 0.05 ⇒ shift < 0` and `lRz < −0.05 ⇒ shift > 0` (the `groove` convention).
  - `moves_present`: `spinTurn` reaches `|spin| ≥ 2π − 0.05` within 16 beats; `bodyWave` peaks `hx`, then `cX`, then `shift`, ≥ 0.1 beat apart; `shoulderRoll` alternates `uL/fL` with `uR/fR`; `handJive` has `pL` or `pR` > 0.5 and `gL < 0.2` at some beats; `shuffle` alternates `kL`/`kR` every half beat.
- [ ] **Step 2: Run:** `node --test tests/unit/dance.test.mjs` → FAIL.
- [ ] **Step 3: Implement.** Lazy, memoised phrase plan from `random` (routine ≠ previous; 16 beats for `spinTurn`, `bodyWave`, `freestyle`, else 8 or 16; intensity per phrase); cross-fade over each phrase's last beat with `mix(·,·,go(·))`; `freestyle` stitches seeded 2-beat cells from the others; every routine keeps the body over the standing leg and dips on the beat.
- [ ] **Step 4: Run:** `node --test tests/unit/` → PASS.
- [ ] **Step 5: Checkpoint** — `robot-dance.js`, `mascot.js`, tests.

### Task 5: Song player, song list and cue recorder

**Files:**
- Create: `song-player.js`, `songs.js`, `tools/cue-recorder.html`, `tests/unit/songs.test.mjs`, `tests/browser/test_song_player.py`
- Modify: `chatbot.css` (player card), `index.html` (player slot in the robot stage)

**Interfaces:**
- Produces (`songs.js`): `SONGS: Song[]` and `TWERK_SONG: Song`, where `Song = { id, title, artist, videoId, start, bpm, downbeat, sections: { beat: number, part: "intro"|"verse"|"pre"|"chorus"|"bridge"|"break"|"outro" }[], endBeat }` (`start` = seconds where playback begins — for Baby Got Back, where the opening line begins; `downbeat` = song seconds of beat 0); `beatFromTime(songSec: number|null, song: Song|{bpm}, fallbackSec: number) -> number` (song clock when present, else `fallbackSec · bpm/60`).
- Produces (`song-player.js`): `createSongPlayer(slotEl) -> { play(song): Promise<boolean>, stop(fade = 0.6): void, time(): number|null, state: "playing"|"paused"|"buffering"|"none" }` (`time()` = the player's current song time; `null` unless playing).

- [ ] **Step 1: Write the failing tests**
  - `tests/unit/songs.test.mjs`: 7 dance songs with the titles above plus `TWERK_SONG.title === "Baby Got Back"`; ids unique; every song has `bpm` 60–180, `sections` sorted by beat starting at 0, at least one `chorus`, `endBeat` > last section beat; `beatFromTime(2 + 0.5, { bpm: 120, downbeat: 0.5 }, 99) === 4`; `beatFromTime(null, { bpm: 120 }, 1.5) === 3`.
  - `tests/browser/test_song_player.py` (with `fake_youtube`): `test_play_loads_official_video`: `play(song)` → fake got `loadVideoById({ videoId: song.videoId, startSeconds: song.start })`, card visible, `state == "playing"`; `test_stop_fades_and_hides`: `stop()` → volume ramps to 0 then `pauseVideo()`, card hidden within 1 s; `test_buffering_reported`: fake state BUFFERING → `state == "buffering"` and `time()` stops advancing; `test_blocked`: `YT` never loads → `play()` resolves `false` within 4 s, no page error.
- [ ] **Step 2: Run:** `node --test tests/unit/songs.test.mjs && pytest tests/browser/test_song_player.py -q` → FAIL.
- [ ] **Step 3: Implement.** One player instance, created lazily on the first press inside the click (so the browser allows sound); `host: "https://www.youtube-nocookie.com"`, `playerVars: { controls: 0, modestbranding: 1, rel: 0, playsinline: 1 }`; card ≥ 200×200 px beside the robot, with the song title. `tools/cue-recorder.html`: pick a song, play its official video, press Space on every beat for 16+ beats (median interval → `bpm`, first tap → `downbeat`) and number keys to mark `verse`/`chorus`/`bridge`/… at the current beat; it prints the cue sheet as JSON to paste into `songs.js`. Fill `songs.js` with the confirmed video ids and the recorded cue sheets.
- [ ] **Step 4: Run:** same command → PASS.
- [ ] **Step 5: Checkpoint** — `song-player.js`, `songs.js`, `chatbot.css`, `index.html`, `tools/`, tests.

### Task 6: Song-specific choreography (pure)

**Files:**
- Create: `robot-songs.js`, `tests/unit/songs-dance.test.mjs`

**Interfaces:**
- Consumes: `ROUTINES` cells (Task 4), `Song` (Task 5).
- Produces: `SONG_MOVES` (per song id: named cells `(b, k) => Pose`, each 4 or 8 beats, and one or more signature poses), `SONG_PLANS` (per song id and section part: the ordered list of cell names danced in that part), `class SongDance { constructor(song); pose(b): Pose; moveAt(b): string }`.

Choreography per song (cells listed are the minimum; each song gets its own cells, not just reused generic ones):
- **Beat It:** snap-and-walk with sharp finger snaps on 2 and 4; low kick with a point; shoulder/head isolations on accents; fist-clenched arm swings; chorus ends on a crouched signature pose.
- **Uptown Funk:** side step-together with the "pointing" hands, shoulder bounces alternating left/right, hip rolls, a funky strut, a confident freeze pose on the big hit.
- **Party Rock Anthem:** running-man shuffle, T-step, heel-toe, bouncing in place, arms pumping; chorus is the shuffle.
- **Sweet Dreams:** robotic isolations (moves that hit and hold), slow body waves, synchronized arm sweeps, a head-tilt signature pose.
- **I Gotta Feeling:** side steps with bounces, hands-up celebration on the chorus, clap-overhead, fist pumps on build-ups.
- **Boogie Wonderland:** disco point (up and across), hustle steps, rolling arms, spins with arms out.
- **Do You Remember:** retro footwork, arm swings and rhythmic body movement, shaped to the version Ralph confirms.

- [ ] **Step 1: Write the failing tests** (`tests/unit/songs-dance.test.mjs`, using each song's cue sheet)
  - `each_song_has_its_own_moves`: every song has ≥ 5 cells, ≥ 1 signature pose, and ≥ 3 cells not shared with any other song.
  - `structure_follows_sections`: `moveAt(b)` changes only on 4-beat boundaries; every `chorus` section of a song dances the same cell sequence (recognizable hook); verses don't repeat the same cell twice in a row; the whole song (`0 … endBeat`) never repeats one cell more than 4 times in a row.
  - `signature_on_accents`: each song's signature pose is reached (`poseDelta < 0.08`) on the last beat of at least one chorus.
  - `smooth_and_limited`: `b ∈ [0, endBeat]` step 0.02: `poseDelta(pose(b), pose(b+0.02)) < 0.3` (Sweet Dreams robotic hits: `< 0.45`), and `clampPose(p)` deep-equals `p`.
  - `weight_on_standing_leg`: all cells with steps follow the `lLz/lRz ⇒ shift` rule from Task 4.
  - `song_signatures`: Beat It has a cell with `lLx < −0.6` or `lRx < −0.6` together with `pL` or `pR > 0.5`; Party Rock's chorus alternates `kL`/`kR` every half beat; Sweet Dreams has holds (pose changes < 0.02 for ≥ 0.25 beat) separated by fast hits (≥ 0.3 change within 0.15 beat); Uptown Funk alternates `uL`/`uR` peaks each beat and has `roll` hip rolls; Boogie Wonderland reaches `|spin| ≥ 2π − 0.05` and has a raised point (`aRz < −2.2` with `pR > 0.5` or mirrored); I Gotta Feeling's chorus has both arms up (`aLz > 2.2 && aRz < −2.2`) with `bounce > 0` on beats.
- [ ] **Step 2: Run:** `node --test tests/unit/songs-dance.test.mjs` → FAIL.
- [ ] **Step 3: Implement `robot-songs.js`.** `SongDance` maps each beat to the section from the cue sheet, steps through that part's plan, cross-fades between cells over half a beat, and lands the signature pose on section-ending accents.
- [ ] **Step 4: Run:** `node --test tests/unit/` → PASS.
- [ ] **Step 5: Checkpoint** — `robot-songs.js`, tests.

### Task 7: Dance with the expanded playlist

**Files:**
- Modify: `robot-music.js` (endless play, `playing` flag), `mascot.js` (`startDance`, `stopDance`, `dancePose`, frame loop)
- Test: `tests/browser/test_dance.py`

**Interfaces:**
- Consumes: `Choreographer` (Task 4), `SONGS`, `beatFromTime`, `createSongPlayer` (Task 5), `SongDance` (Task 6).
- Produces: playlist ids = 4 synth track names + 7 song ids; `RASMusic.start(Infinity)` plays until `stop()`; `RASMusic.playing: boolean`.
- Produces (test hook): `__shao.request("dance", { track })` forces a playlist entry (tests only).

- [ ] **Step 1: Write the failing tests** (`tests/browser/test_dance.py`, with `fake_youtube`)
  - `test_random_no_repeat`: 12 presses (start, wait 1 s, stop, wait 1 s): `track` never equals the previous one; ≥ 6 distinct tracks seen.
  - `test_song_dance_follows_player`: force a song (`__shao.request("dance", { track: "beat-it" })`): fake time advanced 5 s → `routine` equals `new SongDance(song).moveAt(beatFromTime(...))` for that time; fake BUFFERING for 2 s → pose stays within 0.05 of its last value.
  - `test_synth_dance_runs_until_stopped`: force a synth track: after 25 s still dancing, `music is True`, `routine` took ≥ 2 values.
  - `test_stop_and_resume`: stop → `music is False` within 1 s, `action is None` within 2 s; press again → music on within 1 s (a new random track).
  - `test_youtube_blocked_falls_back`: no `YT` → the dance picks a synth track within 4 s and runs; no page error.
  - `test_no_sound_at_all`: `RASMusic.start` returns `null` and no `YT` → dance still runs at 112 bpm.
- [ ] **Step 2: Run:** `pytest tests/browser/test_dance.py -q` → FAIL.
- [ ] **Step 3: Implement.** On press pick a random playlist entry ≠ last; a song → `songPlayer.play(song)` and `SongDance`, beat = `beatFromTime(player.time(), song, elapsed)` each frame (hold the beat while buffering); a synth track → `RASMusic.start(Infinity)` and `Choreographer`. A song that fails to start falls back to a synth track. The song's dance ends with its outro/signature when the song reaches `endBeat`, then the next random track starts (Dance stays on until pressed). Stopping or interrupting fades whichever source is playing over 0.6 s.
- [ ] **Step 4: Run:** `pytest tests/browser/test_dance.py -q` → PASS.
- [ ] **Step 5: Checkpoint** — `robot-music.js`, `mascot.js`, tests.

### Task 8: Hands on knees, collisions and smoothness

**Files:**
- Modify: `mascot.js` (arm pinning through the existing IK)
- Test: `tests/browser/test_physics.py`

**Interfaces:**
- Consumes: `pinL`, `pinR`; existing `IK`, `stepIK`, `solveArm`, `solveWithCollisions`, `endPoint`.
- Produces: `pinHand(kind: "armL"|"armR", world: Vector3, weight: number)` — drives that arm's IK toward `world` with collisions; a held (dragged) limb ignores pins. `state()` gains `handKnee: [dL, dR]`.

- [ ] **Step 1: Write the failing tests** (`tests/browser/test_physics.py`)
  - `test_hands_on_knees`: 2 s into Twerk, `handKnee[0] < 0.09 && handKnee[1] < 0.09`.
  - `test_no_overlap_during_actions`: twerk 6 s, flex 11 s, levitate 6 s, a synth dance 12 s and each song dance for 30 s of fake player time, sampled every 0.1 s: `clearance() > −0.015`.
  - `test_no_snapping`: Dance 3 s → Flex 3 s → Twerk 3 s → Levitate 4 s → stop: `maxFrameDelta() < 0.35`, `bad` never true.
  - `test_drag_during_actions`: during Twerk, then during a song dance, drag the left hand 120 px up for 1 s: `bad` false, the hand moves ≥ 60 px on screen, and 2 s after release (Twerk) `handKnee[0] < 0.09` again.
- [ ] **Step 2: Run:** `pytest tests/browser/test_physics.py -q` → FAIL.
- [ ] **Step 3: Implement.** Per frame, for `pin·w > 0.01` and the arm not held: target = same-side knee world position plus a small forward/outward offset; `pinHand` feeds `solveArm` with `IK[kind].w = pin`. Fix any failing `clearance` by changing the offending pose values, not the test; raise smoothing only if `maxFrameDelta` fails at a switch.
- [ ] **Step 4: Run:** `pytest tests/browser/ -q` → PASS.
- [ ] **Step 5: Checkpoint** — `mascot.js`, tests.

### Task 9: Twerk music

**Files:**
- Modify: `mascot.js` (start/stop the song with Twerk, beat sync)
- Test: `tests/browser/test_twerk_music.py`

**Interfaces:**
- Consumes: `TWERK_SONG`, `beatFromTime`, the shared song player (Task 5); `twerkPose(t, te, beat)` (Task 2).

- [ ] **Step 1: Write the failing tests** (with `fake_youtube`)
  - `test_plays_from_opening_line`: Twerk → `loadVideoById({ videoId: TWERK_SONG.videoId, startSeconds: TWERK_SONG.start })`, `songState == "playing"`; pressing Twerk again later starts from `start` again.
  - `test_hips_on_the_song_beat`: fake time stepped through 4 beats → `bounce` peaks within 0.05 beat of `beatFromTime` whole beats.
  - `test_stops_on_switch_or_stop`: Twerk → Flex: paused within 1 s, card hidden; Twerk → Twerk: paused.
  - `test_embed_blocked`: no `YT` → Twerk runs at its default tempo, `songState == "none"`, no page error.
- [ ] **Step 2: Run:** `pytest tests/browser/test_twerk_music.py -q` → FAIL.
- [ ] **Step 3: Implement.** Starting Twerk stops any dance music and plays `TWERK_SONG`; `mascot.js` passes `beat = t => beatFromTime(player.time(), TWERK_SONG, t)` to `twerkPose`; starting anything else or stopping fades the song.
- [ ] **Step 4: Run:** `pytest tests/browser/ -q` → PASS. Manual check with real YouTube in a normal browser: the opening line starts within ~0.5 s of the press; hip bumps land on the beat.
- [ ] **Step 5: Checkpoint** — `mascot.js`, tests.

### Task 10: State management, interruptions, Levitate and mobile

**Files:**
- Modify: `mascot.js` (interrupt rules)
- Test: `tests/browser/test_states.py`

- [ ] **Step 1: Write the failing tests** (with `fake_youtube`)
  - `test_rapid_switch`: Twerk, Flex 0.2 s later, Dance 0.2 s later → after 2 s only Dance lit, `action == "dance"`, exactly one source playing (`songState` and `RASMusic.playing` not both true), `bad` false.
  - `test_levitate_lands_first`: Levitate; after 2.5 s `lift > 0.25` and flames visible; press Twerk → Twerk lit (queued) and `lift < 0.01` before `action == "twerk"`; stop → lands.
  - `test_voice_and_chat_interrupt`: during Dance, then Twerk: dispatch `rasbot:speaking {on:true}` → music off within 1 s, button unlit; same when the chat panel opens.
  - `test_tab_hidden`: during a song dance and during Twerk, `visibilitychange` with `document.hidden = true` → song paused within 0.5 s, no error.
  - `test_idle_never_overrides`: Flex for 12 s with no input → `state()` gains `gesture`, stays `None`.
  - `test_mobile`: 390×844 with touch: toolbar visible; tapping each button starts its action; tapping again stops it; the player card fits on screen.
- [ ] **Step 2: Run:** `pytest tests/browser/test_states.py -q` → FAIL where behaviour is missing.
- [ ] **Step 3: Implement** the missing rules: Twerk and Flex stop on voice/chat like Dance; a hidden tab pauses the song player; queued switches stop stale music; idle moves stay blocked while any action runs.
- [ ] **Step 4: Run:** `node --test tests/unit/ && pytest tests/browser/ -q` → all PASS.
- [ ] **Step 5: Checkpoint** — `mascot.js`, tests; give Ralph the push commands.

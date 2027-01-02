# Robot Action Controls, Animations & Physics – Complete Update

Upgrade the existing interactive robot by refining its action toolbar, introducing new animations, improving dance choreography, and maintaining realistic collision physics.

## 1. Action Toolbar

Update the existing vertical action toolbar with the following four actions:

1. **Dance** – Human-like dance choreography with multiple dance sequences.
2. **Twerk** – An exaggerated, funny twerking animation.
3. **Flex** – Multiple bodybuilding poses with a smug yellow facial expression.
4. **Levitate** – Rocket-powered flight using boosters attached to the robot's feet.

### Toolbar Requirements
- Remove the existing Walk and Jump actions completely.
- Replace Walk with Twerk.
- Replace Jump with Flex.
- Give each action its own recognizable icon and label.
- Maintain the existing toolbar placement and visual design.
- Highlight the currently active action.
- Add subtle hover effects and interactive animations.
- Ensure actions can be activated and deactivated independently.

## 2. Dance – Advanced Human-Like Choreography

Completely improve the existing Dance animation.

### Dance Movements
Introduce more complicated dance routines inspired by real human performers.

Include:
- Footwork patterns and side steps.
- Shuffling and coordinated leg movements.
- Hip movements and body waves.
- Shoulder rolls and arm swings.
- Hand gestures and coordinated upper-body movements.
- Body turns and occasional spins.
- Freestyle movements and unexpected dance steps.

### Animation Behavior
- Create multiple dance sequences instead of relying on one repetitive loop.
- Randomly transition between different choreography patterns.
- Vary movement speed, rhythm, and intensity.
- Incorporate natural weight shifting and balance adjustments.
- Coordinate the head, shoulders, torso, arms, hips, knees, and feet.
- Make transitions smooth and continuous.

### Automatic Dance Music
- Automatically play dance music whenever Dance is activated.
- Synchronize the choreography with the music.
- Stop or smoothly fade out the music when Dance is deactivated or interrupted.
- Automatically resume the music when Dance is activated again.
- Do not add a separate music toggle button.

## 3. Twerk – Replace Walk

Create a funny, exaggerated twerking animation.

### Animation Sequence
1. The robot turns around, facing away from the viewer.
2. It bends both knees and leans forward slightly.
3. It places both hands on its knees.
4. It rapidly moves its hips and backside up and down.
5. It maintains a fast, rhythmic, exaggerated movement while active.
6. When deactivated, it smoothly returns to its original standing position and faces the viewer.

### Animation Requirements
- Make the movement energetic and comedic.
- Add natural body momentum and coordinated movement.
- Ensure the animation loops seamlessly.
- Maintain proper joint constraints and collision physics.
- Prevent unnatural stretching or body-part intersections.

## 4. Flex – Replace Jump

Introduce a bodybuilding-inspired animation that makes the robot show off its muscles.

### Flexing Poses

Include multiple poses:

- Double Biceps Pose.
- Side Chest Pose.
- One-Arm Bicep Flex.
- Most Muscular Pose.
- Alternating Left and Right Arm Flexes.

### Animation Behavior
- Transition smoothly between different poses.
- Add brief pauses to emphasize each pose.
- Include subtle chest expansion, shoulder movements, and body adjustments.
- Add natural movement and exaggerated confidence.
- Avoid stiff or repetitive movements.

### Smug Yellow Facial Expression

Introduce a new facial expression specifically for the Flex action.

- Change the robot's face to a smug yellow expression.
- Give it a playful, overly confident personality.
- Keep the expression synchronized with the flexing animation.
- Restore its default facial expression when Flex is deactivated.

The robot should look hilariously confident while showing off its muscles.

## 5. Levitate – Rocket-Powered Flight

Keep the existing Levitate action and enhance its functionality if necessary.

- Attach visible rocket boosters to both feet.
- Generate realistic flames and smoke.
- Animate the robot lifting smoothly into the air.
- Add propulsion effects while airborne.
- Include a smooth landing animation when deactivated.
- Maintain proper positioning and physics throughout the animation.

## 6. Physics, Collision Detection & Joint Constraints

Preserve and improve the existing physics system across all animations.

- Maintain collision detection between individual robot body parts.
- Prevent body parts from passing through or overlapping one another.
- Apply realistic joint constraints and movement limitations.
- Maintain natural body proportions and connected joints.
- Prevent arms, legs, hands, and feet from stretching unnaturally.
- Ensure physics remain stable during fast movements.
- Avoid jittering, sudden snapping, or teleportation.
- Make body parts respond naturally to physical interactions.

## 7. Animation Priority & State Management

Ensure all actions work together without conflicting.

- Only one primary action should be active at a time.
- Switching actions should smoothly interrupt the previous animation.
- Restore the appropriate idle pose when an action is deactivated.
- Facial expressions should synchronize with their corresponding actions.
- Prioritize interactive reactions when necessary.
- Prevent idle animations from overriding active actions.
- Ensure dance music stops when switching away from Dance.

## 8. Performance & Final Requirements

- Maintain smooth and responsive animations.
- Preserve the robot's original character design, proportions, and personality.
- Keep all existing poke interactions and angry facial reactions.
- Preserve existing mouse interactions and dragging functionality.
- Ensure all animations work across desktop and mobile devices.
- Avoid breaking existing controls and interactions.

**IMPORTANT:** Do not simplify the animations into basic repetitive movements. The goal is to give the robot a more expressive personality, realistic movement mechanics, and entertaining animations. Each action should feel distinct, polished, and responsive while preserving the existing physics and interactions.
---

## Addendum (Ralph, 2026-12-30 16:39): Twerk – Music Synchronization

- Automatically play Sir Mix-A-Lot's "Baby Got Back" whenever the Twerk action is activated.
- Start playback at the beginning of the song's recognizable opening line.
- Synchronize the robot's twerking movements with the music's rhythm and beat.
- Keep the music playing while the Twerk animation is active.
- Automatically stop or fade out the music when Twerk is deactivated or another action is selected.
- Do not add a separate music control button.
- Use a properly licensed music source or an authorized audio embed. Do not reproduce or distribute the copyrighted recording without permission.

---

## Addendum 2 (Ralph, 2026-12-30 16:48): Dance – Expanded Playlist & Song-Specific Choreography

1. Add to the existing Dance playlist: Do You Remember; I Gotta Feeling; Boogie Wonderland; Beat It; Sweet Dreams; Party Rock Anthem (https://open.spotify.com/track/7pxsJ58q58VXl51ancla2x); Uptown Funk.
2. Song-specific movements:
   - Do You Remember: energetic retro-inspired choreography, coordinated footwork, arm swings, rhythmic body movements.
   - I Gotta Feeling: upbeat party dancing, side steps, bouncing, celebratory gestures.
   - Boogie Wonderland: disco choreography, rhythmic footwork, spins, expressive arms.
   - Beat It: Michael Jackson-inspired movements, sharp footwork, coordinated arm gestures, body isolations.
   - Sweet Dreams: electronic dance movements, robotic gestures, synchronized arms, body waves.
   - Party Rock Anthem: shuffle footwork, energetic bouncing, recognizable party-dance moves.
   - Uptown Funk: funky footwork, shoulder movements, confident poses, hand gestures, hip movements.
3. Recreate each song's recognizable steps as closely as the robot allows; not generic random dancing; several sequences per song; sync important moves to beats, accents and transitions; include signature poses; keep proportions and physics.
4. Random song on each Dance press, avoid consecutive repeats, load that song's choreography, keep music and animation in sync, fade out on stop/interrupt, no music toggle button.
5. Smooth transitions, weight shifting, whole-body coordination, no short repeating loops, keep collisions and joint limits; complete routines.
Use properly licensed recordings or authorized audio sources.

## Addendum (Dec 30, Ralph): chorus-only runs and Macarena

- **Chorus only.** Each Dance press plays only the chorus of the selected song (the first chorus on its cue sheet,
  from where it starts to where the next part begins). That chorus is one complete dance run: the robot dances the
  song's chorus moves, lands its signature pose on the last beat, and stops by itself. Pressing Dance again picks
  another track (never the same one twice in a row). Synth tracks run 32 beats (about as long as a chorus), ending on the ta-da.
- **Macarena** (Los del Río, Bayside Boys Remix) joins the playlist. Chorus: the Macarena itself, one hand per beat
  (arms out, palms up, opposite shoulders, behind the head, opposite front hips, back pockets, three hip circles,
  hop and a quarter turn), four rounds, so a chorus ends facing the front again. Verses: rumba steps, hip sways, claps.
  It plays only from the rights holder's official upload, once its video ID is confirmed and its cue sheet recorded.

## Addendum (Dec 31, Ralph): real songs, now

- **Dance plays the real songs only:** the official videos (vocals and all, the whole song, from the top), never generated
  beats. The synth tracks are gone from Dance (robot-music.js is no longer loaded). A run lasts until the video ends.
  This replaces the chorus-only runs.
- **Twerk plays "Baby Got Back"** (official video) from the start of the action; it starts again if it ends mid-twerk,
  and stops when Twerk stops or another action starts.
- **Songs play as soon as they have their official video.** Until a song's cue sheet is recorded, the robot dances on
  the song's published tempo with estimated sections; recording a cue sheet (tools/cue-recorder.html) makes the sync exact.
- **No silent failures:** YouTube's player is set up when the robot section comes on screen, so a press starts the song
  inside the click. If a song can't load, the card says so (and the robot keeps dancing on the song's tempo); if the
  browser blocks autoplay, the card asks for a tap on the video.
- (Dec 31) Macarena removed from the playlist (Ralph). Baby Got Back starts at 0:29, Beat It at 0:45, Party Rock Anthem at 1:54.
- (Dec 31) Turntable: during Dance and Twerk the robot stands on a round platform (dark disc, glowing red rim and spokes)
  that grows in and turns one full circle every 12 s; when the move ends it brings the robot back to face the front and
  shrinks away. Flex and Levitate stay still.
- (Dec 31) Head bonk is red-faced (shocked, then dizzy). While dancing the head grooves more (a nod on each beat,
  looking side to side over two bars, tilting with the bar) and the face changes every two bars
  (excited, happy, laughing, wink, smug). The song card is 218 px wide so the 200×200 video sits inside it.
- (Dec 31) Twerk: a fast butt wiggle (side to side, twice a beat) and squatting lower every other beat, hands kept on
  the knees. More dance moves: two new ones (cabbage patch, sprinkler) and the robot's general routines (floss, raise
  the roof, side step, shoulder roll, hand jive, spin turn, groove, jog, body wave, disco) mixed into each song's intro,
  verses, pre-chorus, bridge and outro; every song now dances at least 8 different moves. Choruses keep each song's hook.

## Addendum: scrolling back up, and the grid/carousel switch (2026-12-31)

Three causes, all in the section swipes / ScrollTrigger measurements (script.js), all with browser tests in
tests/browser/test_work_toggle.py:

1. **Borrowed letters re-wrapped text.** A swipe wrapped each letter it borrowed in a span; that changed line
   breaks ("Creative Design & AI-Powered Content" went to 3 lines at 1520 px), so after one pass down the page was
   48 px taller than ScrollTrigger had measured. Now the letters are hidden in place with a CSS text highlight
   (`::highlight(sw-off)` in swipe.css); browsers without the Highlight API keep the old span route.
2. **Nothing re-measured late size changes.** A ResizeObserver watches what's inside every section (pinned
   sections have their height locked, so the sections themselves can't be watched) and runs
   `ScrollTrigger.refresh()` once scrolling has settled. It fires zero times during normal scrolling.
3. **A re-measure un-hid finished swipes.** `ScrollTrigger.refresh()` replays the swipes and a finished swipe
   replayed without updating its clip, so Services showed through over Selected work on the way back up. Clips
   are now re-applied after every refresh.

carousel.js: switching grid/carousel re-measures and then keeps Selected work at the same spot on screen.

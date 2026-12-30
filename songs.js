/* The licensed songs Shao Shao dances to. They play ONLY through each rights holder's official YouTube
   upload (song-player.js), never from a copy on this site.

   Each song's cue sheet says where the song is on the beat grid:
     videoId   the official upload's id ("" = not confirmed yet: the song stays off)
     start     seconds into the video where playback begins (past any intro skit)
     bpm       tempo; downbeat = video seconds of beat 0
     sections  where each part starts, in beats from the downbeat; endBeat = where the song ends
               (a Dance run plays only the first chorus: chorusOf)
     recorded  true once the cue sheet was recorded by ear with tools/cue-recorder.html
   A song plays (and joins the Dance playlist) once it has its official videoId; until its cue sheet is recorded
   the robot dances on the song's published tempo with estimated sections (recording makes the sync exact).
   Until then the values below are estimates (tempo from published sources, a typical song structure),
   good enough to build and test the choreography, not to play the song in sync. */

// a typical pop structure, in bars of 4 beats, repeated to fill the song's length
function sections(total, plan = [["intro", 8], ["verse", 16], ["pre", 8], ["chorus", 16], ["verse", 16], ["pre", 8], ["chorus", 16], ["bridge", 16], ["chorus", 16]]) {
  const out = []; let beat = 0;
  for (const [part, bars] of plan) { if (beat >= total - 16) break; out.push({ beat, part }); beat += bars * 4; }
  out.push({ beat: Math.min(beat, total - 16), part: "outro" });
  return out;
}
const song = (o) => {
  const endBeat = Math.round(o.seconds * o.bpm / 60);
  return { start: 0, downbeat: 0, recorded: false, sections: sections(endBeat, o.plan), endBeat, ...o };
};

export const SONGS = [
  song({ id: "macarena", title: "Macarena", artist: "Los del Río (Bayside Boys Remix)", videoId: "zWaymcVmJ-A", bpm: 103, seconds: 231 }),
  song({ id: "do-you-remember", title: "Do You Remember", artist: "Jay Sean ft. Sean Paul & Lil Jon", videoId: "", bpm: 126, seconds: 210 }),
  song({ id: "i-gotta-feeling", title: "I Gotta Feeling", artist: "The Black Eyed Peas", videoId: "uSD4vsh1zDA", bpm: 128, seconds: 289 }),
  song({ id: "boogie-wonderland", title: "Boogie Wonderland", artist: "Earth, Wind & Fire with The Emotions", videoId: "god7hAPv8f0", bpm: 132, seconds: 289 }),
  song({ id: "beat-it", title: "Beat It", artist: "Michael Jackson", videoId: "oRdxUFDoQe0", bpm: 139, seconds: 258 }),
  song({ id: "sweet-dreams", title: "Sweet Dreams (Are Made of This)", artist: "Eurythmics", videoId: "qeMFqkcPYcg", bpm: 126, seconds: 215 }),
  song({ id: "party-rock-anthem", title: "Party Rock Anthem", artist: "LMFAO ft. Lauren Bennett & GoonRock", videoId: "KQ6zr6kCPj8", bpm: 130, seconds: 263 }),
  song({ id: "uptown-funk", title: "Uptown Funk", artist: "Mark Ronson ft. Bruno Mars", videoId: "OPf0YbXqDm0", bpm: 115, seconds: 270 }),
];

// Twerk: starts where the song's opening line begins (start), keeps the hips on its beat
export const TWERK_SONG = song({ id: "baby-got-back", title: "Baby Got Back", artist: "Sir Mix-A-Lot", videoId: "X53ZSxkQ3Ho", bpm: 133, seconds: 261, start: 29, downbeat: 29,   // (Ralph: start at 0:29)
  plan: [["intro", 4], ["verse", 16], ["chorus", 8], ["verse", 16], ["chorus", 8], ["verse", 16], ["chorus", 8]] });

export const isPlayable = (s) => !!(s && s.videoId);   // its official video is known (a recorded cue sheet makes the sync exact)
export const playableSongs = (list = SONGS) => list.filter(isPlayable);

// where the music is, in beats: from the song's own clock when it plays, else from the time since it started
export function beatFromTime(songSec, s, fallbackSec) {
  if (songSec === null || songSec === undefined) return fallbackSec * s.bpm / 60;
  return (songSec - (s.downbeat || 0)) * s.bpm / 60;
}

// one dance run = the song's first chorus: where it starts and ends, in beats (on the bar) and in video seconds
export function chorusOf(s) {
  const i = s.sections.findIndex((x) => x.part === "chorus");
  const start = Math.round(s.sections[i].beat / 4) * 4;
  const end = i + 1 < s.sections.length ? Math.round(s.sections[i + 1].beat / 4) * 4 : s.endBeat;
  const sec = (b) => (s.downbeat || 0) + b * 60 / s.bpm;
  return { start, end, startSec: sec(start), endSec: sec(end) };
}

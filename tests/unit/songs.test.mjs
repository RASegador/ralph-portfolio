import { test } from "node:test";
import assert from "node:assert/strict";
import { SONGS, TWERK_SONG, beatFromTime, playableSongs, chorusOf } from "../../songs.js";

const TITLES = ["Do You Remember", "I Gotta Feeling", "Boogie Wonderland", "Beat It", "Sweet Dreams (Are Made of This)", "Party Rock Anthem", "Uptown Funk"];

test("the seven dance songs and the twerk song are listed", () => {
  assert.deepEqual(SONGS.map((s) => s.title).sort(), [...TITLES].sort());
  assert.equal(TWERK_SONG.title, "Baby Got Back");
  const ids = [...SONGS, TWERK_SONG].map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("every song has a usable cue sheet", () => {
  for (const s of [...SONGS, TWERK_SONG]) {
    assert.ok(s.bpm >= 60 && s.bpm <= 180, `${s.id} bpm ${s.bpm}`);
    assert.equal(s.sections[0].beat, 0, `${s.id} starts at beat 0`);
    for (let i = 1; i < s.sections.length; i++) assert.ok(s.sections[i].beat > s.sections[i - 1].beat, `${s.id} sections sorted`);
    assert.ok(s.sections.some((x) => x.part === "chorus"), `${s.id} has a chorus`);
    assert.ok(s.endBeat > s.sections[s.sections.length - 1].beat, `${s.id} endBeat`);
    assert.ok(typeof s.videoId === "string" && typeof s.start === "number" && typeof s.downbeat === "number", s.id);
  }
});

test("every song with its official video plays (a cue sheet only sharpens the sync)", () => {
  for (const s of playableSongs()) assert.ok(s.videoId, s.id);
  const fake = [{ id: "a", recorded: true, videoId: "x" }, { id: "b", recorded: false, videoId: "y" }, { id: "c", recorded: true, videoId: "" }];
  assert.deepEqual(playableSongs(fake).map((s) => s.id), ["a", "b"]);
  // Ralph's official videos (Macarena taken out at his request); Do You Remember waits for its link
  assert.deepEqual(playableSongs().map((s) => s.id).sort(), ["beat-it", "boogie-wonderland", "i-gotta-feeling", "party-rock-anthem", "sweet-dreams", "uptown-funk"]);
  assert.equal(TWERK_SONG.videoId, "X53ZSxkQ3Ho");
});

test("beats come from the song clock, else from elapsed time", () => {
  assert.equal(beatFromTime(2 + 0.5, { bpm: 120, downbeat: 0.5 }, 99), 4);
  assert.equal(beatFromTime(null, { bpm: 120 }, 1.5), 3);
});

test("a dance run is the song's first chorus, on the bar", () => {
  for (const s of SONGS) {
    const c = chorusOf(s), first = s.sections.find((x) => x.part === "chorus");
    assert.equal(c.start, Math.round(first.beat / 4) * 4, `${s.id} chorus start`);
    assert.equal(c.start % 4, 0); assert.equal(c.end % 4, 0);
    assert.ok(c.end - c.start >= 16 && c.end - c.start <= 96, `${s.id} chorus ${c.end - c.start} beats`);
    assert.ok(Math.abs(c.startSec - (s.downbeat + c.start * 60 / s.bpm)) < 1e-9, `${s.id} chorus start in seconds`);
    assert.ok(Math.abs(c.endSec - (s.downbeat + c.end * 60 / s.bpm)) < 1e-9, `${s.id} chorus end in seconds`);
  }
});

test("Beat It starts at 0:45, Party Rock Anthem at 1:54, Macarena is out", () => {
  const b = SONGS.find((s) => s.id === "beat-it"), pr = SONGS.find((s) => s.id === "party-rock-anthem");
  assert.equal(b.start, 45); assert.equal(b.downbeat, 45);
  assert.equal(pr.start, 114); assert.equal(pr.downbeat, 114);
  assert.ok(!SONGS.some((s) => s.id === "macarena"));
});

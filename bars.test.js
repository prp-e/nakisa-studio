import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, bar } from "./song.js";
import { read } from "./files.js";
import { copyBar, pasteBar, canPaste } from "./bars.js";
import { writable } from "./roll.js";

test("bar snapshots survive repeated pastes, edits, scene updates and save/load", async () => {
  const song = demo(),
    [drums, lead, keys] = song.tracks;
  const clip = copyBar(keys, 0);
  assert.equal(canPaste(drums, clip), false);
  assert.equal(canPaste(keys, copyBar(drums, 0)), false);
  assert.equal(canPaste(keys, null), false);
  pasteBar(song, keys, 1, clip);
  const original = structuredClone(clip.notes);
  writable(song, keys, 1)[0].p++;
  assert.deepEqual(copyBar(keys, 0).notes, original);
  pasteBar(song, lead, 2, clip);
  assert.equal(lead.loops[0][2], lead.clips[2]);
  const saved = await read(JSON.stringify(song));
  assert.deepEqual(copyBar(saved.tracks[1], 2).notes, original);
});
test("paste into an empty bar copies drum velocity and timing", () => {
  const song = demo(),
    track = song.tracks[0];
  const clip = copyBar(track, 0);
  track.clips[1] = -1;
  assert.equal(copyBar(track, 1), null);
  pasteBar(song, track, 1, clip);
  assert.deepEqual(copyBar(track, 1), clip);
});
test("copy slices sustained notes and paste preserves both neighboring bars", () => {
  const song = demo(),
    track = song.tracks[2];
  const clip = copyBar(track, 3);
  track.clips[1] = track.clips[2] = -1;
  const notes = writable(song, track, 0);
  notes.splice(0, notes.length, { p: 62, t: 48, d: bar * 2, v: 0.7 });
  assert.deepEqual(copyBar(track, 1).notes, [{ p: 62, t: 0, d: bar, v: 0.7 }]);
  pasteBar(song, track, 1, clip);
  assert.deepEqual(copyBar(track, 1), clip);
  assert.equal(copyBar(track, 0).notes[0].d, bar - 48);
  assert.equal(copyBar(track, 2).notes[0].d, 48);
});
test("an audio paste preserves the source slice and neighboring offsets", () => {
  const track = { audio: {}, clips: [-1, 0, 0, 0, -1] };
  const clip = copyBar(track, 2);
  assert.equal(clip.offset, 1);
  assert.equal(canPaste({ ...track, audio: {} }, clip), false);
  pasteBar({}, track, 0, clip);
  pasteBar({}, track, 2, copyBar(track, 3));
  assert.deepEqual(track.audioOffsets, [1, 0, 2, 2, null]);
});

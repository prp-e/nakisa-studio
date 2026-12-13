import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, bar, events } from "./song.js";
import { chordName, windowNotes, writable, assign } from "./roll.js";
import { balance, delaySeconds } from "./effects.js";
import { read } from "./files.js";
test("the opening contains one Fmaj7 attack sustained through the fourth bar", async () => {
  const song = await read(JSON.stringify(demo()));
  const track = song.tracks[2];
  const notes = windowNotes(track, 0, 4);
  assert.deepEqual(
    [0, 1, 2, 3].map((b) => chordName(notes, b * bar)),
    ["Am", "C", "Fmaj7", "Fmaj7"],
  );
  assert.equal(
    notes.filter((n) => n.t === 2 * bar && n.d === 2 * bar).length,
    4,
  );
  assert.equal(notes.filter((n) => n.t === 3 * bar).length, 0);
  assert.equal(windowNotes(track, 3, 1).length, 4);
  track.patch.arp = "Up";
  assert.equal(events(track, -1, track.clips, 3).length, 8);
});
test("changing a repeated bar preserves the original notes and links its own scene slot", () => {
  const song = demo(),
    tr = song.tracks[2];
  assign(song, tr, 1, tr.clips[0]);
  const notes = writable(song, tr, 1);
  notes[0].p = 55;
  assert.equal(tr.patterns[tr.clips[0]][0].p, 57);
  assert.equal(tr.loops[0][1], tr.clips[1]);
  assert.notEqual(tr.clips[0], tr.clips[1]);
});
test("tempo sync handles dotted, straight, triplet and free delay", () => {
  assert.equal(delaySeconds({ sync: "1/8 D" }, 120), 0.375);
  assert.equal(delaySeconds({ sync: "1/4" }, 60), 1);
  assert.equal(delaySeconds({ sync: "1/8 T" }, 120), 1 / 6);
  assert.equal(delaySeconds({ sync: "Free", time: 0.287 }, 90), 0.287);
});
test("the blend reaches dry and wet endpoints with constant total power", () => {
  assert.deepEqual(balance(0), [1, 0]);
  assert.deepEqual(balance(1), [0, 1]);
  for (const mix of [0.1, 0.5, 0.75]) {
    const [a, b] = balance(mix);
    assert(Math.abs(1 - a * a - b * b) < 1e-10);
  }
});
test("invalid effect modes are rejected and older projects remain readable", async () => {
  const song = demo(),
    p = song.tracks[0].patch;
  delete p.delayType;
  delete p.sync;
  delete p.reverbType;
  await read(JSON.stringify(song));
  p.sync = "invalid";
  await assert.rejects(read(JSON.stringify(song)), /effect/);
});

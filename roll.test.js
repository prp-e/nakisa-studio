import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, bar, events } from "./song.js";
import { chordName, windowNotes, writable, assign } from "./roll.js";
import { balance, delaySeconds } from "./effects.js";
import { read } from "./files.js";
test("Silk Road stays a three-part Am–Em–C–Fmaj7 groove throughout", async () => {
  const song = await read(JSON.stringify(demo()));
  assert.equal(song.tracks.length, 3);
  const [beat, lead, keys] = song.tracks;
  const notes = windowNotes(keys, 0, 128);
  for (let b = 0; b < 128; b++) {
    assert.equal(chordName(notes, b * bar), ["Am", "Em", "C", "Fmaj7"][b % 4]);
    assert.deepEqual(
      events(beat, beat.clips[b])
        .filter((n) => n.p === 0)
        .map((n) => n.t),
      [0, 48, 96, 144],
    );
    const phrase = events(lead, lead.clips[b]);
    phrase.forEach((n, j) => {
      if (j) assert(n.t >= phrase[j - 1].t + phrase[j - 1].d);
    });
  }
});
test("a held Fmaj7 continues through the fourth bar without a second attack", async () => {
  const song = demo(),
    track = song.tracks[2];
  const id = track.clips[3];
  track.clips[2] = id;
  track.clips[3] = -1;
  writable(song, track, 2).forEach((n) => (n.d = bar * 2));
  const saved = (await read(JSON.stringify(song))).tracks[2];
  assert.equal(windowNotes(saved, 3, 1).length, 4);
  assert.equal(chordName(windowNotes(saved, 3, 1), 0), "Fmaj7");
  saved.patch.arp = "Up";
  assert.equal(events(saved, -1, saved.clips, 3).length, 8);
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

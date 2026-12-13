import { test } from "node:test";
import assert from "node:assert/strict";
import { bank, bar, grids, events, demo } from "./song.js";
import { read } from "./files.js";
import { wav } from "./encode.js";
test("all straight and triplet divisions fit a 4/4 bar", () => {
  for (const grid of Object.values(grids)) assert.equal(bar % grid, 0);
  assert.equal(grids["1/16 T"] * 3, grids["1/8"]);
});
test("factory patches have unique synthesis settings", () => {
  assert.equal(
    new Set(bank.map(({ name, group, ...patch }) => JSON.stringify(patch)))
      .size,
    128,
  );
});
test("arpeggiator walks held notes without overwriting the chord", () => {
  const tr = demo().tracks[2],
    original = structuredClone(tr.patterns);
  Object.assign(tr.patch, { arp: "Bounce", speed: 16 });
  assert.deepEqual(
    events(tr, 0)
      .slice(0, 5)
      .map((n) => n.p),
    [57, 60, 64, 60, 57],
  );
  assert.deepEqual(original, tr.patterns);
});
test("saved demo round trips with all patches and patterns", async () => {
  const song = demo();
  assert.deepEqual(await read(JSON.stringify(song)), song);
});
test("reject corrupt clock and oscillator settings", async () => {
  const song = demo();
  song.bpm = 0;
  await assert.rejects(read(JSON.stringify(song)));
  song.bpm = 110;
  song.tracks[0].patch.speed = 0;
  await assert.rejects(read(JSON.stringify(song)));
});
test("WAV has interleaved stereo PCM16 frames and clamps peaks", async () => {
  const result = wav({
    sampleRate: 44100,
    length: 2,
    getChannelData: (c) => (c ? [0, 1] : [-2, 0.5]),
  });
  const v = new DataView(await result.arrayBuffer());
  assert.equal(v.getUint32(40, true), 8);
  assert.deepEqual(
    [44, 46, 48, 50].map((i) => v.getInt16(i, true)),
    [-32767, 0, 16383, 32767],
  );
});

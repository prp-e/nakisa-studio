import { test } from "node:test";
import assert from "node:assert/strict";
import { demo, trackFor } from "./song.js";
import { read } from "./files.js";
import {
  followSong,
  queueCell,
  enterLive,
  advanceLive,
  livePattern,
} from "./scenes.js";
const fresh = () => ({ queued: new Map() });
test("follow reproduces the score through every section and the wrap", () => {
  const song = demo(),
    player = fresh();
  assert.equal(song.scenes.length, 8);
  assert.equal(song.tracks[0].clips.length, 128);
  followSong(song, player, 0);
  for (let b = 0; b <= 128; b++) {
    advanceLive(song, player, b % 128);
    assert.equal(player.live[0], Math.floor((b % 128) / 16));
    song.tracks.forEach((tr, i) =>
      assert.equal(
        livePattern(tr, player.live[i], player.steps[i]),
        tr.clips[b % 128],
      ),
    );
  }
});
test("a queued cell loops independently of the timeline and other cells", () => {
  const song = demo(),
    player = fresh();
  followSong(song, player, 11);
  player.follow = false;
  player.queued.set(2, 5);
  const pad = song.tracks[2];
  for (let j = 0; j < 35; j++) {
    advanceLive(song, player, 12 + j);
    assert.equal(
      livePattern(pad, player.live[2], player.steps[2]),
      pad.clips[80 + (j % 16)],
    );
    assert.equal(player.live[1], 0);
    assert.equal(player.steps[1], 12 + j);
  }
});
test("scene sources survive capture and project reload", async () => {
  const song = demo(),
    t = song.tracks[1];
  const original = t.loops[0][0];
  assert.notEqual(original, t.loops[3][0]);
  t.clips[0] = t.loops[3][0];
  const loaded = await read(JSON.stringify(song));
  assert.equal(loaded.tracks[1].loops[0][0], original);
  t.loops[0][0] = 999;
  await assert.rejects(read(JSON.stringify(song)), /scene pattern/);
});
test("existing four-pattern projects still work", async () => {
  const song = { bpm: 110, name: "Original", tracks: [trackFor(0)] };
  assert.deepEqual(await read(JSON.stringify(song)), song);
});
for (const song of [
  demo(),
  { name: "Blank", tracks: [trackFor(0), trackFor(1)] },
]) {
  test(song.name + " starts silent and queues each row independently", () => {
    const player = fresh();
    enterLive(song, player, 3);
    assert(player.live.every((id) => id === -1));
    queueCell(player, 1, 0);
    advanceLive(song, player, 3);
    assert.equal(player.live[1], 0);
    assert.equal(player.live[0], -1);
    queueCell(player, 0, 1);
    assert.equal(player.live[0], -1);
    advanceLive(song, player, 4);
    assert.deepEqual(player.live.slice(0, 2), [1, 0]);
    assert.deepEqual(player.steps.slice(0, 2), [0, 1]);
    queueCell(player, 1, 0);
    queueCell(player, 1, 0);
    assert.equal(player.queued.size, 0);
    queueCell(player, 0, 1);
    queueCell(player, 1, 2);
    advanceLive(song, player, 5);
    assert.deepEqual(player.live.slice(0, 2), [-1, 2]);
    assert(player.steps.every((n) => n === 0));
    enterLive(song, player, 0);
    assert(player.live.every((id) => id === -1));
  });
}

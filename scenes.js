// A scene is a phrase of linked one-bar patterns per track.
// Store phrase references separately so recording a performance cannot erase its source.
export function sectionAt(song, b) {
  return song.scenes.findLastIndex((s) => s.start <= b);
}
export function enterLive(song, player, b) {
  player.live = song.tracks.map(() => -1);
  player.steps = song.tracks.map(() => 0);
  player.liveBar = b;
  player.follow = false;
  player.queued.clear();
}
export function queueCell(player, i, id) {
  player.follow = false;
  const target = player.live[i] === id ? -1 : id;
  if (player.queued.get(i) === target) player.queued.delete(i);
  else player.queued.set(i, target);
}
export function followSong(song, player, b) {
  player.follow = !!song.scenes;
  player.live = song.tracks.map((t) =>
    song.scenes ? sectionAt(song, b) : t.clips[b],
  );
  player.steps = song.tracks.map(() =>
    song.scenes ? b - song.scenes[sectionAt(song, b)].start : 0,
  );
  player.liveBar = b;
  player.queued.clear();
}
export function livePattern(track, scene, step) {
  if (scene < 0 || !track.loops) return scene;
  const phrase = track.loops[scene];
  return phrase[step % phrase.length];
}
export function advanceLive(song, player, b) {
  if (player.follow) followSong(song, player, b);
  else if (player.liveBar !== b || player.loop)
    player.steps = player.steps.map((n, i) => (player.live[i] < 0 ? 0 : n + 1));
  player.liveBar = b;
  for (const [i, id] of player.queued) {
    player.live[i] = id;
    player.steps[i] = 0;
  }
  player.queued.clear();
}
export function checkScenes(song) {
  if (!song.scenes) {
    if (song.tracks.some((t) => t.loops)) throw Error("Missing scenes");
    return;
  }
  if (
    !Array.isArray(song.scenes) ||
    !song.scenes.length ||
    song.scenes.length > 64
  )
    throw Error("Invalid scenes");
  let start = 0;
  for (const [i, s] of song.scenes.entries()) {
    if (
      typeof s.name !== "string" ||
      s.start !== start ||
      !Number.isInteger(s.bars) ||
      s.bars < 1
    )
      throw Error("Invalid section");
    start += s.bars;
    if (start > song.tracks[0].clips.length)
      throw Error("Scene beyond timeline");
    for (const t of song.tracks) {
      if (
        !Array.isArray(t.loops) ||
        t.loops.length !== song.scenes.length ||
        !Array.isArray(t.loops[i]) ||
        t.loops[i].length !== s.bars ||
        !t.loops[i].every(
          (id) => Number.isInteger(id) && id >= -1 && id < t.patterns.length,
        )
      )
        throw Error("Invalid scene pattern");
    }
  }
}

import { bar } from "./song.js";
import { windowNotes, writable } from "./roll.js";

const kind = (track) =>
  track.audio ? "audio" : track.kit != null ? "drums" : "notes";

export function copyBar(track, b) {
  const notes = windowNotes(track, b, 1).map(({ t, d, p, v }) => {
    const start = Math.max(0, t);
    return { t: start, d: Math.min(bar, t + d) - start, p, v };
  });
  return notes.length ? { kind: kind(track), notes } : null;
}

export function canPaste(track, clip) {
  return !!clip && kind(track) === clip.kind && clip.kind !== "audio";
}

export function pasteBar(song, track, b, clip) {
  if (!canPaste(track, clip)) throw Error("Choose a compatible track");
  // Split notes that cross the replaced bar so adjacent bars retain their music.
  const tails = [];
  for (const { b: origin, index, t, d, p, v } of windowNotes(track, b, 1)) {
    if (t < 0) writable(song, track, origin)[index].d = -t;
    if (t + d > bar && b + 1 < track.clips.length)
      tails.push({ t: 0, d: t + d - bar, p, v });
  }
  const notes = writable(song, track, b);
  notes.splice(0, notes.length, ...structuredClone(clip.notes));
  if (tails.length) writable(song, track, b + 1).push(...tails);
}

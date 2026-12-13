import { bar } from "./song.js";
import { assign, windowNotes, writable } from "./roll.js";

const kind = (track) =>
  track.audio ? "audio" : track.kit != null ? "drums" : "notes";

export function audioBar(track, b) {
  if (b == null) return 0;
  if (track.audioOffsets?.[b] != null) return track.audioOffsets[b];
  let start = b;
  while (start > 0 && track.clips[start - 1] === track.clips[b]) start--;
  return b - start;
}

export function copyBar(track, b) {
  if (track.audio)
    return track.clips[b] < 0
      ? null
      : {
          kind: "audio",
          audio: track.audio,
          id: track.clips[b],
          offset: audioBar(track, b),
        };

  const notes = windowNotes(track, b, 1).map(({ t, d, p, v }) => {
    const start = Math.max(0, t);
    return { t: start, d: Math.min(bar, t + d) - start, p, v };
  });
  return notes.length ? { kind: kind(track), notes } : null;
}

export function canPaste(track, clip) {
  return (
    !!clip &&
    kind(track) === clip.kind &&
    (clip.kind !== "audio" || track.audio === clip.audio)
  );
}

export function pasteBar(song, track, b, clip) {
  if (!canPaste(track, clip)) throw Error("Choose a compatible track");
  if (track.audio) {
    // Freeze original offsets before extending or joining two contiguous runs.
    track.audioOffsets = track.clips.map((id, i) =>
      id < 0 ? null : audioBar(track, i),
    );
    assign(song, track, b, clip.id);
    track.audioOffsets[b] = clip.offset;
    return;
  }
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

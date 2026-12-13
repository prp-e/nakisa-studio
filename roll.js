import { bar } from "./song.js";
export const shapes = {
  Note: [0],
  Major: [0, 4, 7],
  Minor: [0, 3, 7],
  Maj7: [0, 4, 7, 11],
  Min7: [0, 3, 7, 10],
  Sus2: [0, 2, 7],
  Sus4: [0, 5, 7],
};
export const span = (track, ui) =>
  ui.live ? 1 : Math.min(ui.span, track.clips.length - ui.b);
export function windowNotes(track, start, count) {
  const list = [];
  for (let b = Math.max(0, start - 16); b < start + count; b++) {
    const notes = track.patterns[track.clips[b]] || [];
    notes.forEach((note, index) => {
      const t = (b - start) * bar + note.t;
      if (t + note.d > 0) list.push({ ...note, t, b, index });
    });
  }
  return list;
}
// Update a matching live cell, leaving previously captured scene material alone.
export function assign(song, tr, b, id) {
  const old = tr.clips[b];
  tr.clips[b] = id;
  const i = song.scenes?.findIndex((s) => s.start <= b && b < s.start + s.bars);
  if (i >= 0) {
    const k = b - song.scenes[i].start;
    if (tr.loops[i][k] === old) tr.loops[i][k] = id;
  }
}
export function writable(song, tr, b) {
  const id = tr.clips[b];
  const shared =
    id < 0 ||
    tr.clips.some((x, i) => x === id && i !== b) ||
    song.scenes?.some((s, i) =>
      tr.loops[i].some((x, j) => x === id && s.start + j !== b),
    );
  if (!shared) return tr.patterns[id];
  const notes = structuredClone(tr.patterns[id] || []);
  const unused = tr.patterns.findIndex(
    (ns, j) =>
      !ns.length &&
      !tr.clips.includes(j) &&
      !tr.loops?.some((ids) => ids.includes(j)),
  );
  const next = unused < 0 ? tr.patterns.length : unused;
  tr.patterns[next] = notes;
  assign(song, tr, b, next);
  return notes;
}
export function chordName(notes, t) {
  const ps = [
    ...new Set(
      notes.filter((n) => n.t <= t && n.t + n.d > t).map((n) => n.p % 12),
    ),
  ];
  for (const [quality, suffix] of Object.entries({
    Major: "",
    Minor: "m",
    Maj7: "maj7",
    Min7: "m7",
    Sus2: "sus2",
    Sus4: "sus4",
  })) {
    for (const root of ps)
      if (
        shapes[quality].length === ps.length &&
        shapes[quality].every((n) => ps.includes((root + n) % 12))
      )
        return "C C♯ D D♯ E F F♯ G G♯ A A♯ B".split(" ")[root] + suffix;
  }
  return "";
}

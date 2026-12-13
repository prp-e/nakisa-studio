import { spaces, delays, divisions } from "./effects.js";
import { checkScenes } from "./scenes.js";
import { bank, waves, bar } from "./song.js";
export function download(data, name) {
  const url = URL.createObjectURL(data);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export function save(song) {
  download(
    new Blob(
      [JSON.stringify(song, (key, v) => (key === "audio" ? undefined : v))],
      { type: "application/json" },
    ),
    song.name + ".nakisa",
  );
}
const between = (n, min, max) => Number.isFinite(n) && n >= min && n <= max;
export async function read(text, ctx) {
  const s = JSON.parse(text);
  if (
    !Array.isArray(s.tracks) ||
    !s.tracks.length ||
    !between(s.bpm, 45, 220) ||
    typeof s.name !== "string"
  )
    throw Error("Invalid project");
  const size = s.tracks[0].clips.length;
  if (!between(size, 1, 512)) throw Error("Invalid song length");
  for (const tr of s.tracks) {
    if (
      typeof tr.name !== "string" ||
      !/^#[0-9a-f]{6}$/i.test(tr.color) ||
      !between(tr.volume, 0, 1) ||
      !between(tr.pan, -1, 1) ||
      (tr.kit != null && (!Number.isInteger(tr.kit) || !between(tr.kit, 0, 7)))
    )
      throw Error("Invalid track");
    if (
      !Array.isArray(tr.clips) ||
      tr.clips.length !== size ||
      !Array.isArray(tr.patterns) ||
      !between(tr.patterns.length, 4, 4096) ||
      !tr.clips.every(
        (x) => Number.isInteger(x) && between(x, -1, tr.patterns.length - 1),
      )
    )
      throw Error("Invalid clips");
    for (const notes of tr.patterns) {
      if (
        !Array.isArray(notes) ||
        notes.length > 4096 ||
        !notes.every(
          (n) =>
            between(n.t, 0, bar - 1) &&
            between(n.d, 1, bar * 16) &&
            between(n.v, 0, 1) &&
            Number.isInteger(n.p) &&
            between(n.p, 0, tr.kit != null ? 7 : 127),
        )
      )
        throw Error("Invalid notes");
    }
    const p = tr.patch;
    if (
      !spaces.includes(p.reverbType ?? "Hall") ||
      !delays.includes(p.delayType ?? "Digital") ||
      !["Free", ...Object.keys(divisions)].includes(p.sync ?? "Free")
    )
      throw Error("Invalid effect setting");
    if (
      !waves.includes(p.a) ||
      !waves.includes(p.b) ||
      ![8, 12, 16, 24, 32, 48].includes(p.speed) ||
      typeof p.name !== "string"
    )
      throw Error("Invalid oscillator");
    for (const key of Object.keys(bank[0]))
      if (
        typeof bank[0][key] === "number" &&
        !between(
          p[key],
          key === "interval" ? -24 : 0,
          ["cutoff", "tone"].includes(key)
            ? 12000
            : key === "detune" || key === "speed"
              ? 50
              : 24,
        )
      )
        throw Error("Invalid parameter");
    if (
      tr.audioOffsets != null &&
      (!Array.isArray(tr.audioOffsets) ||
        tr.audioOffsets.length > size ||
        !tr.audioOffsets.every(
          (v) => v === null || (Number.isInteger(v) && between(v, 0, 511)),
        ))
    )
      throw Error("Invalid audio offsets");
    delete tr.audio;
    if (tr.source) {
      if (!/^data:audio\/[\w.+-]+(?:;[^,]*)?;base64,/.test(tr.source))
        throw Error("Invalid audio");
      tr.audio = await ctx.decodeAudioData(
        await (await fetch(tr.source)).arrayBuffer(),
      );
    }
  }
  checkScenes(s);
  return s;
}

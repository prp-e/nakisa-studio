export const bar = 192;
export const grids = {
  "1/1": 192,
  "1/2": 96,
  "1/4": 48,
  "1/8": 24,
  "1/16": 12,
  "1/32": 6,
  "1/4 T": 32,
  "1/8 T": 16,
  "1/16 T": 8,
  "1/32 T": 4,
};
export const drums = [
  "Kick",
  "Snare",
  "Hat",
  "Open",
  "Clap",
  "Tom",
  "Rim",
  "Shaker",
];
export const kits = [
  "Studio",
  "Vintage",
  "Wood",
  "Frame",
  "Sub 808",
  "Club 909",
  "Psy Kick",
  "Chill",
];
export const waves = [
  "sine",
  "triangle",
  "sawtooth",
  "square",
  "Glass",
  "Reed",
  "Bloom",
  "Hollow",
];
const colors = [
  "#ff767e",
  "#61e8fa",
  "#fc57a4",
  "#67baff",
  "#fb92eb",
  "#be83ff",
  "#76edbd",
  "#ffc470",
];
const families = {
  Pad: [0.45, 0.65, 0.82, 1.8, 1800, 0.5],
  Bass: [0.005, 0.13, 0.32, 0.11, 430, 0.01],
  Lead: [0.018, 0.3, 0.64, 0.34, 3000, 0.18],
  Pluck: [0.003, 0.17, 0.05, 0.22, 4800, 0.24],
  Drone: [0.68, 0.64, 0.9, 2.4, 880, 0.53],
  Bell: [0.002, 0.58, 0.04, 1.1, 6500, 0.37],
  Keys: [0.009, 0.45, 0.28, 0.65, 2500, 0.14],
  Pulse: [0.004, 0.095, 0.15, 0.13, 1300, 0.09],
};
const titles =
  "Silk Desert Lunar Amber Velvet Neon Crystal Dawn Lotus Indigo Ember Mirror Coral Astral Dust Solar".split(
    " ",
  );
export const bank = Object.entries(families).flatMap(
  ([group, [attack, decay, sustain, release, cutoff, space]], g) =>
    titles.map((title, i) => ({
      name: title + " " + group,
      group,
      a: waves[(g + i + 1) % 8],
      b: waves[(g * 3 + i * 5 + Math.floor(i / 8)) % 8],
      mix: 0.21 + i * 0.032,
      detune: 3 + i * 1.6,
      interval: [0, 12, 7, -12, 0, 12, 19, 0][i % 8],
      attack: attack * (1 + i * 0.04),
      decay: decay * (1 + (i % 4) * 0.16),
      sustain,
      release: release * (1 + (i % 3) * 0.15),
      cutoff: cutoff * (0.68 + i * 0.055),
      res: 1 + (i % 5),
      mod: 0.12 + i * 0.035,
      rate: 0.12 + (i % 6) ** 2 * 0.14,
      space,
      time: 0.36,
      feedback: 0.36,
      pre: 0.02,
      tone: 7200,
      echo: space * 0.53,
      drive: g === 1 ? 0.26 : 0.03,
      fuzz: 0,
      sub: g === 1 ? 0.65 : 0.06,
      noise: g === 4 ? 0.07 : 0,
      arp: "Off",
      speed: 24,
    })),
);
export function events(track, index) {
  const notes = track.patterns[index] || [],
    { arp, speed } = track.patch;
  if (arp === "Off" || track.kit != null || track.audio) return notes;
  const out = [];
  for (let t = 0; t < bar; t += speed) {
    const held = notes
      .filter((n) => n.t <= t && n.t + n.d > t)
      .sort((a, b) => a.p - b.p);
    if (!held.length) continue;
    if (arp === "Down") held.reverse();
    if (arp === "Bounce") held.push(...held.slice(1, -1).reverse());
    out.push({ ...held[(t / speed) % held.length], t, d: speed * 0.76 });
  }
  return out;
}
export function trackFor(i, patch = bank[0]) {
  return {
    name: patch.name,
    color: colors[i % 8],
    patch: { ...patch },
    volume: 0.65,
    pan: 0,
    patterns: [[], [], [], []],
    clips: Array(16).fill(-1),
    mute: false,
    solo: false,
  };
}
export function demo() {
  const tracks = [96, 16, 0, 51, 34, 65].map((id, i) => {
    const tr = trackFor(i, bank[id]);
    tr.name = [
      "Kick & Groove",
      "Rolling Bass",
      "Silk Pad",
      "Arp",
      "Lead",
      "Atmosphere",
    ][i];
    if (i === 0) tr.kit = 6;
    tr.volume = [0.74, 0.65, 0.46, 0.39, 0.45, 0.32][i];
    tr.clips = tr.clips.map((_, b) =>
      b < [0, 2, 0, 4, 6, 0][i] || (b >= 14 && [0, 1, 3].includes(i))
        ? -1
        : Math.floor(b / 2) % 4,
    );
    tr.patterns.forEach((notes, j) => {
      const root = [57, 53, 60, 55][j];
      function add(t, p, d, v = 0.72) {
        notes.push({ t, p, d, v });
      }
      for (let k = 0; k < 16; k++) {
        if (i === 0) {
          if (k % 4 === 0) add(k * 12, 0, 12, 1);
          if (k % 2) add(k * 12, 2, 12, k % 4 === 3 ? 0.34 : 0.53);
          if (k % 8 === 4) add(k * 12, 1, 12, 0.54);
        }
        if (i === 1 && k % 4)
          add(k * 12, root - 24, 10, k % 4 === 2 ? 0.94 : 0.64);
        if (i === 3 && k % 2 === 0)
          add(k * 12, root + [12, 19, 24, 26, 19, 24, 31, 19][k / 2], 15, 0.56);
      }
      if (i === 2)
        [0, j === 0 ? 3 : 4, 7].forEach((n) => add(0, root + n, 180, 0.55));
      if (i === 4)
        [12, 19, 17, 14, 12].forEach((n, k) =>
          add([0, 36, 72, 96, 144][k], root + n, 24),
        );
      if (i === 5) add(0, root + 7, 168, 0.62);
    });
    return tr;
  });
  return { name: "Silk Road", bpm: 110, tracks };
}

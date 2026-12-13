// Silk Road • trio version. Each scene is four choruses of Am–Em–C–Fmaj7.
const changes = [
  [57, 60, 64],
  [52, 55, 59],
  [60, 64, 67],
  [53, 57, 60, 64],
];
const score = [
  ["Mist", "A-B-"],
  ["Signal", "ABAC"],
  ["Drift", "DBEC"],
  ["Orbit", "FGEH"],
  ["Still", "-D-B"],
  ["Bloom", "GEFH"],
  ["Return", "ABDC"],
  ["Dawn", "AD-I"],
];
// Monophonic phrases. Positions and lengths are in eighth-note triplets.
// The spaces between phrases leave room for the keyboard voicings.
const phrases = {
  A: [
    [
      [2, 76, 2],
      [5, 79, 1],
      [6, 81, 3],
      [11, 80, 1],
    ],
    [
      [0, 79, 4],
      [5, 76, 1],
      [8, 74, 2],
    ],
    [
      [2, 72, 2],
      [5, 76, 1],
      [6, 79, 4],
    ],
    [
      [0, 76, 3],
      [5, 72, 1],
      [6, 69, 4],
    ],
  ],
  B: [
    [
      [0, 72, 2],
      [2, 71, 1],
      [3, 69, 4],
    ],
    [
      [2, 67, 1],
      [3, 71, 2],
      [6, 74, 3],
      [11, 75, 1],
    ],
    [
      [0, 76, 4],
      [6, 74, 2],
      [8, 71, 2],
    ],
    [
      [2, 69, 3],
      [6, 67, 1],
      [8, 64, 3],
    ],
  ],
  C: [
    [
      [2, 69, 1],
      [3, 72, 2],
      [5, 76, 2],
      [9, 79, 2],
    ],
    [
      [0, 78, 2],
      [2, 79, 3],
      [8, 74, 3],
    ],
    [
      [0, 72, 2],
      [3, 71, 2],
      [5, 69, 1],
      [6, 67, 4],
    ],
    [
      [2, 64, 3],
      [6, 65, 2],
      [11, 68, 1],
    ],
  ],
  D: [
    [
      [0, 69, 6],
      [8, 72, 2],
    ],
    [
      [0, 71, 5],
      [8, 67, 2],
    ],
    [
      [3, 64, 5],
      [9, 67, 2],
    ],
    [[0, 69, 7]],
  ],
  E: [
    [
      [2, 76, 3],
      [6, 72, 1],
      [8, 71, 2],
      [11, 69, 1],
    ],
    [
      [2, 67, 2],
      [5, 66, 1],
      [6, 67, 4],
    ],
    [
      [0, 71, 2],
      [2, 72, 2],
      [5, 74, 2],
      [9, 76, 2],
    ],
    [
      [2, 77, 2],
      [5, 76, 1],
      [6, 72, 4],
    ],
  ],
  F: [
    [
      [0, 81, 3],
      [5, 79, 1],
      [6, 76, 2],
      [8, 72, 3],
    ],
    [
      [2, 71, 2],
      [5, 74, 1],
      [6, 78, 2],
      [8, 79, 3],
    ],
    [
      [0, 83, 4],
      [5, 81, 1],
      [6, 79, 3],
    ],
    [
      [0, 76, 4],
      [6, 72, 2],
      [8, 69, 3],
    ],
  ],
  G: [
    [
      [3, 72, 2],
      [5, 75, 1],
      [6, 76, 3],
      [11, 79, 1],
    ],
    [
      [0, 83, 2],
      [2, 81, 1],
      [3, 79, 4],
    ],
    [
      [2, 76, 2],
      [5, 79, 1],
      [6, 81, 2],
      [8, 79, 2],
    ],
    [
      [0, 77, 3],
      [5, 76, 2],
      [9, 72, 2],
    ],
  ],
  H: [
    [
      [0, 69, 2],
      [2, 72, 2],
      [5, 76, 1],
      [6, 79, 3],
    ],
    [
      [0, 78, 3],
      [5, 74, 2],
      [8, 71, 2],
    ],
    [
      [0, 72, 3],
      [5, 76, 1],
      [6, 79, 2],
      [9, 83, 2],
    ],
    [
      [0, 81, 4],
      [6, 76, 2],
      [8, 72, 3],
    ],
  ],
  I: [
    [
      [2, 76, 2],
      [5, 79, 1],
      [6, 81, 4],
    ],
    [
      [0, 79, 4],
      [6, 74, 4],
    ],
    [
      [0, 72, 4],
      [6, 67, 3],
    ],
    [[0, 69, 10]],
  ],
};
function barParts(phrase, bar, level) {
  const drums = [];
  for (let beat = 0; beat < 4; beat++) {
    const t = beat * 48;
    drums.push({ t, p: 0, d: 12, v: 0.79 * level });
    if (beat % 2) drums.push({ t, p: 1, d: 12, v: 0.25 * level });
    drums.push({ t: t + 24, p: 2, d: 8, v: 0.18 * level });
  }
  const melody = (phrases[phrase]?.[bar] ?? []).map(([start, p, length]) => ({
    t: start * 16,
    p,
    d: length * 16 - 3,
    v: (length === 1 ? 0.37 : start % 3 ? 0.53 : 0.63) * level,
  }));
  const chord = changes[bar].map((p, k) => ({
    t: 0,
    p,
    d: 184,
    v: (0.64 - 0.055 * k) * level,
  }));
  return [drums, melody, chord];
}
export function silkRoad(trackFor, bank) {
  const scenes = score.map(([name], i) => ({ name, start: i * 16, bars: 16 }));
  const parts = [
    ["Four on floor", 96, 0.52, { space: 0.035, drive: 0 }],
    [
      "Jazz lead",
      32,
      0.53,
      {
        a: "triangle",
        b: "sine",
        mix: 0.42,
        detune: 4,
        attack: 0.035,
        decay: 0.15,
        sustain: 0.57,
        release: 0.31,
        cutoff: 2300,
        space: 0.17,
      },
    ],
    [
      "Warm keys",
      0,
      0.46,
      {
        a: "triangle",
        b: "sine",
        mix: 0.46,
        detune: 6,
        attack: 0.065,
        decay: 0.52,
        sustain: 0.57,
        release: 0.45,
        cutoff: 1650,
        space: 0.14,
      },
    ],
  ];
  const tracks = parts.map(([name, id, volume, patch], i) => {
    const tr = trackFor(i, {
      ...bank[id],
      ...patch,
      name,
      reverbType: "Room",
      echo: 0,
      sub: 0,
      noise: 0,
      interval: 0,
      mod: 0,
    });
    if (!i) tr.kit = 7;
    return { ...tr, name, volume, clips: [], patterns: [], loops: [] };
  });
  const ids = tracks.map(() => new Map());
  for (const [s, scene] of scenes.entries()) {
    for (let b = 0; b < scene.bars; b++) {
      const phrase = score[s][1][Math.floor(b / 4)];
      const level = s === 7 && b >= 12 ? 1 - (b - 12) * 0.17 : 1;
      barParts(phrase, b % 4, level).forEach((notes, i) => {
        const tr = tracks[i],
          key = JSON.stringify(notes);
        if (notes.length && !ids[i].has(key)) {
          ids[i].set(key, tr.patterns.length);
          tr.patterns.push(notes);
        }
        tr.clips.push(ids[i].get(key) ?? -1);
      });
    }
    for (const tr of tracks) tr.loops.push(tr.clips.slice(scene.start));
  }
  return { name: "Silk Road", bpm: 84, scenes, tracks };
}

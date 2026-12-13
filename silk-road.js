// Silk Road • A minor with a Dorian turn in the middle eight.
const bpm = 84,
  beat = 60 / bpm;
const sections = [
  ["Mist", "aaffaaee"],
  ["Signal", "aafgacem"],
  ["Drift", "afcgafem"],
  ["Orbit", "afdgcfge"],
  ["Still", "hhdmfcgg"],
  ["Bloom", "ahcgahfe"],
  ["Return", "afcgdfge"],
  ["Dawn", "fcgmaaaa"],
];
// Bass, close upper voicing, and a colour tone for the delayed sequencer.
const harmony = {
  a: [33, 57, 60, 64, 71],
  f: [29, 57, 60, 64, 67],
  c: [36, 55, 59, 64, 72],
  g: [31, 55, 59, 62, 69],
  e: [28, 55, 59, 64, 66],
  d: [38, 57, 60, 65, 69],
  h: [38, 57, 60, 66, 71],
  m: [40, 55, 59, 64, 69],
};
// Each voice has its own delay subdivision, filter cycle and stereo position.
const parts = [
  ["Low tide", 96, 0.56, 0, { space: 0.065, echo: 0, drive: 0.035 }],
  [
    "Undertow",
    16,
    0.67,
    0,
    {
      a: "triangle",
      b: "sine",
      mix: 0.52,
      interval: 0,
      detune: 3,
      sub: 0.1,
      cutoff: 355,
      rate: 0.057,
      mod: 0.36,
      attack: 0.018,
      decay: 0.29,
      sustain: 0.57,
      release: 0.26,
      drive: 0.15,
      space: 0.03,
      echo: 0,
    },
  ],
  [
    "Silk Pad",
    0,
    0.42,
    -0.19,
    {
      a: "triangle",
      b: "Bloom",
      mix: 0.46,
      detune: 9,
      attack: 0.84,
      decay: 0.68,
      sustain: 0.81,
      release: 2.9,
      cutoff: 1060,
      mod: 0.65,
      rate: 0.036,
      space: 0.74,
      echo: 0.31,
      time: beat,
      feedback: 0.58,
      sub: 0,
    },
  ],
  [
    "Fireflies",
    48,
    0.36,
    0.33,
    {
      a: "Hollow",
      b: "triangle",
      interval: 12,
      attack: 0.007,
      decay: 0.16,
      release: 0.37,
      sustain: 0.08,
      cutoff: 1420,
      res: 4,
      mod: 0.69,
      rate: 0.092,
      sub: 0,
      echo: 0.48,
      time: beat * 0.75,
      feedback: 0.46,
      space: 0.49,
    },
  ],
  [
    "Meridian",
    32,
    0.38,
    0.04,
    {
      a: "triangle",
      b: "Glass",
      interval: 0,
      mix: 0.22,
      attack: 0.11,
      decay: 0.24,
      sustain: 0.61,
      release: 1.75,
      cutoff: 1840,
      rate: 0.18,
      mod: 0.31,
      space: 0.68,
      time: beat * 0.75,
      feedback: 0.51,
      echo: 0.39,
      sub: 0,
    },
  ],
  [
    "Night air",
    64,
    0.33,
    0.2,
    {
      a: "sine",
      b: "sawtooth",
      mix: 0.31,
      interval: 12,
      attack: 1.34,
      release: 3,
      noise: 0.19,
      cutoff: 720,
      res: 4,
      rate: 0.026,
      mod: 0.8,
      space: 0.89,
      pre: 0.09,
      time: beat * 1.25,
      echo: 0.45,
      feedback: 0.67,
      sub: 0,
    },
  ],
  [
    "Rainstick",
    96,
    0.28,
    -0.35,
    { space: 0.32, time: beat * 0.375, feedback: 0.32, echo: 0.26 },
  ],
  [
    "Afterglow",
    80,
    0.29,
    -0.42,
    {
      a: "sine",
      b: "Glass",
      interval: 12,
      attack: 0.025,
      decay: 0.56,
      sustain: 0.08,
      release: 1.9,
      cutoff: 3500,
      space: 0.84,
      echo: 0.49,
      feedback: 0.54,
      time: beat * 0.5,
      sub: 0,
    },
  ],
];
// A call rising from E, an answer falling back to A, and the transformed reprise.
const calls = [
  [
    [12, 64, 54],
    [84, 71, 26],
    [120, 72, 48],
  ],
  [
    [0, 69, 90],
    [132, 67, 30],
    [168, 64, 22],
  ],
  [
    [24, 76, 45],
    [96, 74, 32],
    [144, 72, 42],
  ],
  [
    [0, 71, 65],
    [84, 67, 34],
    [130, 69, 60],
  ],
  [
    [0, 64, 122],
    [144, 66, 36],
  ],
  [
    [24, 69, 73],
    [120, 72, 25],
    [156, 71, 28],
  ],
  [
    [0, 79, 63],
    [72, 76, 60],
    [156, 74, 26],
  ],
  [
    [12, 72, 48],
    [84, 71, 26],
    [120, 69, 68],
  ],
];
// Phrase indices at eight successive two-bar intervals. Dots leave room for tails.
const melody = [
  "........",
  "....0..1",
  "0.1.0.23",
  "0213.273",
  "..45....",
  "05236027",
  "02136027",
  "..370..7",
];
function phrase(s, b) {
  const pos = b % 8,
    second = b % 2,
    turn = pos === 7;
  const [root, x, y, z, air] = harmony[sections[s][1][b >> 1]];
  const notes = parts.map(() => []);
  const fade =
    s === 7 ? Math.max(0.085, (16 - b) / 16) : s === 0 ? 0.37 + b * 0.04 : 1;
  function put(i, t, p, d, v) {
    notes[i].push({
      t,
      p,
      d: Math.min(d, 192 * (16 - b) - t),
      v: Math.round(v * fade * 1000) / 1000,
    });
  }
  // Slowly moving open fifths and overlapping upper partials.
  if (s !== 7 || b < 15) {
    // Opening cadence: Am | C | Fmaj7 (held for two bars).
    if (s === 0 && b === 1)
      [60, 64, 67].forEach((p, k) => put(2, 0, p, 192, 0.51 - k * 0.046));
    else if (s === 0 && b === 2)
      [53, 57, 60, 64].forEach((p, k) => put(2, 0, p, 384, 0.46 - k * 0.04));
    else if (!second)
      [x, y, z].forEach((p, k) =>
        put(
          2,
          0,
          p,
          (s === 0 && b === 0) || (s === 7 && b === 14) ? 192 : 384,
          0.51 - k * 0.046,
        ),
      );
    if ([3, 5, 6].includes(s) && second) put(2, 42, air, 148, 0.24);
  }
  if (!second) put(5, 0, 45, 384, 0.5);
  if (second) put(5, 16, 52, 162, 0.35);
  if (pos === 3 || pos === 6) put(5, 50, z, 140, 0.34);
  const beatOn =
    (s === 1 && b >= 4) ||
    s === 2 ||
    s === 3 ||
    (s === 5 && b >= 2) ||
    s === 6 ||
    (s === 7 && b < 4);
  const lift = s === 3 || s === 5 || (s === 6 && b < 12);
  const drop = turn && b === 15;
  if (beatOn) {
    const kicks = lift ? [0, 48, 96, 144] : [0, second ? 84 : 72, 120];
    for (const t of kicks)
      if (!drop || t < 80)
        put(0, t, 0, 12, t === 0 ? 0.85 : t === 96 ? 0.74 : 0.63);
    if (!drop) put(0, 98, 1, 12, 0.31);
    if (pos === 3) put(0, 169, 5, 12, 0.24);
    if (turn)
      for (const t of [144, 160, 176])
        put(0, t, 5, 12, 0.16 + (t - 144) * 0.006);
  }
  if (beatOn || s === 1 || (s === 4 && b >= 12) || (s === 7 && b < 8)) {
    const pulse = lift
      ? [
          [21, 0, 21],
          [70, 0, 19],
          [117, 12, 16],
          [141, 7, 9],
          [165, 0, 24],
        ]
      : [
          [10, 0, 49],
          [77, 0, 29],
          [second ? 147 : 130, second ? 7 : 12, 32],
        ];
    for (const [t, n, d] of pulse)
      if (!drop || t < 100) put(1, t, root + n, d, n ? 0.47 : 0.79);
  }
  if (beatOn || (s === 4 && b >= 8) || (s === 0 && b >= 12)) {
    for (let k = 0; k < 4; k++) {
      if (drop && k > 1) continue;
      put(6, k * 48 + 25, k === 3 && lift ? 3 : 2, 10, 0.33 + (k % 2) * 0.14);
      if (lift || second) put(6, k * 48 + 38, 7, 8, 0.19 + (k % 3) * 0.035);
    }
    if (pos === 2 || turn) put(6, 61, 6, 8, 0.21);
  }
  if (
    (s === 0 && b >= 8) ||
    s === 1 ||
    s === 2 ||
    lift ||
    s === 6 ||
    (s === 7 && b < 6)
  ) {
    const line = second ? [air, z, y, x, z, y] : [x, z, air, y, z, x + 12];
    const times = lift ? [0, 36, 60, 96, 132, 168] : [12, 60, 108, 156];
    times.forEach((t, k) => {
      if (!(turn && k > 2) && !(s === 0 && k % 2))
        put(
          3,
          t,
          line[k] + (pos === 6 ? 12 : 0),
          14,
          [0.51, 0.34, 0.39, 0.48, 0.26, 0.38][k],
        );
    });
  }
  const call = melody[s][b >> 1];
  if (!second && call !== ".")
    for (const [t, p, d] of calls[+call])
      put(4, t, p, t >= 120 ? d + 66 : d, s === 4 ? 0.38 : 0.62);
  if (second && [1, 5, 7].includes(pos)) {
    put(7, turn ? 96 : 36, z + 12, 24, 0.4);
    if (!turn) put(7, 120, y + 12, 24, 0.26);
  }
  if (s === 4 && second) put(7, 0, air, 48, 0.46);
  return notes;
}
export function silkRoad(trackFor, bank) {
  const scenes = sections.map(([name], i) => ({
    name,
    start: i * 16,
    bars: 16,
  }));
  const fx = [
    ["Room", "Digital", "Free"],
    ["Room", "Digital", "Free"],
    ["Hall", "Tape", "1/4"],
    ["Plate", "Ping Pong", "1/8 D"],
    ["Hall", "Tape", "1/8 D"],
    ["Cathedral", "Digital", "Free"],
    ["Room", "Ping Pong", "1/16 D"],
    ["Cathedral", "Ping Pong", "1/8"],
  ];
  const tracks = parts.map(([name, id, volume, pan, patch], i) => {
    const [reverbType, delayType, sync] = fx[i];
    const tr = trackFor(i, {
      ...bank[id],
      ...patch,
      name,
      reverbType,
      delayType,
      sync,
      space: patch.space * 0.54,
      echo: patch.echo * 0.67,
    });
    Object.assign(tr, {
      name,
      volume,
      pan,
      clips: [],
      patterns: [],
      loops: [],
    });
    if (i === 0 || i === 6) tr.kit = i === 0 ? 7 : 2;
    return tr;
  });
  const ids = tracks.map(() => new Map());
  for (const [s, scene] of scenes.entries()) {
    for (let b = 0; b < scene.bars; b++)
      phrase(s, b).forEach((notes, i) => {
        const tr = tracks[i],
          key = JSON.stringify(notes);
        if (notes.length && !ids[i].has(key)) {
          ids[i].set(key, tr.patterns.length);
          tr.patterns.push(notes);
        }
        tr.clips.push(ids[i].get(key) ?? -1);
      });
    for (const tr of tracks) tr.loops.push(tr.clips.slice(scene.start));
  }
  return { name: "Silk Road", bpm, scenes, tracks };
}

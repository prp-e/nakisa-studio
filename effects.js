import { reverseDelay } from "./reverse.js";
export const divisions = {
  "1/16": 0.25,
  "1/16 D": 0.375,
  "1/8 T": 1 / 3,
  "1/8": 0.5,
  "1/8 D": 0.75,
  "1/4 T": 2 / 3,
  "1/4": 1,
  "1/4 D": 1.5,
  "1/2": 2,
};
export const delays = ["Digital", "Tape", "Ping Pong", "Reverse Delay"];
export const spaces = ["Room", "Hall", "Plate", "Cathedral"];
export const delaySeconds = (p, bpm) =>
  Object.hasOwn(divisions, p.sync)
    ? (60 / bpm) * divisions[p.sync]
    : (p.time ?? 0.36);
export function balance(value) {
  const mix = Math.min(1, Math.max(0, value));
  return [
    mix === 1 ? 0 : Math.cos((mix * Math.PI) / 2),
    Math.sin((mix * Math.PI) / 2),
  ];
}
// A deterministic stereo impulse keeps repeated bounces consistent.
export function reverb(c, type, master) {
  const [length, power] = {
    Room: [0.72, 4],
    Hall: [2.7, 3],
    Plate: [1.85, 2.4],
    Cathedral: [5.6, 2.8],
  }[type];
  const ir = c.createBuffer(2, Math.floor(c.sampleRate * length), c.sampleRate);
  let seed = 381;
  for (let ch = 0; ch < 2; ch++) {
    const a = ir.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < a.length; i++) {
      seed = (seed * 16807) % 2147483647;
      const x = seed / 1073741824 - 1;
      const sample =
        type === "Plate"
          ? x - last * 0.8
          : type === "Cathedral"
            ? last * 0.82 + x * 0.18
            : x;
      last = type === "Cathedral" ? sample : x;
      const rise =
        type === "Cathedral" ? Math.min(1, i / (0.17 * c.sampleRate)) : 1;
      a[i] = sample * rise * (1 - i / a.length) ** power;
    }
    if (type === "Room")
      for (const ms of [9, 15, 28, 37])
        a[Math.round(((ms + ch * 1.4) * c.sampleRate) / 1000)] += 14;
  }
  const node = c.createConvolver();
  node.buffer = ir;
  node.connect(master);
  return node;
}
export function delayLine(c, input, output) {
  const dry = c.createGain(),
    wet = c.createGain(),
    delay = c.createDelay(3),
    feedback = c.createGain();
  const filter = c.createBiquadFilter(),
    pan = c.createStereoPanner();
  const split = c.createChannelSplitter(2),
    swap = c.createChannelMerger(2);
  input.connect(dry).connect(output);
  input.connect(pan);
  const repeats = c.createGain();
  repeats.connect(wet).connect(output);
  repeats.connect(filter).connect(feedback);
  let reverse;
  split.connect(swap, 0, 1);
  split.connect(swap, 1, 0);
  let mode;
  function update(p, bpm, set) {
    const type = p.delayType ?? "Digital";
    if (mode !== type) {
      feedback.disconnect();
      swap.disconnect();
      reverse?.stop();
      reverse = null;
      pan.disconnect();
      delay.disconnect();
      if (type === "Reverse Delay") {
        reverse = reverseDelay(c, pan, repeats);
        feedback.connect(pan);
      } else {
        pan.connect(delay).connect(repeats);
        if (type === "Ping Pong") {
          feedback.connect(split);
          swap.connect(delay);
        } else feedback.connect(delay);
      }
      mode = type;
    }
    const [a, b] = balance(p.echo);
    set(dry.gain, a);
    set(wet.gain, b);
    set(pan.pan, type === "Ping Pong" ? -1 : 0);
    if (reverse) reverse.update(delaySeconds(p, bpm));
    else set(delay.delayTime, delaySeconds(p, bpm));
    set(filter.frequency, type === "Tape" ? 2400 : 20000);
    set(filter.Q, -6);
    set(feedback.gain, Math.min(0.78, p.feedback ?? 0.36));
  }
  return {
    update,
    dispose() {
      reverse?.stop();
      feedback.disconnect();
    },
  };
}

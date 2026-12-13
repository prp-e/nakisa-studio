import { balance, delayLine, reverb } from "./effects.js";
import { hit } from "./drums.js";
import { bar, events, waves } from "./song.js";
function noise(c, d) {
  const b = c.createBuffer(2, Math.floor(c.sampleRate * d), c.sampleRate);
  for (let i = 0; i < 2; i++) {
    const a = b.getChannelData(i);
    for (let k = 0; k < a.length; k++)
      a[k] = (Math.random() * 2 - 1) * (1 - k / a.length) ** 3;
  }
  return b;
}
export function mixer(c, analyser) {
  const master = c.createDynamicsCompressor();
  master.threshold.value = -10;
  master.ratio.value = 8;
  master.connect(c.destination);
  if (analyser) master.connect(analyser);
  const rooms = new Map();
  let tempo = 110;

  const hiss = noise(c, 2),
    channels = new Map();
  function channel(track) {
    if (channels.has(track)) return channels.get(track);
    const input = c.createGain(),
      filter = c.createBiquadFilter(),
      pan = c.createStereoPanner(),
      gain = c.createGain(),
      send = c.createGain(),
      afterDelay = c.createGain(),
      dry = c.createGain(),
      shaper = c.createWaveShaper(),
      lfo = c.createOscillator(),
      depth = c.createGain();
    lfo.connect(depth).connect(filter.frequency);
    lfo.start();
    input.connect(filter).connect(shaper).connect(pan).connect(gain);
    const echo = delayLine(c, gain, afterDelay);
    const pre = c.createDelay(),
      tone = c.createBiquadFilter();
    afterDelay.connect(dry).connect(master);
    afterDelay.connect(pre).connect(tone).connect(send);
    let room;
    let last,
      fresh = true;
    function update(solo = false) {
      const p = track.patch,
        raw = track.kit != null || track.audio;
      function set(param, value) {
        if (fresh) param.value = value;
        else param.setTargetAtTime(value, c.currentTime, 0.009);
      }
      set(gain.gain, track.mute || (solo && !track.solo) ? 0 : track.volume);
      set(pan.pan, track.pan);
      const type = p.reverbType ?? "Hall";
      if (room !== type) {
        if (!rooms.has(type)) rooms.set(type, reverb(c, type, master));
        send.disconnect();
        send.connect(rooms.get(type));
        room = type;
      }
      const [direct, wet] = balance(p.space);
      set(dry.gain, direct);
      set(send.gain, wet);
      echo.update(p, tempo, set);
      set(pre.delayTime, p.pre ?? 0.02);
      set(tone.frequency, p.tone ?? 7200);
      set(filter.frequency, raw ? 20000 : p.cutoff);
      set(filter.Q, raw ? 0 : p.res);
      set(lfo.frequency, p.rate);
      set(depth.gain, raw ? 0 : p.mod * p.cutoff * 0.85);
      const key = p.drive + "-" + p.fuzz;
      if (last !== key) {
        const k = 1 + p.drive * 10;
        shaper.curve = Float32Array.from({ length: 2049 }, (_, i) => {
          const x = i / 1024 - 1;
          return (
            (Math.tanh(x * k) * (1 - p.fuzz) + Math.tanh(x * 55) * p.fuzz) /
            (1 + p.drive * 2 + p.fuzz * 3)
          );
        });
        last = key;
      }
      fresh = false;
    }
    const bus = { input, filter, update, lfo, echo };
    channels.set(track, bus);
    return bus;
  }
  function note(track, n, time, seconds) {
    const to = channel(track).input,
      p = track.patch;
    if (track.audio) {
      const source = c.createBufferSource();
      source.buffer = track.audio;
      source.connect(to);
      source.start(time, n.offset || 0, seconds);
      return;
    }
    if (track.kit != null) return hit(c, to, track.kit, n.p, time, n.v);
    const hz = 440 * 2 ** ((n.p - 69) / 12);
    const env = c.createGain(),
      a = env.gain,
      peak = n.v * 0.29;
    env.connect(to);
    const attack = Math.min(p.attack, seconds * 0.8),
      decay = Math.min(p.decay, seconds - attack);
    a.setValueAtTime(0, time);
    a.linearRampToValueAtTime(peak, time + attack);
    a.linearRampToValueAtTime(peak * p.sustain, time + attack + decay);
    a.setValueAtTime(peak * p.sustain, time + seconds);
    a.exponentialRampToValueAtTime(0.00001, time + seconds + p.release);
    function voice(type, frequency, level, cents = 0) {
      if (!level) return;
      const g = c.createGain();
      g.gain.value = level;
      g.connect(env);
      let osc;
      if (type === "noise") {
        osc = c.createBufferSource();
        osc.buffer = hiss;
        osc.loop = true;
      } else {
        osc = c.createOscillator();
        osc.frequency.value = frequency;
        osc.detune.value = cents;
        if (waves.indexOf(type) < 4) osc.type = type;
        else {
          const harmonics = {
            Glass: [0, 1, 0, 0.08, 0, 0.32, 0, 0.26],
            Reed: [0, 1, 0.62, 0.15, 0.41, 0.19],
            Bloom: [0, 1, 0.3, 0, 0.5, 0, 0.24, 0.14],
            Hollow: [0, 1, 0, 0.44, 0, 0.32, 0, 0.19],
          }[type];
          osc.setPeriodicWave(
            c.createPeriodicWave(
              new Float32Array(harmonics.length),
              Float32Array.from(harmonics),
            ),
          );
        }
      }
      osc.connect(g);
      osc.start(time);
      osc.stop(time + seconds + p.release + 0.01);
    }
    voice(p.a, hz, 1 - p.mix);
    voice(p.b, hz * 2 ** (p.interval / 12), p.mix, p.detune);
    voice("sine", hz / 2, p.sub);
    voice("noise", hz, p.noise);
  }
  function update(tracks, bpm = tempo) {
    tempo = bpm;
    const solo = tracks.some((t) => t.solo);
    for (const tr of tracks) channel(tr).update(solo);
  }
  function schedule(
    track,
    index,
    from,
    until,
    start,
    tick,
    column,
    sequence = track.clips,
    limit = Infinity,
  ) {
    if (index < 0 && track.patch.arp === "Off") return;
    if (track.audio) {
      if (from !== 0) return;
      let bars = 0;
      if (column != null)
        while (column > bars && track.clips[column - bars - 1] === index)
          bars++;
      const seconds = bar * tick;
      const offset =
        (bars % Math.ceil(track.audio.duration / seconds)) * seconds;
      note(track, { offset }, start, seconds);
      return;
    }
    for (const n of events(track, index, sequence, column))
      if (n.t >= from && n.t < until)
        note(
          track,
          n,
          start + (n.t - from) * tick,
          Math.min(n.d, limit - n.t) * tick,
        );
  }
  function dispose() {
    master.disconnect();
    channels.forEach((b) => {
      b.lfo.stop();
      b.echo.dispose();
    });
  }
  function release(track, time) {
    // End the previous pad's voices without cutting off its delay or reverb.
    const bus = channel(track);
    bus.input.gain.setValueAtTime(1, time);
    bus.input.gain.linearRampToValueAtTime(0, time + 0.005);
    bus.input = c.createGain();
    bus.input.connect(bus.filter);
  }
  return { update, note, schedule, dispose, release };
}
export async function render(song) {
  const tick = 60 / song.bpm / 48;
  const c = new OfflineAudioContext(
    2,
    Math.ceil((song.tracks[0].clips.length * bar * tick + 6) * 44100),
    44100,
  );
  const bus = mixer(c);
  bus.update(song.tracks, song.bpm);
  // Keep the entire effects graph running, but avoid processing thousands
  // of silent future voices in every audio quantum of a long arrangement.
  const length = song.tracks[0].clips.length;
  const batch = typeof c.suspend === "function" ? 4 : length;
  function schedule(start) {
    for (let i = start; i < Math.min(length, start + batch); i++) {
      for (const tr of song.tracks)
        bus.schedule(
          tr,
          tr.clips[i],
          0,
          bar,
          i * bar * tick,
          tick,
          i,
          tr.clips,
          (length - i) * bar,
        );
    }
  }
  schedule(0);
  const pauses = [];
  for (let i = batch; i < length; i += batch)
    pauses.push(c.suspend(i * bar * tick - 0.1));
  const result = c.startRendering();
  for (const [index, pause] of pauses.entries()) {
    await pause;
    schedule((index + 1) * batch);
    await c.resume();
  }
  return result;
}

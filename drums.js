const caches = new WeakMap();
export function hit(ctx, to, kit, p, time, v) {
  if (!caches.has(ctx)) caches.set(ctx, new Map());
  const cache = caches.get(ctx),
    key = kit * 8 + p;
  if (!cache.has(key)) {
    const duration = [0.63, 0.37, 0.09, 0.43, 0.31, 0.52, 0.11, 0.14][p];
    const buf = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * duration),
      ctx.sampleRate,
    );
    const data = buf.getChannelData(0);
    let seed = 812 + key,
      prev = 0,
      phase = 0;
    const tuning = [1, 0.86, 1.35, 1.15, 0.84, 1.18, 1.02, 0.92][kit];
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate,
        x = t / duration;
      seed = (seed * 16807) % 2147483647;
      const noise = seed / 1073741824 - 1,
        high = (noise - prev) * 0.55;
      prev = noise;
      const tone = (f) => Math.sin(2 * Math.PI * f * tuning * t);
      phase +=
        (2 *
          Math.PI *
          tuning *
          (53 + (kit === 6 ? 220 : 128) * Math.exp(-t * 36))) /
        ctx.sampleRate;
      let a;
      switch (p) {
        case 0:
          a = Math.sin(phase) + noise * 0.22 * Math.exp(-t * 245);
          break;
        case 1:
          a = 0.65 * noise + 0.5 * tone(190) * Math.exp(-t * 22);
          break;
        case 2:
        case 3:
          a = high * 0.58 + tone(6310) * tone(4230) * 0.09;
          break;
        case 4:
          a = high * (t < 0.06 ? 0.5 + Math.abs(tone(28)) : 1);
          break;
        case 5:
          a = tone(135) + tone(211) * 0.3;
          break;
        case 6:
          a = tone(780) * 0.5 + tone(1321) * 0.32 + noise * 0.14;
          break;
        default:
          a = high * Math.min(1, t * 120);
      }
      if (kit < 4)
        a += 0.16 * (tone(301 + p * 158) + noise) * Math.exp(-t * 38);
      data[i] =
        a *
        Math.exp(-x * (kit === 4 ? 4 : 6 + (kit % 3))) *
        Math.min(1, i / 28, 100 * (1 - x));
    }
    cache.set(key, buf);
  }
  const source = ctx.createBufferSource(),
    gain = ctx.createGain();
  source.buffer = cache.get(key);
  gain.gain.value = v * 0.74;
  source.connect(gain).connect(to);
  source.start(time);
}

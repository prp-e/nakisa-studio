export function wav(buffer) {
  const size = buffer.length * 4,
    view = new DataView(new ArrayBuffer(44 + size));
  function str(i, s) {
    [...s].forEach((ch, n) => view.setUint8(i + n, ch.charCodeAt(0)));
  }
  function u32(i, x) {
    view.setUint32(i, x, true);
  }
  function u16(i, x) {
    view.setUint16(i, x, true);
  }
  str(0, "RIFF");
  u32(4, size + 36);
  str(8, "WAVEfmt ");
  u32(16, 16);
  u16(20, 1);
  u16(22, 2);
  u32(24, buffer.sampleRate);
  u32(28, buffer.sampleRate * 4);
  u16(32, 4);
  u16(34, 16);
  str(36, "data");
  u32(40, size);
  for (let ch = 0; ch < 2; ch++) {
    const a = buffer.getChannelData(ch);
    for (let i = 0; i < a.length; i++)
      view.setInt16(
        44 + i * 4 + ch * 2,
        Math.max(-1, Math.min(1, a[i])) * 32767,
        true,
      );
  }
  return new Blob([view], { type: "audio/wav" });
}
export async function encode(buffer, format) {
  if (format === "wav") return wav(buffer);
  const { createOggEncoder, createMp3Encoder } =
    await import("wasm-media-encoders");
  const mp3 = format === "mp3",
    enc = await (mp3 ? createMp3Encoder() : createOggEncoder());
  enc.configure({
    channels: 2,
    sampleRate: buffer.sampleRate,
    ...(mp3 ? { vbrQuality: 1 } : { quality: 0.8 }),
  });
  const parts = [];
  for (let i = 0; i < buffer.length; i += 16384) {
    parts.push(
      enc
        .encode(
          [0, 1].map((n) => buffer.getChannelData(n).subarray(i, i + 16384)),
        )
        .slice(),
    );
    if (i % 524288 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  parts.push(enc.finalize().slice());
  return new Blob(parts, { type: mp3 ? "audio/mpeg" : "audio/ogg" });
}

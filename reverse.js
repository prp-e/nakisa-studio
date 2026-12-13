// Two alternating read heads. While a head is audible its delay grows by
// two seconds per second, so the input read position moves backwards at 1x.
// The inactive head resets during the other head's pass.
export function reverseDelay(c, input, output) {
  const length = 4096;
  const control = c.createBuffer(4, length, c.sampleRate);
  const clock = c.createBufferSource(),
    split = c.createChannelSplitter(4);
  const scales = [];
  for (let head = 0; head < 2; head++) {
    const ramp = control.getChannelData(head * 2);
    const fade = control.getChannelData(head * 2 + 1);
    for (let i = 0; i < length; i++) {
      const phase = ((i / length + 0.5 * head + 0.5) % 1) - 0.5;
      ramp[i] = 1 + 2 * Math.max(-0.31, Math.min(0.31, phase));
      const edge = Math.max(0, Math.min(1, (Math.abs(phase) - 0.22) / 0.06));
      fade[i] = 0.5 + 0.5 * Math.cos(Math.PI * edge);
    }
    const delay = c.createDelay(5),
      gain = c.createGain(),
      scale = c.createGain();
    gain.gain.value = 0;
    split.connect(scale, 2 * head);
    scale.connect(delay.delayTime);
    split.connect(gain.gain, 2 * head + 1);
    input.connect(delay).connect(gain).connect(output);
    scales.push(scale);
  }
  clock.buffer = control;
  clock.loop = true;
  clock.connect(split);
  clock.start();
  return {
    update(seconds) {
      // Keep the modulation rate and depth paired even during tempo changes.
      clock.playbackRate.value = control.duration / seconds;
      for (const scale of scales) scale.gain.value = seconds;
    },
    stop() {
      clock.stop();
      clock.disconnect();
    },
  };
}

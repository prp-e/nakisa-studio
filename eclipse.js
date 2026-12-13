// The wave reacts to measured audio and the current modulation settings.
export function eclipse(canvas, p, analyser, time) {
  const w = canvas.width,
    h = canvas.height,
    x = w / 2,
    y = h * 0.44,
    r = Math.min(w * 0.26, h * 0.265);
  const c = canvas.getContext("2d");
  c.clearRect(0, 0, w, h);
  let seed = 127;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 490; i++) {
    const a = rand() * w,
      b = rand() * h;
    c.fillStyle = "rgba(255,175,240," + rand() * 0.78 + ")";
    c.fillRect(a, b, rand() * 3, rand() * 3);
  }
  const aura = c.createRadialGradient(x, y, r * 0.9, x, y, r * 1.83);
  ["#ff4e00", "#ff4210db", "#fb165d80", "#9e1d9530", "#51147a00"].forEach(
    (v, i) => aura.addColorStop(i / 4, v),
  );
  c.fillStyle = aura;
  c.fillRect(0, 0, w, h);
  for (let i = 26; i >= 0; i--) {
    c.beginPath();
    c.arc(x, y, r + i * 6, 0, Math.PI * 2);
    c.strokeStyle = i ? "rgba(255,65,112," + (1 - i / 27) + ")" : "#fff893";
    c.lineWidth = i ? 1.7 : 5;
    if (!i) {
      c.fillStyle = "#100621";
      c.fill();
      c.shadowColor = "#ff9600";
      c.shadowBlur = 15;
    }
    c.stroke();
  }
  const colors = c.createLinearGradient(0, 0, w, 0);
  ["#6737ff", "#fe55ea", "#ff50a4", "#74edff", "#6631ff"].forEach((v, i) =>
    colors.addColorStop(i / 4, v),
  );
  const data = new Uint8Array(512);
  analyser?.getByteTimeDomainData(data);
  c.strokeStyle = colors;
  c.shadowColor = "#ff21c5";
  c.shadowBlur = 5;
  for (let j = 0; j < 15; j++) {
    c.beginPath();
    c.lineWidth = 1.6;
    for (let a = 0; a < w; a += 2) {
      const u = a / w,
        phase = u * Math.PI * 5 + time * p.rate;
      const signal = analyser ? (data[Math.floor(u * 512)] - 128) * 0.32 : 0;
      c.lineTo(
        a,
        h * 0.59 +
          signal +
          Math.sin(phase + j * 0.19) * h * (0.05 + p.mod * 0.11) +
          Math.cos(u * 11 + j * 0.15) * 23,
      );
    }
    c.stroke();
  }
  c.shadowBlur = 0;
}
export function curve(type, p) {
  const d =
    type === "Filter"
      ? "M0 12 H" +
        (20 + p.cutoff / 110) +
        " q10 -" +
        p.res * 2 +
        " 19 3 t53 50 H230"
      : "M0 65 L" +
        (12 + p.attack * 22) +
        " 6 L" +
        (60 + p.decay * 23) +
        " " +
        (60 - p.sustain * 43) +
        " H145 L" +
        (170 + p.release * 14) +
        " 65";
  return (
    '<svg class="curve" viewBox="0 0 230 70" preserveAspectRatio="none"><path d="' +
    d +
    ' V70 H0Z" fill="#ff492428" /><path d="' +
    d +
    '" stroke="#ff8746" stroke-width="2.5" fill="none"/></svg>'
  );
}

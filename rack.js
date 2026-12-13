import { spaces, delays, divisions, delaySeconds } from "./effects.js";
import { waves } from "./song.js";
import { curve } from "./eclipse.js";
export const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
export const btn = (act, text, on = false, title = "") =>
  '<button data-act="' +
  act +
  '" class="' +
  (on ? "active" : "") +
  '" title="' +
  title +
  '">' +
  text +
  "</button>";
export const options = (values, current) =>
  values
    .map(
      (v) =>
        "<option " +
        (v == current ? "selected" : "") +
        ">" +
        escape(v) +
        "</option>",
    )
    .join("");
export const angle = (v, min, max) =>
  (270 * (v - min)) / (max - min) - 135 + "deg";
export function rack(tr, bpm) {
  const p = tr.patch;
  function dial(k, label, min = 0, max = 1, step = 0.01, cls = "") {
    const v = p[k];
    return (
      '<label class="dial ' +
      cls +
      '"><i style="--angle:' +
      angle(v, min, max) +
      '"></i><span>' +
      label +
      '</span><input aria-label="' +
      label +
      " (" +
      k +
      ')" type="range" min="' +
      min +
      '" max="' +
      max +
      '" step="' +
      step +
      '" value="' +
      v +
      '" data-param="' +
      k +
      '"></label>'
    );
  }
  const select = (key, label, values, current) =>
    '<select aria-label="' +
    label +
    '" data-effect="' +
    key +
    '">' +
    options(values, current) +
    "</select>";
  const synced = p.sync && p.sync !== "Free";
  const knobs = (...ds) => '<div class="knobs">' + ds.join("") + "</div>";
  const box = (title, body) =>
    '<div class="module"><b>' + title + "</b>" + body + "</div>";
  const wave = (k) =>
    '<select aria-label="Oscillator ' +
    k +
    '" data-wave="' +
    k +
    '">' +
    options(waves, p[k]) +
    "</select>";
  return (
    '<div class="module hero"><canvas id="sun" width="880" height="590"></canvas><div class="row"><b>' +
    escape(p.name) +
    "</b>" +
    btn("preview", "▷ Hear") +
    btn("fx", "Arp / FX") +
    btn("preset", "Save") +
    "</div>" +
    '<div class="wings"><div class="wing">' +
    box(
      "OSC A",
      wave("a") +
        knobs(dial("mix", "A / B"), dial("detune", "Detune", 0, 50, 1)),
    ) +
    box(
      "OSC B",
      wave("b") +
        knobs(dial("interval", "Tune", -24, 24, 1), dial("sub", "Sub")),
    ) +
    "</div>" +
    dial("mod", "MOD", 0, 1, 0.01, "big") +
    '<div class="wing">' +
    box("LFO", knobs(dial("rate", "Rate", 0.01, 12), dial("noise", "Noise"))) +
    box("Drive", knobs(dial("drive", "Drive"), dial("fuzz", "Fuzz"))) +
    "</div></div>" +
    '<div class="macros">' +
    knobs(
      dial("cutoff", "Cutoff", 80, 12000, 1),
      dial("res", "Reso", 0, 18),
      dial("mix", "Blend"),
      dial("mod", "Depth"),
      dial("echo", "Delay"),
      dial("space", "Reverb"),
    ) +
    "</div></div>" +
    '<div class="pair">' +
    box(
      "ADSR",
      curve("ADSR", p) +
        knobs(
          dial("attack", "A", 0.001, 2, 0.001),
          dial("decay", "D", 0.01, 2),
          dial("sustain", "S"),
          dial("release", "R", 0.02, 3),
        ),
    ) +
    box(
      "Filter",
      curve("Filter", p) +
        knobs(
          dial("cutoff", "Cutoff", 80, 12000, 1),
          dial("res", "Q", 0, 18),
          dial("rate", "Rate", 0.01, 12),
          dial("mod", "Env LFO"),
        ),
    ) +
    "</div>" +
    '<div class="trio">' +
    box("Distortion", knobs(dial("drive", "Drive"), dial("fuzz", "Fuzz"))) +
    box(
      "Delay",
      select("delayType", "Delay type", delays, p.delayType || "Digital") +
        select(
          "sync",
          "Delay sync",
          ["Free", ...Object.keys(divisions).map((d) => "Sync " + d)],
          synced ? "Sync " + p.sync : "Free",
        ) +
        knobs(
          synced
            ? "<small>" +
                Math.round(delaySeconds(p, bpm) * 1000) +
                " ms</small>"
            : dial("time", "Time", 0.01, 1),
          dial("feedback", "Feed", 0, 0.78),
          dial("echo", "Mix"),
        ),
    ) +
    box(
      "Reverb",
      select("reverbType", "Reverb type", spaces, p.reverbType || "Hall") +
        knobs(
          dial("pre", "Pre", 0, 0.3),
          dial("tone", "Tone", 200, 12000, 1),
          dial("space", "Wet/Dry"),
        ),
    ) +
    "</div>"
  );
}

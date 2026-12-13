import { span, windowNotes, shapes, chordName } from "./roll.js";
import { bar, grids, drums, kits, events } from "./song.js";
import { btn, options, escape } from "./rack.js";
export const letters = Array.from({ length: 4096 }, (_, i) =>
  i < 26 ? String.fromCharCode(65 + i) : "P" + (i + 1),
);
export const noteName = (p) =>
  "C C# D D# E F F# G G# A A# B".split(" ")[p % 12] + (Math.floor(p / 12) - 1);
function phrase(tr, scene, current) {
  return (
    '<span class="phrase">' +
    tr.loops[scene]
      .map((id, j) => {
        const level =
          id < 0
            ? 0
            : Math.min(
                1,
                0.17 + tr.patterns[id].reduce((sum, n) => sum + n.v, 0) * 0.15,
              );
        return (
          '<i style="height:' +
          Math.max(4, level * 100) +
          "%;opacity:" +
          (level ? 1 : 0.17) +
          '" class="' +
          (j === current ? "now" : "") +
          '"></i>'
        );
      })
      .join("") +
    "</span>"
  );
}
function thumbnail(tr, id, b) {
  if (id < 0 && (tr.audio || b == null)) return "";
  const held =
    b == null || tr.audio ? [] : windowNotes(tr, b, 1).filter((n) => n.t < 0);
  if (id < 0 && !held.length) return "";
  let lines = "";
  if (tr.audio) {
    const samples = tr.audio.getChannelData(0);
    for (let x = 0; x < 64; x++) {
      const a = Math.abs(samples[Math.floor((x * samples.length) / 64)]) * 24;
      lines +=
        '<rect x="' +
        x * 3 +
        '" y="' +
        (16 - a) +
        '" width="2" height="' +
        (1 + 2 * a) +
        '"/>';
    }
  } else
    for (const n of [...held, ...events(tr, id)]) {
      const h = tr.kit != null ? 4 + n.v * 22 : 2.5;
      const y = tr.kit != null ? 16 - h / 2 : 27 - (n.p % 24);
      lines +=
        '<rect x="' +
        n.t +
        '" y="' +
        y +
        '" width="' +
        Math.max(3, n.d - 2) +
        '" height="' +
        h +
        '"/>';
    }
  return (
    '<svg viewBox="0 0 192 32" fill="currentColor" preserveAspectRatio="none">' +
    lines +
    "</svg>"
  );
}
export function arrange(song, ui, player) {
  const live = player.live;
  const length = live
    ? (song.scenes?.length ?? 4)
    : song.tracks[0].clips.length;
  return (
    '<div class="row">' +
    btn("arrange", "Arrange", !live) +
    btn("live", "Live Loops", !!live) +
    (live
      ? btn("capture", ui.capture ? "Capturing" : "Capture", ui.capture)
      : btn("more", "+ 4 bars")) +
    (live
      ? btn("scenes", "Scenes", ui.scenes, "Enable whole-scene launches")
      : "") +
    (song.scenes
      ? live
        ? ui.scenes
          ? btn("follow", "Follow", player.follow, "Follow the song sections")
          : ""
        : '<select aria-label="Jump to section" id="section">' +
          options(
            song.scenes.map((s) => s.start + 1 + " · " + s.name),
            "",
          ) +
          "</select>"
      : "") +
    (live
      ? '<button id="liveBeat" data-act="metronome" aria-label="Metronome" aria-pressed="' +
        player.metronome +
        '" title="Toggle audible metronome"><span>Click</span><i></i><i></i><i></i><i></i></button>'
      : "") +
    btn("help", "?") +
    '</div><div class="scroll"><div style="--lanes:' +
    Math.max(3, song.tracks.length) +
    ";min-width:calc(var(--side) + " +
    length * (live && song.scenes ? 53 : length > 32 ? 22 : 13) +
    'px);height:100%"><div class="ruler">' +
    Array.from({ length }, (_, i) =>
      live && !ui.scenes
        ? '<span class="liveHeading">' +
          escape(song.scenes?.[i].name ?? letters[i]) +
          "</span>"
        : btn(
            (live ? "scene:" : "seek:") + i,
            live ? "▶ " + escape(song.scenes?.[i].name ?? letters[i]) : i + 1,
            live && player.live.every((id) => id === i),
          ),
    ).join("") +
    "</div>" +
    song.tracks
      .map((tr, i) => {
        const clips = live ? Array.from({ length }, (_, i) => i) : tr.clips;
        return (
          '<div class="lane" style="--track:' +
          tr.color +
          '"><div class="label ' +
          (i === ui.i ? "selected" : "") +
          '">' +
          (live
            ? btn(
                "launch:" + i,
                (player.queued.has(i) ? "◷ " : live[i] >= 0 ? "■ " : "▶ ") +
                  escape(tr.name),
                false,
                player.queued.has(i)
                  ? "Cancel queued change"
                  : live[i] >= 0
                    ? "Stop this track next bar"
                    : "Launch first populated cell",
              )
            : btn("select:" + i, escape(tr.name))) +
          (!live && song.tracks.length > 1
            ? '<button class="remove-track" aria-label="Remove ' +
              escape(tr.name) +
              '" title="Remove track (undo available)" data-act="remove:' +
              i +
              '">×</button>'
            : "") +
          "<div>" +
          btn("mute:" + i, "M", tr.mute, "Mute") +
          btn("solo:" + i, "S", tr.solo, "Solo") +
          '<input type="range" min="0" max="1" step=".01" aria-label="Volume ' +
          i +
          '" data-vol="' +
          i +
          '" value="' +
          tr.volume +
          '"></div></div><div class="bars">' +
          clips
            .map((id, b) => {
              const stopping =
                live && player.queued.get(i) === -1 && live[i] === id;
              const queued = live && (player.queued.get(i) === id || stopping);
              return (
                '<button data-act="clip:' +
                i +
                ":" +
                b +
                '" title="' +
                (live
                  ? (queued
                      ? "Cancel queued change · "
                      : live[i] === id
                        ? "Stop next bar · "
                        : "Launch · ") +
                    escape(tr.name) +
                    " · "
                  : "Edit bar " + (b + 1) + " · ") +
                (live && song.scenes
                  ? escape(song.scenes[b].name)
                  : letters[id] || "empty") +
                '" class="' +
                (id >= 0
                  ? "clip "
                  : !live && !tr.audio && windowNotes(tr, b, 1).length
                    ? "clip held "
                    : "") +
                (live && live[i] === id ? "current " : "") +
                (!live && ui.i === i && b > ui.b && b < ui.b + ui.span
                  ? "in-range "
                  : "") +
                (queued ? "pending " : "") +
                (queued || (!live && ui.i === i && ui.b === b) ? "focus" : "") +
                '">' +
                (queued
                  ? stopping
                    ? "■ Stop"
                    : "▶ Next"
                  : live && tr.loops
                    ? phrase(
                        tr,
                        id,
                        live[i] === id
                          ? player.steps[i] % tr.loops[id].length
                          : -1,
                      )
                    : thumbnail(tr, id, live ? null : b)) +
                "</button>"
              );
            })
            .join("") +
          (live ? "" : '<i class="cursor"></i>') +
          "</div></div>"
        );
      })
      .join("") +
    "</div></div>"
  );
}
export function editor(song, ui) {
  const tr = song.tracks[ui.i],
    kit = tr.kit != null,
    countBars = span(tr, ui),
    duration = countBars * bar,
    notes = ui.live
      ? tr.patterns[ui.pat].map((n, index) => ({ ...n, b: ui.b, index }))
      : windowNotes(tr, ui.b, countBars),
    step = grids[ui.grid];
  let head =
    '<div class="row">' +
    btn("roll", kit ? "Drums" : "Piano Roll", !ui.mix) +
    btn("mix", "Mixer", ui.mix) +
    btn("track", "Track") +
    (!ui.mix && !ui.live && !tr.audio
      ? btn("prev", "‹", false, "Previous bars") +
        '<select id="span" aria-label="Bars in piano roll">' +
        options(
          [1, 2, 4, 8, 16].map((n) => n + " bar" + (n > 1 ? "s" : "")),
          ui.span + " bar" + (ui.span > 1 ? "s" : ""),
        ) +
        "</select>" +
        btn("next", "›", false, "Next bars")
      : "");
  if (ui.mix)
    return (
      head +
      '</div><div class="scroll"><div class="strip">Track <span>Volume</span><span>Pan</span></div>' +
      song.tracks
        .map(
          (t, i) =>
            '<div class="strip" style="--track:' +
            t.color +
            '">' +
            btn("select:" + i, escape(t.name)) +
            '<input type="range" aria-label="Level ' +
            i +
            '" data-vol="' +
            i +
            '" value="' +
            t.volume +
            '" min="0" max="1" step=".01"><input type="range" aria-label="Pan ' +
            i +
            '" data-pan="' +
            i +
            '" value="' +
            t.pan +
            '" min="-1" max="1" step=".01"></div>',
        )
        .join("") +
      "</div>"
    );
  head +=
    '<select aria-label="Pattern" id="pattern">' +
    options(
      ["Empty", ...letters.slice(0, tr.patterns.length)],
      !ui.live && tr.clips[ui.b] < 0 ? "Empty" : letters[ui.pat],
    ) +
    "</select>" +
    btn("copy", "Copy", false, ui.live ? "Copy pattern" : "Copy selected bar") +
    btn(
      "paste",
      "Paste",
      false,
      ui.live ? "Paste pattern" : "Paste into the selected bar",
    ) +
    btn("clear", "Clear", false, "Clear notes starting in the selected bar") +
    "</div>";
  if (tr.audio)
    return (
      head +
      '<div class="row">Recorded audio · ' +
      tr.audio.duration.toFixed(2) +
      " seconds · Adjacent bars play continuously</div>"
    );
  head +=
    '<div class="row">Grid <select id="grid" aria-label="Grid">' +
    options(Object.keys(grids), ui.grid) +
    "</select>" +
    (kit
      ? ""
      : '<select id="shape" aria-label="Draw notes or chords">' +
        options(Object.keys(shapes), ui.shape) +
        "</select>") +
    ' Velocity <input aria-label="Note velocity" id="velocity" type="range" min=".05" max="1" step=".01" value="' +
    ui.v +
    '">' +
    (kit
      ? '<select id="kit" aria-label="Drum kit">' +
        options(kits, kits[tr.kit]) +
        "</select>"
      : btn("lower", "− Oct") + btn("higher", "+ Oct")) +
    "</div>";
  const count = kit ? 8 : 24,
    top = kit ? 0 : ui.oct + 23;
  const keys = Array.from({ length: count }, (_, i) => {
    const p = kit ? i : top - i,
      name = kit ? drums[p] : noteName(p);
    return (
      '<button data-act="key:' +
      p +
      '" class="' +
      (name.includes("#") ? "sharp" : "") +
      '">' +
      name +
      "</button>"
    );
  });
  return (
    head +
    '<div class="scroll"><div class="rollWrap" style="min-width:' +
    (55 + countBars * 116) +
    'px"><div class="measure">' +
    Array.from(
      { length: countBars },
      (_, i) =>
        "<span>" +
        (ui.live ? letters[ui.pat] : ui.b + i + 1) +
        " " +
        (kit ? "" : chordName(notes, i * bar)) +
        "</span>",
    ).join("") +
    '</div><div class="roll" style="height:' +
    Math.max(145, count * 13) +
    "px;--track:" +
    tr.color +
    '"><div class="keys">' +
    keys.join("") +
    '</div><div id="notes" style="--step:' +
    (step / duration) * 100 +
    "%;--measure:" +
    100 / countBars +
    "%;--pitch:" +
    100 / count +
    '%">' +
    notes
      .map(({ t, p, d, v, b, index }) => {
        const row = kit ? p : top - p;
        if (row < 0 || row >= count) return "";
        return (
          '<button class="note" title="Drag to move · Right edge resizes · Click to remove · Shift-click for velocity" data-note="' +
          index +
          '" data-column="' +
          b +
          '" style="left:' +
          (Math.max(0, t) / duration) * 100 +
          "%;width:" +
          ((Math.min(duration, t + d) - Math.max(0, t)) / duration) * 100 +
          "%;top:" +
          (row / count) * 100 +
          "%;height:" +
          100 / count +
          "%;opacity:" +
          (0.35 + 0.65 * v) +
          '"></button>'
        );
      })
      .join("") +
    '<i class="cursor"></i></div></div></div></div>'
  );
}

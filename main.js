import { copyBar, canPaste, pasteBar } from "./bars.js";
import { span, writable, assign, shapes } from "./roll.js";
import {
  enterLive,
  queueCell,
  followSong,
  livePattern,
  sectionAt,
} from "./scenes.js";
import { bank, bar, demo, grids, kits, trackFor } from "./song.js";
import { render } from "./engine.js";
import { encode } from "./encode.js";
import { rack, btn, options, escape, angle } from "./rack.js";
import { eclipse, curve } from "./eclipse.js";
import { arrange, editor, letters } from "./editors.js";
import { Player } from "./player.js";
import { download, save, read } from "./files.js";
const $ = (q) => document.querySelector(q),
  all = (q) => document.querySelectorAll(q);
const player = new Player(),
  modal = $("#modal");
let song = demo(),
  user = JSON.parse(localStorage.getItem("nakisa-presets") || "[]");
const ui = {
  i: 2,
  b: 0,
  pat: 0,
  oct: 48,
  grid: "1/16",
  span: 4,
  shape: "Note",
  live: false,
  scenes: false,
  v: 0.75,
  mix: false,
  capture: false,
};
const tr = () => song.tracks[ui.i],
  patch = () => tr().patch,
  notes = () =>
    !player.live && tr().clips[ui.b] < 0 ? [] : tr().patterns[ui.pat];
function target(b) {
  if (player.live) return notes();
  const ns = writable(song, tr(), b);
  ui.pat = Math.max(0, tr().clips[ui.b]);
  return ns;
}
let buffer,
  toast,
  recording,
  drag,
  edit,
  rendering = false;
const undo = [],
  redo = [];
function tell(s) {
  clearTimeout(toast);
  $("#notice").hidden = false;
  $("#notice").textContent = s;
  toast = setTimeout(() => ($("#notice").hidden = true), 3600);
}
function show(html) {
  modal.innerHTML = html + "<hr>" + btn("close", "Close");
  modal.showModal();
}
function snapshot() {
  return {
    ...song,
    tracks: song.tracks.map(({ audio, source, ...t }) => ({
      ...structuredClone(t),
      audio,
      source,
    })),
  };
}
function mark() {
  undo.push(snapshot());
  if (undo.length > 60) undo.shift();
  redo.length = 0;
}
function restore(from, to) {
  if (!from.length) return tell("No more edits");
  to.push(snapshot());
  const { i, b, oct } = ui;
  load(from.pop());
  select(
    Math.min(i, song.tracks.length - 1),
    Math.min(b, song.tracks[0].clips.length - 1),
  );
  ui.oct = oct;
  draw();
}
function load(s) {
  player.stop();
  player.live = null;
  player.queued.clear();
  ui.capture = false;
  player.loop = false;
  song = s;
  select(s.scenes && s.tracks.length > 2 ? 2 : 0, 0);
  draw();
}
function select(i, b = ui.b) {
  ui.i = i;
  ui.b = b;
  ui.pat = tr().clips[b] < 0 ? 0 : tr().clips[b];
  const pitches = notes().map((n) => n.p);
  ui.oct = pitches.length
    ? Math.max(0, Math.floor(Math.min(...pitches) / 12) * 12)
    : 48;
}
function library() {
  const q = $("#search").value.toLowerCase(),
    list = [...user, ...bank],
    groups = new Map();
  list.forEach((p, i) => {
    if (!p.name.toLowerCase().includes(q)) return;
    const g = i < user.length ? "My sounds" : p.group;
    groups.set(
      g,
      (groups.get(g) || "") +
        '<button data-act="sound:' +
        i +
        '" class="' +
        (p.name === patch().name ? "chosen" : "") +
        '">' +
        escape(p.name) +
        "</button>",
    );
  });
  $("#library").innerHTML =
    Array.from(
      groups,
      ([g, html]) =>
        "<details " +
        (q || g === patch().group || g === "My sounds" ? "open" : "") +
        "><summary>" +
        g +
        "</summary>" +
        html +
        "</details>",
    ).join("") || "No matching sounds";
}
function replace(id, html) {
  const old = $(id + " .scroll"),
    y = old?.scrollTop || 0,
    x = old?.scrollLeft || 0;
  $(id).innerHTML = html;
  const sc = $(id + " .scroll");
  if (sc) {
    sc.scrollTop = y;
    sc.scrollLeft = x;
  }
}
let liveView = false,
  lastVisibleBar = -1;
function lanes() {
  const changed = liveView !== !!player.live;
  liveView = !!player.live;
  replace("#arrange", arrange(song, ui, player));
  if (changed) {
    $("#arrange .scroll").scrollLeft = 0;
    lastVisibleBar = -1;
  }
}
function roll() {
  replace("#editor", editor(song, ui));
}
function draw() {
  ui.live = !!player.live;
  player.loopStart = ui.b * bar;
  player.loopEnd = (ui.b + span(tr(), ui)) * bar;
  if (
    player.loop &&
    !player.live &&
    (player.pos < player.loopStart || player.pos >= player.loopEnd)
  )
    player.pos = player.loopStart;
  $("#tempo").value = song.bpm;
  $("#title").value = song.name;
  $("#play").textContent = player.running ? "Ⅱ" : "▶";
  $("#loop").classList.toggle("active", player.loop);
  library();
  lanes();
  roll();
  $("#rack").innerHTML = rack(tr(), song.bpm);
  player.bus?.update(song.tracks, song.bpm);
}
function preview(p = tr().kit != null ? 0 : (notes()[0]?.p ?? 60)) {
  lastPreview = performance.now();
  return player.preview(tr(), p, song.bpm);
}
async function play() {
  if (player.running) player.stop(player.pos);
  else await player.play(song);
  draw();
}
function add(kit = false) {
  const t = trackFor(song.tracks.length);
  if (kit) {
    t.kit = 0;
    t.name = "Studio Drums";
    t.patch.space = 0.06;
    t.patch.echo = 0;
  }
  t.clips = Array(song.tracks[0].clips.length).fill(-1);
  t.clips[ui.b] = 0;
  if (song.scenes)
    t.loops = song.scenes.map((s, i) => Array(s.bars).fill(i % 4));
  song.tracks.push(t);
  if (player.live) player.steps.push(0);
  player.live?.push(-1);
  select(song.tracks.length - 1);
  ui.mix = false;
}
async function startLive() {
  if (player.running) return;
  // Start on a full downbeat even when entering from a paused arrangement.
  player.pos -= player.pos % bar;
  await player.play(song);
}
player.onBar = (b) => {
  if (ui.capture)
    song.tracks.forEach(
      (t, i) => (t.clips[b] = livePattern(t, player.live[i], player.steps[i])),
    );
  lanes();
};
function resetLive() {
  player.live = null;
  player.queued.clear();
  ui.capture = false;
}
async function action(str, e) {
  const [a, x, y] = str.split(":"),
    i = Number(x),
    b = Number(y);
  if (modal.open) modal.close();
  switch (a) {
    case "close":
      return;
    case "help":
      return show(
        "<h3>Play Silk Road</h3><p>Space plays or pauses. Use A S D F G H J K to audition notes. Drag dials vertically. Click a timeline bar to start editing. Choose 1–16 bars and enable ↻ to loop that range. Right-click a timeline bar to copy it, then right-click a compatible destination to paste. Shift-click a bar to copy the selected pattern. Edits to repeated bars are independent.</p><p>Choose Note or a chord shape. Click to draw, drag to hold across bars, drag a note to move it or pull its right edge to resize. Click a note to remove it or Shift-click for velocity.</p><p>Delay Sync follows BPM. D means dotted and T means triplet. Free uses the Time dial. Mix and Wet/Dry go from dry on the left to wet on the right.</p><p>Live Loops starts silent. Click ▶ or a cell to play one track. Later starts and stops wait for the next bar. Click the pending cell again to cancel. Enable Click for a metronome or Scenes for whole columns and Follow. Capture writes playing patterns over the timeline. Export renders the arrangement. Save your project from File before leaving.</p>",
      );
    case "file":
      return show(
        "<h3>Nakisa Studio</h3>" +
          btn("new", "New project") +
          btn("demo", "Silk Road demo") +
          "<br>" +
          btn("save", "Save project") +
          btn("open", "Open project") +
          "<br>" +
          btn("import", "Import audio") +
          btn("help", "Help"),
      );
    case "new":
    case "demo": {
      mark();
      const s = demo();
      if (a === "new") {
        delete s.scenes;
        s.name = "Untitled";
        s.bpm = 110;
        s.tracks = [trackFor(0)];
        s.tracks[0].clips[0] = 0;
      }
      return load(s);
    }
    case "save":
      return save(song);
    case "open":
      return $("#project").click();
    case "import":
      return $("#sample").click();
    case "record":
      return record();
    case "undo":
      return restore(undo, redo);
    case "redo":
      return restore(redo, undo);
    case "play":
      return play();
    case "start":
    case "seek": {
      const playing = player.running;
      if (!player.live) select(ui.i, i || 0);
      player.stop((i || 0) * bar);
      if (playing) await player.play(song);
      break;
    }
    case "stop":
      player.stop();
      if (player.live) {
        enterLive(song, player, 0);
        ui.capture = false;
      }
      break;
    case "loop":
      player.loop = !player.loop;
      if (player.loop) player.pos = ui.b * bar;
      break;
    case "preview":
      return preview();
    case "key":
      return preview(i);
    case "add":
      return show(
        "<h3>Add track</h3>" +
          btn("synth", "Synth") +
          btn("drum", "Drums") +
          btn("import", "Audio"),
      );
    case "synth":
    case "drum":
      mark();
      add(a === "drum");
      break;
    case "track":
      return show(
        '<h3>Track</h3><input id="rename" maxlength="35" value="' +
          escape(tr().name) +
          '">' +
          btn("rename", "Rename") +
          btn("remove", "Delete track"),
      );
    case "rename":
      mark();
      tr().name = $("#rename").value || tr().name;
      break;
    case "remove":
      if (song.tracks.length === 1) return tell("Keep at least one track");
      mark();
      {
        const index = Number.isInteger(i) ? i : ui.i;
        const wasPlaying = player.running;
        const name = song.tracks[index].name;
        player.stop(player.pos);
        resetLive();
        song.tracks.splice(index, 1);
        select(Math.min(ui.i - (index < ui.i ? 1 : 0), song.tracks.length - 1));
        if (wasPlaying) await player.play(song);
        tell(name + " removed · Undo to restore");
      }
      break;
    case "more":
      if (tr().clips.length >= 512) return tell("512 bar limit");
      mark();
      song.tracks.forEach((t) => t.clips.push(-1, -1, -1, -1));
      break;
    case "select":
      select(i);
      break;
    case "mute":
    case "solo":
      mark();
      song.tracks[i][a] = !song.tracks[i][a];
      break;
    case "live":
      if (!player.live) {
        const b = Math.floor(player.pos / bar);
        player.stop(b * bar);
        player.loop = false;
        ui.scenes = false;
        enterLive(song, player, b);
      }
      break;
    case "metronome":
      player.metronome = !player.metronome;
      return lanes();
    case "scenes":
      ui.scenes = !ui.scenes;
      if (!ui.scenes) player.follow = false;
      return lanes();
    case "launch": {
      const track = song.tracks[i];
      if (player.queued.has(i)) {
        player.queued.delete(i);
        return lanes();
      }
      const first = track.loops
        ? track.loops.findIndex((ids) =>
            ids.some((id) => track.patterns[id]?.length),
          )
        : track.patterns.slice(0, 4).findIndex((ns) => ns.length);
      const id = player.live[i] >= 0 ? player.live[i] : first;
      if (id < 0) {
        select(i);
        draw();
        return tell("Draw a pattern to launch this track");
      }
      return action("clip:" + i + ":" + id, e);
    }
    case "follow":
      followSong(song, player, Math.floor(player.pos / bar));
      await startLive();
      break;
    case "arrange":
      resetLive();
      break;
    case "capture":
      if (!ui.capture) mark();
      ui.capture = !ui.capture;
      break;
    case "scene":
      player.follow = false;
      song.tracks.forEach((_, n) => player.queued.set(n, i));
      await startLive();
      break;
    case "clip": {
      if (player.live) {
        select(i);
        ui.pat = tr().loops?.[b].find((id) => id >= 0) ?? (song.scenes ? 0 : b);
        queueCell(player, i, b);
        await startLive();
      } else {
        const paint = ui.pat;
        if (e.shiftKey && ui.i === i) {
          mark();
          assign(song, tr(), b, paint);
        }
        select(i, b);
        ui.mix = false;
        if (!player.running) player.pos = b * bar;
        if (player.loop) player.pos = b * bar;
      }
      break;
    }
    case "prev":
    case "next":
      select(
        ui.i,
        Math.min(
          tr().clips.length - 1,
          Math.max(0, ui.b + (a === "prev" ? -1 : 1) * ui.span),
        ),
      );
      break;
    case "mix":
      ui.mix = true;
      break;
    case "roll":
      ui.mix = false;
      break;
    case "lower":
    case "higher":
      ui.oct = Math.max(0, Math.min(96, ui.oct + (a === "lower" ? -12 : 12)));
      return roll();
    case "copy":
      if (!player.live) {
        const source = copyBar(tr(), ui.b);
        if (!source) return tell("This bar is empty");
        clipboardBar = source;
        return tell("Copied bar " + (ui.b + 1));
      }
      buffer = structuredClone(notes());
      return tell("Pattern copied");
    case "paste":
      if (!player.live) {
        if (!canPaste(tr(), clipboardBar))
          return tell("Copy a compatible bar first");
        mark();
        pasteBar(song, tr(), ui.b, clipboardBar);
        select(ui.i, ui.b);
        tell("Pasted into bar " + (ui.b + 1));
        break;
      }
      if (!buffer || buffer.some((n) => n.p < 8 != (tr().kit != null)))
        return tell("Copy a compatible pattern first");
      mark();
      target(ui.b).splice(0, Infinity, ...structuredClone(buffer));
      break;
    case "clear":
      mark();
      target(ui.b).length = 0;
      break;
    case "sound":
      mark();
      if (tr().kit != null || tr().audio) add();
      tr().patch = { ...[...user, ...bank][i] };
      tr().name = patch().name;
      preview();
      break;
    case "preset":
      return show(
        '<h3>Save to My sounds</h3><input id="newName" maxlength="40" value="' +
          escape(patch().name) +
          '">' +
          btn("store", "Save preset"),
      );
    case "store": {
      const name = $("#newName").value.trim();
      if (!name) return;
      mark();
      patch().name = name;
      patch().group = "My sounds";
      user = [{ ...patch() }, ...user.filter((p) => p.name !== name)];
      localStorage.setItem("nakisa-presets", JSON.stringify(user));
      break;
    }
    case "fx":
      return show(
        '<h3>Arpeggiator</h3>Order <select id="arp">' +
          options(["Off", "Up", "Down", "Bounce"], patch().arp) +
          '</select> Step <select id="speed">' +
          options(
            ["1/4", "1/8", "1/16", "1/8 T", "1/16 T"],
            Object.keys(grids).find((g) => grids[g] === patch().speed),
          ) +
          "</select><p>Hold chords in the piano roll. Use the rack below the oscillator to dial in distortion, delay and reverb.</p>" +
          btn("apply", "Apply"),
      );
    case "apply":
      mark();
      patch().arp = $("#arp").value;
      patch().speed = grids[$("#speed").value];
      break;
    case "export":
      return show(
        "<h3>Export arrangement</h3><p>Stereo · 44.1 kHz · Includes a six-second effects tail</p>" +
          ["wav", "mp3", "ogg"]
            .map((f) => btn("bounce:" + f, f.toUpperCase()))
            .join(""),
      );
    case "bounce": {
      if (rendering) return;
      rendering = true;
      player.stop();
      draw();
      tell("Rendering " + x.toUpperCase() + "…");
      try {
        const name = song.name;
        download(await encode(await render(snapshot()), x), name + "." + x);
        tell("Export ready");
      } finally {
        rendering = false;
      }
      return;
    }
  }
  draw();
}
function report(err) {
  console.error(err);
  tell(err.message || "Unable to complete operation");
}
document.addEventListener("click", (e) => {
  const target = e.target.closest("[data-act]");
  if (target) action(target.dataset.act, e).catch(report);
});
let clipboardBar = null;
const barMenu = $("#bar-menu");
document.oncontextmenu = (e) => {
  const cell = e.target.closest('.bars button[data-act^="clip:"]');
  if (!cell) return;
  e.preventDefault();
  if (player.live) return;
  const [, i, b] = cell.dataset.act.split(":").map(Number);
  const track = song.tracks[i];
  const source = copyBar(track, b);
  const copy = $("#copy-bar"),
    paste = $("#paste-bar");
  barMenu.querySelector("strong").textContent =
    "Bar " + (b + 1) + " · " + track.name;
  copy.disabled = !source;
  paste.disabled = !canPaste(track, clipboardBar);
  paste.title = !clipboardBar
    ? "Copy a bar first"
    : paste.disabled
      ? "Choose a compatible track"
      : "Replace bar " + (b + 1);
  copy.onclick = () => {
    clipboardBar = source;
    barMenu.hidePopover();
    tell("Copied bar " + (b + 1));
  };
  paste.onclick = () => {
    barMenu.hidePopover();
    select(i, b);
    ui.mix = false;
    action("paste", e).catch(report);
  };
  barMenu.showPopover();
  barMenu.style.left =
    Math.max(4, Math.min(e.clientX, innerWidth - barMenu.offsetWidth - 6)) +
    "px";
  barMenu.style.top =
    Math.max(4, Math.min(e.clientY, innerHeight - barMenu.offsetHeight - 6)) +
    "px";
  barMenu.querySelector("button:enabled")?.focus({ preventScroll: true });
};
async function audio(blob, name) {
  await player.init();
  const decoded = await player.ctx.decodeAudioData(await blob.arrayBuffer());
  const source = await new Promise((ok, fail) => {
    const reader = new FileReader();
    reader.onload = () => ok(reader.result);
    reader.onerror = fail;
    reader.readAsDataURL(blob);
  });
  const length = Math.ceil((decoded.duration * song.bpm) / 240),
    end = ui.b + length;
  if (end > 512) throw Error("Recording exceeds the 512-bar arrangement");
  mark();
  for (const track of song.tracks)
    while (track.clips.length < end) track.clips.push(-1);
  add();
  const t = tr();
  t.clips.fill(0, ui.b, end);
  t.name = name;
  t.source = source;
  t.audio = decoded;
  t.patch.space = 0;
  t.patch.echo = 0;
  t.patterns[0] = [{ t: 0, p: 60, d: bar, v: 1 }];
  draw();
  tell("Audio loaded · " + length + " bars in the arrangement.");
}
async function record() {
  if (recording) {
    recording.stop();
    return;
  }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  try {
    const rec = (recording = new MediaRecorder(stream)),
      parts = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      recording = null;
      $(".record").classList.remove("on");
      audio(new Blob(parts, { type: rec.mimeType }), "Recording").catch(report);
    };
    rec.start();
    $(".record").classList.add("on");
    tell("Recording microphone · Click again to stop");
  } catch (err) {
    stream.getTracks().forEach((t) => t.stop());
    recording = null;
    throw err;
  }
}
document.onchange = async (e) => {
  const el = e.target,
    v = el.value;
  try {
    if (el.id === "project" && el.files[0]) {
      await player.init();
      const project = await read(await el.files[0].text(), player.ctx);
      mark();
      load(project);
      el.value = "";
      return;
    }
    if (el.id === "sample" && el.files[0]) {
      await audio(el.files[0], el.files[0].name);
      el.value = "";
      return;
    }
    if (el.id === "span") {
      ui.span = parseInt(v);
      return draw();
    }
    if (el.id === "shape") {
      ui.shape = v;
      return;
    }
    if (el.id === "grid") {
      ui.grid = v;
      return roll();
    }
    if (el.id === "section") {
      const b = song.scenes[el.selectedIndex].start;
      await action("seek:" + b, e);
      const sc = $("#arrange .scroll");
      sc.scrollLeft =
        (b * (sc.scrollWidth - $(".label").offsetWidth)) / tr().clips.length;
      return;
    }
    if (el.id === "pattern") {
      const id = letters.indexOf(v);
      if (!player.live) {
        mark();
        assign(song, tr(), ui.b, id);
      }
      ui.pat = Math.max(0, id);
      return draw();
    }
    if (el.id === "kit") {
      mark();
      tr().kit = kits.indexOf(v);
      tr().name = v;
      preview();
    } else if (el.id === "title") {
      mark();
      song.name = v || "Untitled";
    } else if (el.id === "tempo") {
      mark();
      song.bpm = Math.max(45, Math.min(220, +v));
    } else if (el.dataset.effect) {
      mark();
      patch()[el.dataset.effect] = v.replace(/^Sync /, "");
      draw();
      if (!player.running) preview();
      return;
    } else if (el.dataset.wave) {
      mark();
      patch()[el.dataset.wave] = v;
      preview();
    } else return;
    draw();
  } catch (err) {
    report(err);
  }
};
let lastPreview = 0;
function adjust(el) {
  const { param, vol, pan } = el.dataset;
  if (param) {
    patch()[param] = +el.value;
    all('[data-param="' + param + '"]').forEach((input) => {
      input.value = el.value;
      input.previousElementSibling.previousElementSibling.style.setProperty(
        "--angle",
        angle(+el.value, +input.min, +input.max),
      );
      input.title = param + " " + el.value;
    });
    all(".curve").forEach(
      (svg, i) => (svg.outerHTML = curve(i ? "Filter" : "ADSR", patch())),
    );
    if (!player.running && performance.now() - lastPreview > 220) {
      lastPreview = performance.now();
      preview();
    }
  } else if (vol != null || pan != null) {
    song.tracks[vol ?? pan][vol != null ? "volume" : "pan"] = +el.value;
    if (vol != null)
      all('[data-vol="' + vol + '"]').forEach(
        (other) => (other.value = el.value),
      );
  } else return;
  player.bus?.update(song.tracks, song.bpm);
}
document.oninput = (e) => {
  const el = e.target;
  if (el.id === "search") return library();
  if (el.id === "velocity") ui.v = +el.value;
  else if (el.type === "range") adjust(el);
};
function cell(e) {
  const r = $("#notes").getBoundingClientRect(),
    kit = tr().kit != null;
  const count = kit ? 8 : 24;
  const row = Math.min(
    count - 1,
    Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * count)),
  );
  const length = span(tr(), ui) * bar;
  return {
    p: kit ? row : ui.oct + 23 - row,
    t: Math.max(
      0,
      Math.min(length - 1, ((e.clientX - r.left) / r.width) * length),
    ),
  };
}
document.onpointerdown = (e) => {
  if (e.button !== 0) return;
  const el = e.target;
  if (el.type === "range" && el.id !== "velocity") mark();
  if (el.dataset.param) {
    e.preventDefault();
    el.focus();
    el.setPointerCapture(e.pointerId);
    drag = { el, y: e.clientY, v: +el.value };
    return;
  }
  if (!el.closest("#notes")) return;
  e.preventDefault();
  mark();
  const { p, t } = cell(e),
    step = grids[ui.grid];
  const b =
    el.dataset.column == null ? ui.b + Math.floor(t / bar) : +el.dataset.column;
  const ns = target(b),
    existing = ns[el.dataset.note];
  if (existing && e.shiftKey) {
    existing.v = ui.v;
    roll();
    lanes();
    return;
  }
  const start = Math.floor(t / step) * step;
  const group = existing
    ? [existing]
    : (tr().kit != null ? [0] : shapes[ui.shape]).map((k) => ({
        t: start % bar,
        p: p + k,
        d: step,
        v: ui.v,
      }));
  if (!existing) {
    ns.push(...group);
    group.forEach((n) => preview(n.p));
  }
  const r = el.getBoundingClientRect();
  edit = {
    group,
    ns,
    b,
    existing,
    start: e.clientX,
    top: e.clientY,
    changed: false,
    move: existing && r.right - e.clientX > Math.min(10, r.width * 0.31),
    p: group[0].p,
    origin: (b - ui.b) * bar + group[0].t,
    anchor: t,
  };
  roll();
  lanes();
};
document.onpointermove = (e) => {
  if (drag) {
    const { el, y, v } = drag;
    el.value =
      v + ((y - e.clientY) * (el.max - el.min)) / (e.shiftKey ? 1200 : 145);
    adjust(el);
    el.parentElement.querySelector("span").textContent = [
      "space",
      "echo",
    ].includes(el.dataset.param)
      ? Math.round(el.value * 100) + "%"
      : el.value;
  }
  if (
    edit &&
    (Math.abs(e.clientX - edit.start) > 4 || Math.abs(e.clientY - edit.top) > 4)
  ) {
    const step = grids[ui.grid],
      point = cell(e),
      end = bar * span(tr(), ui);
    if (edit.move) {
      const n = edit.existing;
      const tick = Math.max(
        0,
        Math.min(
          end - step,
          edit.origin + Math.round((point.t - edit.anchor) / step) * step,
        ),
      );
      const b = ui.b + Math.floor(tick / bar);
      if (b !== edit.b) {
        edit.ns.splice(edit.ns.indexOf(n), 1);
        edit.ns = target(b);
        edit.ns.push(n);
        edit.b = b;
      }
      n.t = tick % bar;
      n.p = point.p;
    } else {
      const duration = Math.min(
        end - edit.origin,
        bar * 16,
        Math.max(step, Math.ceil((point.t - edit.origin) / step) * step),
      );
      edit.group.forEach((n) => (n.d = duration));
    }
    edit.changed = true;
    roll();
  }
};
document.onpointerup = document.onpointercancel = () => {
  if (drag) {
    drag = null;
    $("#rack").innerHTML = rack(tr(), song.bpm);
    if (!player.running) preview();
  }
  if (edit) {
    if (edit.existing && !edit.changed)
      edit.ns.splice(edit.ns.indexOf(edit.existing), 1);
    edit = null;
    roll();
    lanes();
  }
};
document.onkeydown = (e) => {
  if (barMenu.matches(":popover-open")) return;
  if (modal.open || ["INPUT", "SELECT"].includes(e.target.tagName) || e.repeat)
    return;
  if (e.metaKey || e.ctrlKey) {
    if (e.key === "s" || e.key === "z") {
      e.preventDefault();
      action(e.key === "s" ? "save" : e.shiftKey ? "redo" : "undo", e);
    }
    return;
  }
  if (e.code === "Space") {
    e.preventDefault();
    play();
    return;
  }
  const key = "awsedftgyhujk".indexOf(e.key.toLowerCase());
  if (key >= 0) preview(tr().kit != null ? key % 8 : 60 + key);
};
let last = 0,
  lastCanvas,
  paintedMod;
function frame(ms) {
  requestAnimationFrame(frame);
  if (ms - last < 42) return;
  last = ms;
  const dots = $("#liveBeat");
  if (dots) dots.dataset.beat = player.beat;
  const section = $("#section");
  const column = Math.floor(player.pos / bar);
  if (section && lastVisibleBar !== column) {
    lastVisibleBar = column;
    const sc = $("#arrange .scroll"),
      side = $(".label").offsetWidth;
    const step = (sc.scrollWidth - side) / tr().clips.length;
    const x = step * column;
    if (x < sc.scrollLeft || x + step > sc.scrollLeft + sc.clientWidth - side)
      sc.scrollLeft = Math.max(0, x - step * 2);
  }
  if (section && document.activeElement !== section)
    section.selectedIndex = sectionAt(song, Math.floor(player.pos / bar));
  const t = (player.pos * 60) / song.bpm / 48;
  $("#clock").textContent =
    String(Math.floor(t / 60)).padStart(2, "0") +
    ":" +
    (t % 60).toFixed(3).padStart(6, "0");
  all(".cursor").forEach(
    (el) =>
      (el.style.left =
        100 *
          (el.parentNode.id === "notes"
            ? ui.live
              ? (player.pos % bar) / bar
              : (player.pos - ui.b * bar) / (span(tr(), ui) * bar)
            : player.pos / bar / tr().clips.length) +
        "%"),
  );
  const canvas = $("#sun");
  if (
    player.running ||
    lastCanvas !== canvas ||
    patch().mod !== paintedMod ||
    ms - lastPreview < 2400
  ) {
    eclipse(canvas, patch(), player.analyser, player.running ? ms / 1000 : 0);
    lastCanvas = canvas;
    paintedMod = patch().mod;
  }
}
draw();
requestAnimationFrame(frame);

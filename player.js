import { windowNotes } from "./roll.js";
import { mixer } from "./engine.js";
import { advanceLive, livePattern } from "./scenes.js";
import { bar } from "./song.js";
export class Player {
  pos = 0;
  running = false;
  loop = false;
  live = null;
  steps = [];
  follow = false;
  queued = new Map();
  async init() {
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext());
      this.analyser = c.createAnalyser();
      this.analyser.fftSize = 1024;
      this.bus = mixer(c, this.analyser);
    }
    await this.ctx.resume();
  }
  reset() {
    if (this.ctx) {
      this.bus.dispose();
      this.bus = mixer(this.ctx, this.analyser);
    }
  }
  async preview(track, p, bpm) {
    await this.init();
    if (!this.running) this.bus.update([track], bpm);
    this.bus.note(track, { p, v: 0.76 }, this.ctx.currentTime, 0.45);
  }
  async play(song) {
    await this.init();
    this.running = true;
    this.next = this.ctx.currentTime + 0.04;
    this.bus.update(song.tracks, song.bpm);
    clearInterval(this.timer);
    let chase = true;
    const pump = () => {
      const tick = 60 / song.bpm / 48;
      if (this.next < this.ctx.currentTime - 0.1)
        this.next = this.ctx.currentTime;
      while (this.next < this.ctx.currentTime + 0.085) {
        if (
          this.loop &&
          !this.live &&
          (this.pos < this.loopStart || this.pos >= this.loopEnd)
        ) {
          this.pos = this.loopStart;
          chase = true;
        }
        const from = this.pos % bar,
          b = Math.floor(this.pos / bar);
        if (!from && this.live) {
          advanceLive(song, this, b);
          this.onBar?.(b);
        }
        song.tracks.forEach((tr, i) => {
          const sequence = this.live ? tr.loops?.[this.live[i]] : tr.clips;
          const column = this.live
            ? sequence
              ? this.steps[i] % sequence.length
              : null
            : b;
          const limit = this.live
            ? sequence
              ? sequence.length - column
              : 1
            : (this.loop ? this.loopEnd / bar : tr.clips.length) - b;
          if (
            chase &&
            sequence &&
            tr.kit == null &&
            !tr.audio &&
            tr.patch.arp === "Off"
          ) {
            for (const n of windowNotes(
              { ...tr, clips: sequence },
              column,
              1,
            )) {
              if (n.t < from && n.t + n.d > from)
                this.bus.note(
                  tr,
                  n,
                  this.next,
                  (Math.min(n.t + n.d, limit * bar) - from) * tick,
                );
            }
          }
          this.bus.schedule(
            tr,
            this.live
              ? livePattern(tr, this.live[i], this.steps[i])
              : tr.clips[b],
            from,
            from + 4,
            this.next,
            tick,
            tr.audio && this.live ? null : column,
            sequence,
            limit * bar,
          );
        });
        chase = false;
        this.next += tick * 4;
        this.pos += 4;
        if (this.loop && !this.live && this.pos >= this.loopEnd) {
          this.pos = this.loopStart;
          chase = true;
        }
        if (this.loop && this.live && this.pos % bar === 0) this.pos -= bar;
        this.pos %= bar * song.tracks[0].clips.length;
      }
    };
    pump();
    this.timer = setInterval(pump, 20);
  }
  stop(pos = 0) {
    this.running = false;
    clearInterval(this.timer);
    this.pos = pos;
    this.reset();
  }
}

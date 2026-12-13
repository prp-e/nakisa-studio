# Nakisa Studio

A browser-based digital audio workstation for psybient, psychill and trance. The Eclipse workspace is a playable early build. It opens with **Silk Road**, a six-track demo at 110 BPM.

## Run locally

Use Node.js 24 and npm. From the project folder run `npm ci`, then `npm run dev`. Open the local URL printed by Vite. Run `npm test` for the unit tests and `npm run build` for a production build in `dist/`.

## Make a loop

1. Press **Space** to play. Select a track by name. Press **Hear** to audition it or play the A–K row on your keyboard, with W, E, T, Y and U for sharps.
2. Pick a sound in Library. Drag a synth dial vertically and hold Shift for fine adjustment. **Save** on the instrument stores a preset in this browser. Saving under an existing custom name replaces that preset.
3. Choose pattern A, B, C or D. Each pattern is one bar. Click the grid to add or remove a note, drag to set its length, or Shift-click to apply the selected velocity. Grids marked T use triplets. **Arp / FX** sets the arpeggiator for held chords.
4. Click empty bars to place linked copies. Right-click a filled bar to edit its pattern. Click the currently selected clip to erase it. **+ Track** adds synths, drums or audio. The drum grid uses the same timing as the piano roll.
5. In **Live Loops**, launch a cell or a scene. Changes during playback are queued for the next bar. **Capture** overwrites arrangement bars with the playing cells, including on wraparound. Switch back to **Arrange** to end capture.
6. Use **File → Save project** to download a portable `.nakisa` file with the tracks, patches and imported audio. Reopen it with **File → Open project**. Save before closing or refreshing. **Export** downloads the arrangement in 44.1 kHz stereo WAV (16-bit PCM), MP3 or Ogg Vorbis with a six-second effects tail.

## Current limits

- The 128 synth patches are parameter variations across eight families. The oscillators use standard waves and custom harmonic spectra. The eight percussion kits are synthesized. Recorded acoustic sample banks, continuous wavetable scanning and freely patchable modulation are still planned.
- The red record button starts and stops microphone capture into a new track at the selected bar. It needs permission and localhost or HTTPS. Imported recordings play at their original speed across contiguous bars. Live cells currently retrigger the first bar of a recording.
- The timeline is fixed to 4/4 with four patterns per track and a 512-bar limit. Live capture records cell launches. Automation lanes, MIDI hardware support, overdubs, stems and mastering tools remain future work.
- Rendering runs locally in memory. Long projects and large embedded recordings can exceed browser memory. Desktop Chromium is the initial test target.

## License

[MIT](LICENSE). Dependencies retain their respective licenses. MP3 and Ogg Vorbis encoding uses [wasm-media-encoders](https://github.com/arseneyr/wasm-media-encoders).

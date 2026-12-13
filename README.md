# Nakisa Studio

A browser and desktop digital audio workstation for psybient, psychill and trance. The Eclipse workspace is a playable early build. It opens with **Silk Road**, a three-track arrangement at 84 BPM. The 128 bars run for 6:06 before the export tail.

## Desktop

[Download Nakisa Studio](https://github.com/prp-e/nakisa-studio/releases/latest) for Windows x64 (EXE installer) or Apple Silicon Macs (open the DMG and drag the app to Applications). Windows builds are unsigned. Mac builds use an ad-hoc signature without notarization. Your system may warn or block installation.

The Electron app runs offline. Use **File → Save project** and **File → Open project** to move songs between the browser and the desktop app. Local preset libraries are separate. Save before closing.

To run from source, use Node.js 24 and run `npm ci` followed by `npm run desktop`. Use `npm run package:mac` on Apple Silicon or `npm run package:win` on Windows x64 to build in `release/`. Version tags trigger native installation checks and publish both installers with SHA-256 checksums after both pass.

## Silk Road

Warm keys play **Am – Em – C – Fmaj7**, one chord per bar. A kick on every beat, a soft backbeat and quiet offbeat hats support a single swung melody. The eight 16-bar scenes vary the lead through short calls, rests, a higher solo and a quiet return.

## Live Loops

Open **Live Loops** to stop the arrangement and start with every track silent. Click ▶ beside a track to launch its first populated cell, or click a specific cell. The first launch starts immediately. While the clock runs, each track starts, switches cells or stops on beat one of the next bar. Other tracks keep their place. Click a playing cell to queue a stop, or click a pending cell again to cancel the change.

The four dots show the beat. Enable **Click** for an audible metronome. Pause keeps your selection. Stop clears all pads. To launch a whole column, enable **Scenes**. **Follow** rejoins the song at the current position. Live cells and arrangement clips share editable note patterns.

## Run locally

Use Node.js 24 and npm. From the project folder run `npm ci`, then `npm run dev`. Open the local URL printed by Vite. Run `npm test` for the unit tests and `npm run build` for a production build in `dist/`.

## Make a loop

1. Press **Space** to play. Select a track by name. Press **Hear** to audition it or play the A–K row on your keyboard, with W, E, T, Y and U for sharps.
2. Pick a sound in Library. Drag a synth dial vertically and hold Shift for fine adjustment. **Save** on the instrument stores a preset in this browser. Saving under an existing custom name replaces that preset.
3. Click the timeline bar where you want to start. Choose 1, 2, 4, 8 or 16 bars in **Piano Roll**. For the Silk Road opening, set Grid to **1/1**, choose **Minor** and click A3 in bar 1 and E3 in bar 2. Choose **Major** for C4 in bar 3 and **Maj7** for F3 in bar 4. Switch back to **Note** for melodies.
4. Drag notes to move them, drag the right edge to resize, click to delete, or Shift-click to set velocity. The loop button repeats the visible span. Right-click a timeline bar and choose **Copy bar**, then right-click a compatible destination and choose **Paste bar**. This replaces one bar and supports Undo. The editor’s Copy and Paste buttons use the same clipboard in Arrange. Synth bars can move between synth tracks and drum bars between drum tracks. Recorded audio stays on its original track. Clear removes notes starting in the selected bar. Shift-click another bar on that track to reuse the starting pattern. Editing an arrangement bar automatically separates it from other repeats. Use **Empty** in the pattern menu to remove a clip. Click **×** beside a track name in Arrange to remove the entire track and its live cells. Undo restores them. Keep at least one track in the project.
5. In **Live Loops**, launch individual cells. Enable **Scenes** to launch a whole column. **Capture** overwrites arrangement bars with the playing cells, including on wraparound. Switch back to **Arrange** to end capture.
6. Use **File → Save project** to download a portable `.nakisa` file with the tracks, patches and imported audio. Reopen it with **File → Open project**. Save before closing or refreshing. **Export** downloads the arrangement in 44.1 kHz stereo WAV (16-bit PCM), MP3 or Ogg Vorbis with a six-second effects tail.

## Delay and reverb

Each track runs through delay, then reverb. Choose Digital for clear echoes, Tape for repeats that darken, Ping Pong for alternating stereo echoes, or Reverse Delay for overlapping echoes played backwards. In Free mode Time is in seconds. Sync derives time from BPM, including dotted (D) and triplet (T) values. Mix blends the direct and delayed signals. Room, Hall, Plate and Cathedral use different stereo impulse responses. Wet/Dry controls the reverb blend. Both controls run from fully dry at 0% to fully wet at 100%.

## Current limits

- The 128 synth patches are parameter variations across eight families. The oscillators use standard waves and custom harmonic spectra. The eight percussion kits are synthesized. Recorded acoustic sample banks, continuous wavetable scanning and freely patchable modulation are still planned.
- The red record button starts and stops microphone capture into a new track at the selected bar. It needs permission and localhost or HTTPS. Imported recordings play at their original speed across contiguous bars. Live cells currently retrigger the first bar of a recording.
- The timeline is fixed to 4/4 with a 512-bar limit. Blank projects start with four patterns per track. Live capture records cell launches. Automation lanes, MIDI hardware support, overdubs, stems and mastering tools remain future work.
- Rendering runs locally in memory. Long projects and large embedded recordings can exceed browser memory. Desktop Chromium is the initial test target.

## License

[MIT](LICENSE). Dependencies retain their respective licenses. MP3 and Ogg Vorbis encoding uses [wasm-media-encoders](https://github.com/arseneyr/wasm-media-encoders).

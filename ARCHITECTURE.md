# StageLock — architecture

Living map. Update this file at the end of every phase. Phase 1 is what is actually in the tree.

## Folder map

```text
src/routes/__root.tsx          Document shell (scaffold). Title, fonts, tokens via styles.css
src/routes/index.tsx           Route "/". Renders the tuner screen only
src/styles.css                 Design tokens, base cursor, dark color-scheme
src/components/tuner/tuner-screen.tsx   Stage UI
src/components/tuner/tuning-dial.tsx    Arc, ticks, needle
src/components/tuner/use-tuner.ts       Mic session, rAF loop, React state
src/lib/tuner/pitch-math.ts    Equal temperament, standard strings, cents
src/lib/tuner/yin.ts           YIN pitch detector (no React, no DOM)
src/lib/tuner/reading.ts       Silence hold, EMA, lock, string/note choice
src/lib/tuner/yin.test.ts      Synthetic-signal checks (not wired into npm test)
```

No server routes, no database, no auth UI. `AuthProvider` stays mounted because the scaffold requires it; it renders children unchanged while auth is off.

## Audio pipeline

```text
user gesture
  → AudioContext({ latencyHint: "interactive" })
  → getUserMedia({ echoCancellation, noiseSuppression, autoGainControl: false })
  → MediaStreamSource
  → AnalyserNode fftSize 4096, smoothingTimeConstant 0
  → GainNode gain 0 → destination     (keeps the graph pulling; mic is not monitored)
  → requestAnimationFrame, work every ~48 ms
  → getFloatTimeDomainData
  → analyzeFrame()  YIN
  → stepReading()   EMA + mode interpretation
  → React state, only when the visible reading changed
```

Why not an `AudioWorklet` yet: the detector is a pure function and stays off the React render path. A 4096-sample YIN over the guitar tau range is a few milliseconds, slower than a buffer callback but fast enough for a tuner, and it avoids blob/worklet URL issues under the preview path prefix. Move it to a worklet only if a real guitar shows main-thread jank.

The page does not run YIN while `document.hidden` is true. Stop and unmount always `track.stop()` and `ctx.close()`.

### Constraints fallback

Preferred constraints disable the browser’s speech processing, which shifts pitch. If the browser throws `OverconstrainedError`, retry once with `{ audio: true }`.

### Permission states

| status | meaning |
| --- | --- |
| idle | Mic closed. Dial parked. |
| requesting | Prompt in flight. Button disabled. |
| listening | Graph running. |
| denied | User or policy blocked the mic. Retry offered. |
| error | No API, insecure context, no device, device busy, or anything else. Retry offered. |

## Pitch math

Concert pitch is fixed at **A4 = 440 Hz** until Phase 3.

```text
midi  = 69 + 12 * log2(freq / 440)
freq  = 440 * 2^((midi - 69) / 12)
cents = 1200 * log2(freq / targetFreq)
```

Note name is `NOTE_NAMES[midi % 12]` with sharps. Octave is `floor(midi / 12) - 1`.

Standard strings (MIDI):

| String | Note | MIDI | Hz at A4=440 |
| --- | --- | --- | --- |
| 6 | E2 | 40 | 82.41 |
| 5 | A2 | 45 | 110.00 |
| 4 | D3 | 50 | 146.83 |
| 3 | G3 | 55 | 196.00 |
| 2 | B3 | 59 | 246.94 |
| 1 | E4 | 64 | 329.63 |

- **Standard mode:** choose the open string with the smallest absolute cents. Stick with the previous string unless another is closer by more than 8 cents (stops flicker at midpoints).
- **Chromatic mode:** nearest MIDI note, same 8-cent stickiness past the ±50 boundary. String rail hidden. No string highlight.

The needle angle is linear: `(clamp(cents, -50, 50) / 50) * 78°`. The numeric cents value is **not** clamped, so a badly flat string still reads past ±50.

Green lock: `|cents| ≤ 3` for two analysis frames (~100 ms). It stays locked through the 3–5 cent band and drops when `|cents| > 5` or the signal goes idle. That is hysteresis, not a display dead zone — 2.4 cents still draws at 2.4.

## YIN

`analyzeFrame(samples, sampleRate)` in `src/lib/tuner/yin.ts`:

1. Remove DC. Compute RMS. Below `RMS_FLOOR` (0.012) return no pitch. This is the silence detector, not the Phase 2 noise-gate control.
2. Difference function `d(τ)` over τ from 1 to `sampleRate / 55`, using the squared-difference identity `e1 + e2 - 2·autocorrelation` and a prefix sum of squares. Window length is `N - τMax`.
3. Cumulative mean normalized difference (CMNDF).
4. Absolute threshold 0.15: first τ at or above the minimum period (`sampleRate / 1400`) whose CMNDF is under the threshold, then walk to the local minimum. If nothing crosses, take the global minimum only when its CMNDF is ≤ 0.30.
5. Parabolic interpolation around that τ.
6. Frequency is `sampleRate / τ`. Reject results outside 55–1400 Hz.

Guitar range is intentional. Bass low B and extended-range work can widen `MIN_FREQ` later; do not do it silently in a UI pass.

## Smoothing

`stepReading` keeps a small memory object (not React state):

- Median of the last 3 accepted frequencies, then a two-speed EMA **in log-frequency**:
  - `α = 0.22` when the new median is within 15 cents of the EMA (holds the needle still)
  - `α = 0.45` between 15 and 40 cents
  - `α = 0.80` beyond 40 cents (a real peg turn or a new note catches up immediately)
- Five quiet frames (~250 ms) clear the note and park the needle. One or two quiet frames hold the last reading so a decaying pluck does not flicker.

## UI state

`useTuner` owns:

- `status`, `error` message, `mode` (`standard` | `chromatic`)
- `reading`: `active`, `note`, `octave`, `frequency`, `cents`, `targetHz`, `stringIndex`, `locked`, `rms`

Mode persists under `localStorage` key `stagelock-mode`. It is read after mount so the server render and the first client render both start on Standard.

The dial is an SVG. Needle rotation uses an SVG `transform`, not CSS `transform` (CSS would pivot around the line’s bounding box). Colors are `currentColor` from `text-amber` / `text-lock` / `text-muted`.

Tokens (5 hues): `--color-bg`, `--color-fg`, `--color-muted`, `--color-amber`, `--color-lock`. Surface and hairline are mixes of bg and fg. Type: Barlow Condensed for the note, IBM Plex Sans for UI.

## What is deliberately absent

Alternate tunings, reference-tone oscillator, adjustable noise gate, strobe, A4 control, service worker / offline pack. See PLAN.md.

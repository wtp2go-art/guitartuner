# Changelog

## Phase 1 — ready to test

Core chromatic and standard-E tuner with a high-contrast stage UI. Alternate tunings, reference tones, the noise-gate control, strobe, A4 calibration, and offline PWA are not in this build.

- Recorded review research and the no-ads / no-account / no-paywall rules in `PLAN.md`, `GROK.md`, and `.cursorrules`.
- YIN pitch detector for the guitar range (about 55–1400 Hz), checked against synthetic sines and a harmonic low E.
- Two-speed log-frequency EMA plus a 3-frame median so the needle damps jitter but still tracks a real peg turn. Cents stay honest to 0.1; ±3 is a green lock, not a fake zero.
- Standard auto-detect for E2 A2 D3 G3 B3 E4, with 8-cent stickiness so the string highlight does not flicker. Chromatic mode names the nearest note.
- Dark stage screen: note, octave, detected Hz, target Hz, signed cents, arc needle from −50 to +50, string rail, input level while listening.
- Microphone flow: explain-then-request, Stop releases the tracks and the audio context, plain-language errors for denied / missing / busy / insecure, idle state when the signal is silence or unpitched.

## Not started

- Phase 2: Drop D, half-step down, Open G, Open C, Drop C, reference tones, noise gate.
- Phase 3: strobe, A4 calibration, offline PWA.

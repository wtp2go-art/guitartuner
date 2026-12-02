# StageLock — Product Requirements

StageLock is a stage-dark guitar tuner. Open it, allow the mic, pluck, tune. Nothing else is on the way.

The product is named for the thing players actually watch: a high-contrast needle that goes green and stays honest inside ±3 cents.

## Research (App Store, Google Play, Reddit)

Sources sampled: GuitarTuna and Fender Tune written reviews (2024–2026 App Store / Play summaries), Boss Tuner mentions on r/Guitar and r/Bass, plus threads on r/Guitar about GuitarTuna’s subscription turn, Pano Tuner, gStrings, LikeTones, Peterson strobe, and Tuner by Clearbeat. r/AcousticGuitar did not surface a distinct complaint set beyond the same tuner-app threads.

### Must-have (what 5-star reviews actually praise)

- Ultra-fast pitch that settles instead of jittering. Boss is praised specifically for tracking a low B immediately; GuitarTuna and Fender for “accurate” and “quick.”
- Honest cents. Clearbeat’s author called out apps that squash the needle so −4 to +4 all look like zero, which leaves a guitar “in tune-ish” and jangly. Show the real offset.
- A needle you can read in a dim room, plus a chromatic mode that names any note (Pano, gStrings, Fender chromatic, Boss).
- Standard E (E2 A2 D3 G3 B3 E4) with auto string detection.
- Alternate tunings players use every week, **not locked**: Drop D, half-step down, Open G, Open C. Reviews also name Drop C. LikeTones and Fender’s free preset list are the models; GuitarTuna paywalling Drop D is the anti-model.
- Audible reference tones (tap a string, hear the pitch) so you can tune by ear or check a dead string.
- A real noise gate / room rejection. Phone mics false-trigger on fans, amps, and talk.
- Dark, high-contrast UI. Boss’s black Waza skin and LikeTones’ dark mode are called out; stage lighting is dim and glare is the enemy.
- Strobe mode for players who want better-than-needle precision (Peterson, Tuner-G, pitch apps).
- A4 calibration (typically 415–450 Hz, concert 440). Boss and Pitched put this in settings; Fender locks a wide range behind Pro — we will not.
- Works offline, opens straight onto the tuner, no account, no internet.

### Strict exclusions (1-star triggers — forbidden in every phase)

- Paywalling or trialing basic tunings, especially Drop D / half-step down / open tunings.
- Ads of any kind, including “one banner,” interstitials, or unskippable subscribe screens.
- Accounts, sign-in, email gates, or “free Fender account” walls. Auth stays off.
- Social feeds, song libraries, lessons, chords-as-the-home-screen, streaks, or any upsell that sits in front of the needle.
- Mandatory network. The tuner must run with no connection once shipped (Phase 3 makes that installable).
- Mic held forever with no Stop, and no explanation when permission is denied.
- Needle compression, octave jumps, or a dead zone that lies about being in tune.
- Analytics, third-party ad SDKs, or audio leaving the device.

## Tech stack

Mobile-first web app, TypeScript, Tailwind CSS, Web Audio API, YIN pitch detection. No backend. No database. State is in-memory plus one `localStorage` key for the last mode.

**Runtime:** TanStack Start (React 19, file routes, Vite) on this workspace, not Next.js. The audio engine, smoothing, and note math live in framework-agnostic modules under `src/lib/tuner/` so a later native wrap (Capacitor or a thin WebView) or a Next shell can reuse them without rewriting the tuner. Do not replace the workspace scaffold, Vite config, or preview entry.

Pitch path: `AnalyserNode` (fftSize 4096, smoothing 0) → YIN → two-speed exponential moving average → UI at ~20 Hz. Processing is client-only. Microphone audio is never uploaded.

## MVP checklist

Phase 1 (this build)

- [x] Standard tuning auto-detect: E2, A2, D3, G3, B3, E4
- [x] Chromatic mode, 12-tone equal temperament, A4 = 440 Hz fixed
- [x] YIN pitch detection aimed at guitar range (~55–1400 Hz)
- [x] EMA damping so the needle does not jitter, without a fake zero zone
- [x] Note, octave, detected Hz, signed cents
- [x] Arc needle, linear from −50 to +50 cents, pegged at the ends beyond that, numeric cents still honest
- [x] Green lock-in within ±3 cents (short confirm so one noisy frame cannot flash)
- [x] High-contrast dark stage UI, readable at arm’s length
- [x] Mic permission: explain, request on a tap, denied / missing-device / insecure-context copy, retry
- [x] Silence and no-pitch idle (“Play a string”), Stop control that releases the mic
- [x] No accounts, ads, paywalls, or network calls for tuning

Phase 2 — do not start until the user has tested Phase 1

- [ ] Free presets: Drop D, half-step down, Open G, Open C, plus Drop C (review-requested). No paywall, ever.
- [ ] Reference tones: tap a string to play a sine at its target. Stop the tone when listening so the mic does not chase the speaker.
- [ ] User-facing noise gate (threshold), separate from the internal silence floor.

Phase 3 — after Phase 2 is tested

- [ ] Strobe view
- [ ] A4 calibration, remembered on device (about 415–450 Hz)
- [ ] Offline PWA (installable, tuner works in airplane mode)
- [ ] Left-handed string order as a display flip only

## Out of scope (unless a later phase is explicitly opened)

Metronome, chords, lessons, recorder, multi-instrument presets beyond guitar, polyphony / all-strings-at-once, user accounts, cloud presets.

## Success bar for Phase 1

A player can tune a guitar in standard or name any fretted note in chromatic, on a phone-sized screen, in a dark theme, without creating an account or hitting a paywall. The needle is calm on a sustained note and still tracks a real peg turn. Denied mic access tells them what to do.

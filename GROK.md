# StageLock — rules for future sessions

Read PLAN.md, ARCHITECTURE.md, and CHANGELOG.md before changing the tuner. `.cursorrules` mirrors this file.

## Never

- User accounts, sign-in screens, auth routes, or database use. Auth stays OFF. No `@/lib/db` imports, no new migrations.
- Ads, paywalls, free trials, locked alternate tunings, social feeds, song libraries, lessons, analytics.
- Sending microphone audio anywhere. Detection is local Web Audio only.
- A fake “in tune” dead zone. Green means within ±3 cents. The number stays honest to 0.1 cent.
- Splash screens, upsells, or network requirement before the needle is usable.
- Uncaught failures when the mic is denied. Explain it and offer retry.
- Jittery raw pitch on the needle. Always pass frames through the EMA in `src/lib/tuner/reading.ts`.

## Always

- Keep echo cancellation, noise suppression, and auto gain off when constraints allow.
- Release the microphone on Stop and on unmount (`track.stop()`, `AudioContext.close()`).
- Idle the UI on silence. Do not display a note from the noise floor.
- Tokens only for color and type (`src/styles.css`). Dark stage contrast. Amber = off, green = locked.
- One phase at a time (see PLAN.md). When the phase works, update ARCHITECTURE.md and CHANGELOG.md, then pause for the user to test with a guitar.
- Leave the TanStack Start scaffold, preview bridge, branding injector, and `startup.sh` intact. Put tuner logic in `src/lib/tuner/` so it is not tied to the router.

## Current phase

Phase 1 only, until the user says to continue: chromatic + standard E, damped needle, cents, Hz, dark UI, mic errors and silence handling.

Do not implement Drop D, reference tones, the noise-gate control, strobe, A4 edit, or the offline PWA until their phase is opened.

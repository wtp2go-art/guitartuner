import { Mic, MicOff } from "lucide-react";
import { STANDARD_STRINGS } from "@/lib/tuner/pitch-math";
import { TuningDial } from "./tuning-dial";
import { useTuner } from "./use-tuner";

function formatCents(cents: number): string {
  const rounded = Math.round(cents * 10) / 10;
  const abs = Math.abs(rounded).toFixed(1);
  if (rounded > 0) return `+${abs}`;
  if (rounded < 0) return `−${abs}`;
  return "0.0";
}

function formatHz(hz: number): string {
  return hz.toFixed(1);
}

export function TunerScreen() {
  const { status, error, mode, setMode, reading, start, stop } = useTuner();
  const listening = status === "listening";
  const busy = status === "requesting";
  const showPitch = listening && reading.active;
  const tone = showPitch && reading.locked ? "text-lock" : showPitch ? "text-amber" : "text-fg";

  let posture = "Ready";
  if (status === "requesting") posture = "Waiting for the microphone";
  else if (!listening) posture = "Microphone off";
  else if (!reading.active) posture = reading.rms > 0.02 ? "No clear pitch" : "Play a string";
  else if (reading.locked) posture = "In tune";
  else if (reading.cents < 0) posture = "Flat";
  else posture = "Sharp";

  const level = Math.max(0, Math.min(100, (reading.rms / 0.18) * 100));

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 py-4 stage-safe">
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-widest text-muted">TUNER</p>
          <h1 className="font-display text-3xl leading-none tracking-wide text-fg">STAGELOCK</h1>
        </div>
        <span className="mb-1 flex items-center gap-2 text-xs text-muted">
          <span
            className={
              listening && reading.active
                ? "size-2 rounded-full bg-lock"
                : listening
                  ? "size-2 rounded-full bg-amber"
                  : "size-2 rounded-full bg-line"
            }
            aria-hidden="true"
          />
          {listening ? "Live" : "Idle"}
        </span>
      </header>

      <div className="mt-4 grid grid-cols-2 gap-1 rounded-full border border-line p-1" role="group" aria-label="Tuning mode">
        <button
          type="button"
          aria-pressed={mode === "standard"}
          className={
            mode === "standard"
              ? "min-h-11 rounded-full bg-fg px-3 text-sm font-semibold text-bg"
              : "min-h-11 rounded-full px-3 text-sm font-medium text-muted"
          }
          onClick={() => setMode("standard")}
        >
          Standard
        </button>
        <button
          type="button"
          aria-pressed={mode === "chromatic"}
          className={
            mode === "chromatic"
              ? "min-h-11 rounded-full bg-fg px-3 text-sm font-semibold text-bg"
              : "min-h-11 rounded-full px-3 text-sm font-medium text-muted"
          }
          onClick={() => setMode("chromatic")}
        >
          Chromatic
        </button>
      </div>

      <section className="mt-4 flex flex-1 flex-col" aria-live="polite">
        <div className="flex items-start justify-center">
          <p className={`font-display text-note leading-none ${showPitch && reading.locked ? "text-lock" : "text-fg"}`}>
            {showPitch ? reading.note : "–"}
          </p>
          <p className="mt-3 font-display text-4xl leading-none text-muted">{showPitch ? reading.octave : ""}</p>
        </div>
        <p className="mt-2 text-center text-sm tabular-nums text-muted">
          {showPitch ? `${formatHz(reading.frequency)} Hz` : listening ? "Listening" : "— Hz"}
          {showPitch ? <span className="text-muted"> · target {formatHz(reading.targetHz)}</span> : null}
        </p>

        <div className="mx-auto mt-1 w-full max-w-xs">
          <TuningDial cents={reading.cents} active={showPitch} locked={reading.locked} />
          <div className="flex justify-between px-2 text-xs font-medium tracking-widest text-muted">
            <span>FLAT</span>
            <span>SHARP</span>
          </div>
        </div>

        <p className={`text-center font-display text-4xl leading-none tabular-nums ${tone}`}>
          {showPitch ? formatCents(reading.cents) : "—"}
          <span className="ml-2 font-sans text-base font-medium tracking-normal text-muted">cents</span>
        </p>
        <p className={`mt-2 text-center text-sm font-semibold tracking-widest uppercase ${tone}`}>{posture}</p>

        {mode === "standard" ? (
          <ul className="mt-4 grid grid-cols-6 gap-2" aria-label="Standard tuning">
            {STANDARD_STRINGS.map((string, index) => {
              const on = showPitch && reading.stringIndex === index;
              const locked = on && reading.locked;
              return (
                <li
                  key={string.midi}
                  className={
                    locked
                      ? "flex min-h-14 flex-col items-center justify-center rounded-2xl border border-lock bg-surface text-lock"
                      : on
                        ? "flex min-h-14 flex-col items-center justify-center rounded-2xl border border-amber bg-surface text-amber"
                        : "flex min-h-14 flex-col items-center justify-center rounded-2xl border border-line bg-surface text-muted"
                  }
                >
                  <span className="font-display text-2xl leading-none">{string.label}</span>
                  <span className="mt-1 text-xs tabular-nums">{string.octave}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-4 text-center text-sm text-muted">Any note. Nearest pitch, not an open string.</p>
        )}
      </section>

      <footer className="mt-4 flex flex-col gap-3">
        {listening ? (
          <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div
              className={reading.locked ? "meter-fill h-full bg-lock" : "meter-fill h-full bg-amber"}
              style={{ width: `${level}%` }}
            />
          </div>
        ) : null}

        {error ? (
          <p className="rounded-2xl border border-line bg-surface px-4 py-3 text-sm leading-relaxed text-fg" role="alert">
            {error}
          </p>
        ) : null}

        {listening ? (
          <button
            type="button"
            onClick={stop}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-line px-5 text-sm font-semibold text-fg"
          >
            <MicOff className="size-4" aria-hidden="true" />
            Stop listening
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void start()}
            disabled={busy}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-fg px-5 text-sm font-semibold text-bg disabled:opacity-60"
          >
            <Mic className="size-4" aria-hidden="true" />
            {busy ? "Waiting…" : status === "denied" || status === "error" ? "Try again" : "Enable microphone"}
          </button>
        )}
        <p className="text-center text-xs leading-relaxed text-muted">
          Audio stays on this device. Nothing is recorded or uploaded.
        </p>
      </footer>
    </main>
  );
}

import {
  LOCK_ENTER_CENTS,
  LOCK_EXIT_CENTS,
  STANDARD_STRINGS,
  STICK_CENTS,
  centsBetween,
  freqToMidi,
  midiToFreq,
  noteName,
  octaveOf,
} from "./pitch-math.ts";
import type { FrameAnalysis } from "./yin.ts";

export type TunerMode = "standard" | "chromatic";

export type TunerReading = {
  active: boolean;
  note: string;
  octave: number;
  /** Smoothed detected Hz. 0 when inactive. */
  frequency: number;
  /** Signed cents vs the chosen target. Honest — not clamped. */
  cents: number;
  targetHz: number;
  /** Index into STANDARD_STRINGS, or null in chromatic / idle. */
  stringIndex: number | null;
  locked: boolean;
  rms: number;
};

export const EMPTY_READING: TunerReading = {
  active: false,
  note: "",
  octave: 0,
  frequency: 0,
  cents: 0,
  targetHz: 0,
  stringIndex: null,
  locked: false,
  rms: 0,
};

export type ReadingMemory = {
  emaLog: number | null;
  recent: number[];
  silence: number;
  midi: number | null;
  stringIndex: number | null;
  locked: boolean;
  lockStreak: number;
};

const HOLD_FRAMES = 2;
const CLEAR_FRAMES = 5;

export function createMemory(): ReadingMemory {
  return {
    emaLog: null,
    recent: [],
    silence: 0,
    midi: null,
    stringIndex: null,
    locked: false,
    lockStreak: 0,
  };
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
  return sorted[mid] ?? 0;
}

function smoothFrequency(memory: ReadingMemory, frequency: number): number {
  memory.recent.push(frequency);
  if (memory.recent.length > 3) memory.recent.shift();
  const next = median(memory.recent);
  const logF = Math.log(next);
  if (memory.emaLog == null) {
    memory.emaLog = logF;
    return next;
  }
  const delta = Math.abs(1200 * (logF - memory.emaLog) * Math.LOG2E);
  const alpha = delta > 40 ? 0.8 : delta > 15 ? 0.45 : 0.22;
  memory.emaLog = alpha * logF + (1 - alpha) * memory.emaLog;
  return Math.exp(memory.emaLog);
}

function pickString(frequency: number, previous: number | null): number {
  let best = 0;
  let bestAbs = Infinity;
  const cents = STANDARD_STRINGS.map((string) => Math.abs(centsBetween(frequency, string.frequency)));
  cents.forEach((abs, index) => {
    if (abs < bestAbs) {
      bestAbs = abs;
      best = index;
    }
  });
  if (previous != null && previous !== best && previous >= 0 && previous < cents.length) {
    const stayed = cents[previous] ?? Infinity;
    if (stayed < bestAbs + STICK_CENTS) return previous;
  }
  return best;
}

function pickMidi(frequency: number, previous: number | null): number {
  const midiFloat = freqToMidi(frequency);
  const nearest = Math.round(midiFloat);
  if (previous == null) return nearest;
  const fromPrev = (midiFloat - previous) * 100;
  if (Math.abs(fromPrev) < 50 + STICK_CENTS) return previous;
  return nearest;
}

function applyLock(memory: ReadingMemory, cents: number) {
  const abs = Math.abs(cents);
  if (abs <= LOCK_ENTER_CENTS) {
    memory.lockStreak = Math.min(memory.lockStreak + 1, 4);
    if (memory.lockStreak >= 2) memory.locked = true;
  } else if (abs > LOCK_EXIT_CENTS) {
    memory.lockStreak = 0;
    memory.locked = false;
  }
}

/**
 * Fold one analysis frame into a display reading.
 * Mutates `memory` (the hot path) and returns a new reading object.
 */
export function stepReading(
  frame: FrameAnalysis,
  mode: TunerMode,
  memory: ReadingMemory,
): TunerReading {
  if (frame.frequency == null || frame.confidence < 0.5) {
    memory.silence += 1;
    memory.recent = [];
    if (memory.silence >= CLEAR_FRAMES || memory.emaLog == null) {
      memory.emaLog = null;
      memory.midi = null;
      memory.stringIndex = null;
      memory.locked = false;
      memory.lockStreak = 0;
      return { ...EMPTY_READING, rms: frame.rms };
    }
    if (memory.silence > HOLD_FRAMES) {
      memory.locked = false;
      memory.lockStreak = 0;
    }
    const held = describe(Math.exp(memory.emaLog), mode, memory, false);
    return { ...held, rms: frame.rms, locked: memory.silence > HOLD_FRAMES ? false : held.locked };
  }

  memory.silence = 0;
  const frequency = smoothFrequency(memory, frame.frequency);
  return { ...describe(frequency, mode, memory, true), rms: frame.rms };
}

function describe(
  frequency: number,
  mode: TunerMode,
  memory: ReadingMemory,
  active: boolean,
): TunerReading {
  if (mode === "standard") {
    const stringIndex = pickString(frequency, memory.stringIndex);
    memory.stringIndex = stringIndex;
    const string = STANDARD_STRINGS[stringIndex] ?? STANDARD_STRINGS[0];
    memory.midi = string.midi;
    const cents = centsBetween(frequency, string.frequency);
    if (active) applyLock(memory, cents);
    return {
      active,
      note: string.label,
      octave: string.octave,
      frequency,
      cents,
      targetHz: string.frequency,
      stringIndex,
      locked: active && memory.locked,
      rms: 0,
    };
  }

  memory.stringIndex = null;
  const midi = pickMidi(frequency, memory.midi);
  memory.midi = midi;
  const targetHz = midiToFreq(midi);
  const cents = centsBetween(frequency, targetHz);
  if (active) applyLock(memory, cents);
  return {
    active,
    note: noteName(midi),
    octave: octaveOf(midi),
    frequency,
    cents,
    targetHz,
    stringIndex: null,
    locked: active && memory.locked,
    rms: 0,
  };
}

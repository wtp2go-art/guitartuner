/** Concert pitch until Phase 3 calibration. */
export const A4_HZ = 440;

export const NOTE_NAMES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
] as const;

export type NoteName = (typeof NOTE_NAMES)[number];

export type GuitarString = {
  label: NoteName;
  octave: number;
  midi: number;
  frequency: number;
};

/** Low E to high E. MIDI 40 is E2. */
const STANDARD_MIDIS = [40, 45, 50, 55, 59, 64] as const;

export function midiToFreq(midi: number, a4 = A4_HZ): number {
  return a4 * 2 ** ((midi - 69) / 12);
}

export function freqToMidi(frequency: number, a4 = A4_HZ): number {
  return 69 + 12 * Math.log2(frequency / a4);
}

export function centsBetween(frequency: number, targetHz: number): number {
  return 1200 * Math.log2(frequency / targetHz);
}

export function noteName(midi: number): NoteName {
  const index = ((midi % 12) + 12) % 12;
  return NOTE_NAMES[index] ?? "C";
}

export function octaveOf(midi: number): number {
  return Math.floor(midi / 12) - 1;
}

export const STANDARD_STRINGS: readonly GuitarString[] = STANDARD_MIDIS.map((midi) => ({
  label: noteName(midi),
  octave: octaveOf(midi),
  midi,
  frequency: midiToFreq(midi),
}));

/** Stay on the previous pitch class until the new one wins by this many cents. */
export const STICK_CENTS = 8;

export const LOCK_ENTER_CENTS = 3;
export const LOCK_EXIT_CENTS = 5;

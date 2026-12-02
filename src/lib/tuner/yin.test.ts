import assert from "node:assert/strict";
import test from "node:test";
import { centsBetween, midiToFreq } from "./pitch-math.ts";
import { createMemory, stepReading } from "./reading.ts";
import { analyzeFrame } from "./yin.ts";

function sine(freq: number, sampleRate: number, n: number, amplitude = 0.25): Float32Array {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = amplitude * Math.sin((2 * Math.PI * freq * i) / sampleRate);
  }
  return out;
}

/** Weak fundamental plus harmonics — closer to a plucked string than a pure sine. */
function guitarish(freq: number, sampleRate: number, n: number): Float32Array {
  const out = new Float32Array(n);
  const weights = [0.35, 0.5, 0.35, 0.22, 0.12, 0.08];
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let h = 1; h <= weights.length; h++) {
      s += (weights[h - 1] ?? 0) * Math.sin((2 * Math.PI * freq * h * i) / sampleRate);
    }
    out[i] = s * 0.2;
  }
  return out;
}

function expectNear(actual: number, expected: number, centsTol: number, label: string) {
  const cents = Math.abs(centsBetween(actual, expected));
  assert.ok(
    cents <= centsTol,
    `${label}: got ${actual.toFixed(2)} Hz, want ${expected.toFixed(2)} Hz (${cents.toFixed(2)} cents, tol ${centsTol})`,
  );
}

test("YIN locks pure sines across the open-string range", () => {
  const sampleRate = 48000;
  const n = 4096;
  const targets = [82.4069, 110, 146.832, 196, 246.942, 329.628, 440];
  for (const freq of targets) {
    const frame = analyzeFrame(sine(freq, sampleRate, n), sampleRate);
    assert.ok(frame.frequency, `no pitch for ${freq}`);
    expectNear(frame.frequency, freq, 1.5, `sine ${freq}`);
  }
});

test("YIN reads a harmonic guitar-like low E, not the octave", () => {
  const sampleRate = 44100;
  const freq = midiToFreq(40);
  const frame = analyzeFrame(guitarish(freq, sampleRate, 4096), sampleRate);
  assert.ok(frame.frequency);
  expectNear(frame.frequency, freq, 8, "guitarish E2");
});

test("silence and tiny noise produce no pitch", () => {
  const n = 4096;
  const quiet = new Float32Array(n);
  for (let i = 0; i < n; i++) quiet[i] = (i % 7) * 0.0001;
  const frame = analyzeFrame(quiet, 48000);
  assert.equal(frame.frequency, null);
});

test("standard mode settles on E2 and locks inside 3 cents", () => {
  const memory = createMemory();
  const freq = midiToFreq(40);
  let reading = stepReading({ frequency: null, confidence: 0, rms: 0 }, "standard", memory);
  assert.equal(reading.active, false);
  for (let i = 0; i < 4; i++) {
    reading = stepReading({ frequency: freq, confidence: 0.95, rms: 0.08 }, "standard", memory);
  }
  assert.equal(reading.active, true);
  assert.equal(reading.note, "E");
  assert.equal(reading.octave, 2);
  assert.equal(reading.stringIndex, 0);
  assert.ok(Math.abs(reading.cents) < 1, `cents ${reading.cents}`);
  assert.equal(reading.locked, true);
});

test("a flat A stays honest instead of snapping to zero", () => {
  const memory = createMemory();
  const target = midiToFreq(45);
  const flat = target * 2 ** (-18 / 1200);
  let reading = stepReading({ frequency: flat, confidence: 0.95, rms: 0.1 }, "standard", memory);
  for (let i = 0; i < 8; i++) {
    reading = stepReading({ frequency: flat, confidence: 0.95, rms: 0.1 }, "standard", memory);
  }
  assert.equal(reading.note, "A");
  assert.ok(reading.cents < -12 && reading.cents > -24, `cents ${reading.cents}`);
  assert.equal(reading.locked, false);
});

test("chromatic mode names F4", () => {
  const memory = createMemory();
  const freq = midiToFreq(65);
  let reading = stepReading({ frequency: freq, confidence: 0.9, rms: 0.1 }, "chromatic", memory);
  for (let i = 0; i < 3; i++) {
    reading = stepReading({ frequency: freq, confidence: 0.9, rms: 0.1 }, "chromatic", memory);
  }
  assert.equal(reading.note, "F");
  assert.equal(reading.octave, 4);
  assert.equal(reading.stringIndex, null);
  assert.ok(reading.locked);
});

test("YIN on a 4096 frame stays interactive", () => {
  const buffer = guitarish(110, 48000, 4096);
  const start = performance.now();
  for (let i = 0; i < 8; i++) analyzeFrame(buffer, 48000);
  const perFrame = (performance.now() - start) / 8;
  assert.ok(perFrame < 30, `YIN took ${perFrame.toFixed(1)} ms`);
});

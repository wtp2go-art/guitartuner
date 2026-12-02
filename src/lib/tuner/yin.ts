/**
 * YIN (de Cheveigné & Kawahara) monophonic pitch detector.
 * Guitar-oriented search range. No DOM, no React.
 */

export const RMS_FLOOR = 0.012;
export const MIN_FREQ = 55;
export const MAX_FREQ = 1400;
const YIN_THRESHOLD = 0.15;
const YIN_FAIL_CEILING = 0.3;

export type FrameAnalysis = {
  /** Null when the frame is silence or unpitched. */
  frequency: number | null;
  confidence: number;
  rms: number;
};

export function analyzeFrame(input: ArrayLike<number>, sampleRate: number): FrameAnalysis {
  const n = input.length;
  if (n < 128 || sampleRate <= 0) {
    return { frequency: null, confidence: 0, rms: 0 };
  }

  let mean = 0;
  for (let i = 0; i < n; i++) mean += input[i] ?? 0;
  mean /= n;

  const x = new Float64Array(n);
  let energy = 0;
  for (let i = 0; i < n; i++) {
    const v = (input[i] ?? 0) - mean;
    x[i] = v;
    energy += v * v;
  }
  const rms = Math.sqrt(energy / n);
  if (rms < RMS_FLOOR) {
    return { frequency: null, confidence: 0, rms };
  }

  const tauMin = Math.max(2, Math.floor(sampleRate / MAX_FREQ));
  const tauMax = Math.min(n - 2, Math.ceil(sampleRate / MIN_FREQ));
  if (tauMax <= tauMin + 1) {
    return { frequency: null, confidence: 0, rms };
  }

  const window = n - tauMax;
  const prefix = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) prefix[i + 1] = prefix[i]! + x[i]! * x[i]!;

  const diff = new Float64Array(tauMax + 1);
  for (let tau = 1; tau <= tauMax; tau++) {
    let ac = 0;
    const xTau = tau;
    for (let j = 0; j < window; j++) ac += x[j]! * x[j + xTau]!;
    const e1 = prefix[window]!;
    const e2 = prefix[window + tau]! - prefix[tau]!;
    diff[tau] = e1 + e2 - 2 * ac;
  }

  const cmndf = new Float64Array(tauMax + 1);
  cmndf[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= tauMax; tau++) {
    running += diff[tau]!;
    cmndf[tau] = running > 0 ? (diff[tau]! * tau) / running : 1;
  }

  let tau = -1;
  for (let t = tauMin; t <= tauMax; t++) {
    if (cmndf[t]! < YIN_THRESHOLD) {
      while (t + 1 <= tauMax && cmndf[t + 1]! < cmndf[t]!) t++;
      tau = t;
      break;
    }
  }

  if (tau < 0) {
    let best = tauMin;
    for (let t = tauMin + 1; t <= tauMax; t++) {
      if (cmndf[t]! < cmndf[best]!) best = t;
    }
    if (cmndf[best]! > YIN_FAIL_CEILING) {
      return { frequency: null, confidence: 1 - cmndf[best]!, rms };
    }
    tau = best;
  }

  const s0 = cmndf[tau - 1] ?? cmndf[tau]!;
  const s1 = cmndf[tau]!;
  const s2 = cmndf[tau + 1] ?? cmndf[tau]!;
  const denom = s0 - 2 * s1 + s2;
  let better = tau;
  if (denom !== 0) {
    better = tau + (s0 - s2) / (2 * denom);
  }
  if (!Number.isFinite(better) || better < 1) {
    return { frequency: null, confidence: 0, rms };
  }

  const frequency = sampleRate / better;
  if (frequency < MIN_FREQ || frequency > MAX_FREQ) {
    return { frequency: null, confidence: 0, rms };
  }

  return { frequency, confidence: 1 - s1, rms };
}

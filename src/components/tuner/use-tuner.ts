import { useCallback, useEffect, useRef, useState } from "react";
import {
  EMPTY_READING,
  createMemory,
  stepReading,
  type ReadingMemory,
  type TunerMode,
  type TunerReading,
} from "@/lib/tuner/reading";
import { analyzeFrame } from "@/lib/tuner/yin";

export type MicStatus = "idle" | "requesting" | "listening" | "denied" | "error";

const MODE_KEY = "stagelock-mode";
const FRAME_MS = 48;

type AudioSession = { stop: () => void };

function explainMicError(err: unknown): { status: MicStatus; message: string } {
  const name = err instanceof DOMException ? err.name : err instanceof Error ? err.name : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return {
      status: "denied",
      message:
        "Microphone access was blocked. Allow the microphone for this site in your browser settings, then try again.",
    };
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return {
      status: "error",
      message: "No microphone was found. Connect one or switch to a device that has one, then try again.",
    };
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return {
      status: "error",
      message: "The microphone is in use by another app. Close that app and try again.",
    };
  }
  if (name === "SecurityError") {
    return {
      status: "error",
      message: "The browser blocked the microphone because this page is not a secure context.",
    };
  }
  const fallback = err instanceof Error && err.message ? err.message : "The microphone could not be opened.";
  return { status: "error", message: fallback };
}

async function openStream(): Promise<MediaStream> {
  const audio: MediaTrackConstraints = {
    echoCancellation: false,
    noiseSuppression: false,
    autoGainControl: false,
    channelCount: 1,
  };
  try {
    return await navigator.mediaDevices.getUserMedia({ audio });
  } catch (err) {
    const name = err instanceof DOMException ? err.name : "";
    if (name === "OverconstrainedError" || name === "ConstraintError") {
      return navigator.mediaDevices.getUserMedia({ audio: true });
    }
    throw err;
  }
}

function startSession(onFrame: (frame: ReturnType<typeof analyzeFrame>) => void, onEnded: () => void): Promise<AudioSession> {
  return (async () => {
    const ctx = new AudioContext({ latencyHint: "interactive" });
    await ctx.resume();
    const stream = await openStream();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 4096;
    analyser.smoothingTimeConstant = 0;
    const mute = ctx.createGain();
    mute.gain.value = 0;
    source.connect(analyser);
    analyser.connect(mute);
    mute.connect(ctx.destination);

    const buf = new Float32Array(analyser.fftSize);
    let raf = 0;
    let last = 0;
    let stopped = false;

    const loop = (time: number) => {
      if (stopped) return;
      raf = requestAnimationFrame(loop);
      if (document.hidden || time - last < FRAME_MS) return;
      last = time;
      analyser.getFloatTimeDomainData(buf);
      onFrame(analyzeFrame(buf, ctx.sampleRate));
    };
    raf = requestAnimationFrame(loop);

    const track = stream.getAudioTracks()[0];
    if (track) {
      track.addEventListener("ended", () => {
        if (!stopped) onEnded();
      });
    }

    return {
      stop() {
        if (stopped) return;
        stopped = true;
        cancelAnimationFrame(raf);
        stream.getTracks().forEach((item) => item.stop());
        source.disconnect();
        analyser.disconnect();
        mute.disconnect();
        void ctx.close();
      },
    };
  })();
}

function readingsDiffer(a: TunerReading, b: TunerReading): boolean {
  if (a.active !== b.active || a.locked !== b.locked || a.note !== b.note) return true;
  if (a.octave !== b.octave || a.stringIndex !== b.stringIndex) return true;
  if (Math.abs(a.cents - b.cents) >= 0.05) return true;
  if (Math.abs(a.frequency - b.frequency) >= 0.05) return true;
  if (Math.abs(a.rms - b.rms) >= 0.004) return true;
  return false;
}

export function useTuner() {
  const [status, setStatus] = useState<MicStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [mode, setModeState] = useState<TunerMode>("standard");
  const [reading, setReading] = useState<TunerReading>(EMPTY_READING);

  const modeRef = useRef<TunerMode>("standard");
  const memoryRef = useRef<ReadingMemory>(createMemory());
  const sessionRef = useRef<AudioSession | null>(null);
  const mountedRef = useRef(true);
  const readingRef = useRef(reading);
  readingRef.current = reading;

  const stop = useCallback(() => {
    sessionRef.current?.stop();
    sessionRef.current = null;
    memoryRef.current = createMemory();
    if (!mountedRef.current) return;
    setReading(EMPTY_READING);
    setStatus("idle");
    setError(null);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    try {
      const saved = localStorage.getItem(MODE_KEY);
      if (saved === "chromatic" || saved === "standard") {
        modeRef.current = saved;
        setModeState(saved);
      }
    } catch {
      /* private mode */
    }
    return () => {
      mountedRef.current = false;
      sessionRef.current?.stop();
      sessionRef.current = null;
    };
  }, []);

  const setMode = useCallback((next: TunerMode) => {
    modeRef.current = next;
    setModeState(next);
    try {
      localStorage.setItem(MODE_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  const start = useCallback(async () => {
    if (sessionRef.current) return;
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setStatus("error");
      setError("This browser has no microphone API. Open StageLock in Safari, Chrome, or Firefox.");
      return;
    }
    if (typeof window !== "undefined" && window.isSecureContext === false) {
      setStatus("error");
      setError("The microphone is blocked because this page is not a secure context.");
      return;
    }

    setStatus("requesting");
    setError(null);
    memoryRef.current = createMemory();

    try {
      const session = await startSession(
        (frame) => {
          if (!mountedRef.current) return;
          const next = stepReading(frame, modeRef.current, memoryRef.current);
          if (readingsDiffer(readingRef.current, next)) {
            readingRef.current = next;
            setReading(next);
          }
        },
        () => {
          if (!mountedRef.current) return;
          sessionRef.current?.stop();
          sessionRef.current = null;
          memoryRef.current = createMemory();
          setReading(EMPTY_READING);
          setStatus("error");
          setError("The microphone stopped. Check the system permission and try again.");
        },
      );
      if (!mountedRef.current) {
        session.stop();
        return;
      }
      sessionRef.current = session;
      setStatus("listening");
    } catch (err) {
      if (!mountedRef.current) return;
      const explained = explainMicError(err);
      setStatus(explained.status);
      setError(explained.message);
    }
  }, []);

  return { status, error, mode, setMode, reading, start, stop };
}

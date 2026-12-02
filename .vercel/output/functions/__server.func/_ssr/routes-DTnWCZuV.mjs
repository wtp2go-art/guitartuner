import { i as __toESM } from "../_runtime.mjs";
import { K as require_react, b as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as Mic, r as MicOff } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-DTnWCZuV.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var NOTE_NAMES = [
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
	"B"
];
/** Low E to high E. MIDI 40 is E2. */
var STANDARD_MIDIS = [
	40,
	45,
	50,
	55,
	59,
	64
];
function midiToFreq(midi, a4 = 440) {
	return a4 * 2 ** ((midi - 69) / 12);
}
function freqToMidi(frequency, a4 = 440) {
	return 69 + 12 * Math.log2(frequency / a4);
}
function centsBetween(frequency, targetHz) {
	return 1200 * Math.log2(frequency / targetHz);
}
function noteName(midi) {
	return NOTE_NAMES[(midi % 12 + 12) % 12] ?? "C";
}
function octaveOf(midi) {
	return Math.floor(midi / 12) - 1;
}
var STANDARD_STRINGS = STANDARD_MIDIS.map((midi) => ({
	label: noteName(midi),
	octave: octaveOf(midi),
	midi,
	frequency: midiToFreq(midi)
}));
var CX = 160;
var CY = 178;
var RADIUS = 128;
var SWEEP = 78;
function polar(cents, radius) {
	const rad = Math.max(-50, Math.min(50, cents)) / 50 * SWEEP * Math.PI / 180;
	return [CX + radius * Math.sin(rad), CY - radius * Math.cos(rad)];
}
function arcPath(from, to, radius) {
	const [x1, y1] = polar(from, radius);
	const [x2, y2] = polar(to, radius);
	return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}
var TRACK = arcPath(-50, 50, RADIUS);
var WINDOW = arcPath(-3, 3, RADIUS);
var TICKS = [
	-50,
	-40,
	-30,
	-20,
	-10,
	0,
	10,
	20,
	30,
	40,
	50
].map((cents) => {
	const major = cents % 50 === 0;
	const [x1, y1] = polar(cents, major ? 112 : 118);
	const [x2, y2] = polar(cents, RADIUS);
	return {
		cents,
		x1,
		y1,
		x2,
		y2,
		major
	};
});
var LABEL_SPOTS = [
	{
		cents: -50,
		text: "−50"
	},
	{
		cents: 0,
		text: "0"
	},
	{
		cents: 50,
		text: "+50"
	}
];
function TuningDial({ cents, active, locked }) {
	const angle = active ? Math.max(-50, Math.min(50, cents)) / 50 * SWEEP : 0;
	const tone = !active ? "text-muted" : locked ? "text-lock" : "text-amber";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: "0 28 320 180",
		className: "w-full",
		role: "img",
		"aria-hidden": "true",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: TRACK,
				fill: "none",
				className: "stroke-line",
				strokeWidth: "3",
				strokeLinecap: "round"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: WINDOW,
				fill: "none",
				className: "stroke-lock",
				strokeWidth: "5",
				strokeLinecap: "round"
			}),
			TICKS.map((tick) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
				x1: tick.x1,
				y1: tick.y1,
				x2: tick.x2,
				y2: tick.y2,
				className: "stroke-muted",
				strokeWidth: tick.major ? 2 : 1
			}, tick.cents)),
			LABEL_SPOTS.map((spot) => {
				const [x, y] = polar(spot.cents, 144);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
					x,
					y,
					textAnchor: "middle",
					dominantBaseline: "middle",
					fontSize: "12",
					className: "fill-muted font-sans",
					children: spot.text
				}, spot.text);
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("g", {
				transform: `translate(${CX} ${CY})`,
				className: tone,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
					transform: `rotate(${angle.toFixed(2)})`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
						x1: "0",
						y1: "18",
						x2: "0",
						y2: "-112",
						stroke: "currentColor",
						strokeWidth: "3",
						strokeLinecap: "round"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
						cx: "0",
						cy: "0",
						r: "6",
						fill: "currentColor"
					})]
				})
			})
		]
	});
}
var EMPTY_READING = {
	active: false,
	note: "",
	octave: 0,
	frequency: 0,
	cents: 0,
	targetHz: 0,
	stringIndex: null,
	locked: false,
	rms: 0
};
var HOLD_FRAMES = 2;
var CLEAR_FRAMES = 5;
function createMemory() {
	return {
		emaLog: null,
		recent: [],
		silence: 0,
		midi: null,
		stringIndex: null,
		locked: false,
		lockStreak: 0
	};
}
function median(values) {
	const sorted = [...values].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);
	if (sorted.length % 2 === 0) return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
	return sorted[mid] ?? 0;
}
function smoothFrequency(memory, frequency) {
	memory.recent.push(frequency);
	if (memory.recent.length > 3) memory.recent.shift();
	const next = median(memory.recent);
	const logF = Math.log(next);
	if (memory.emaLog == null) {
		memory.emaLog = logF;
		return next;
	}
	const delta = Math.abs(1200 * (logF - memory.emaLog) * Math.LOG2E);
	const alpha = delta > 40 ? .8 : delta > 15 ? .45 : .22;
	memory.emaLog = alpha * logF + (1 - alpha) * memory.emaLog;
	return Math.exp(memory.emaLog);
}
function pickString(frequency, previous) {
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
		if ((cents[previous] ?? Infinity) < bestAbs + 8) return previous;
	}
	return best;
}
function pickMidi(frequency, previous) {
	const midiFloat = freqToMidi(frequency);
	const nearest = Math.round(midiFloat);
	if (previous == null) return nearest;
	const fromPrev = (midiFloat - previous) * 100;
	if (Math.abs(fromPrev) < 58) return previous;
	return nearest;
}
function applyLock(memory, cents) {
	const abs = Math.abs(cents);
	if (abs <= 3) {
		memory.lockStreak = Math.min(memory.lockStreak + 1, 4);
		if (memory.lockStreak >= 2) memory.locked = true;
	} else if (abs > 5) {
		memory.lockStreak = 0;
		memory.locked = false;
	}
}
/**
* Fold one analysis frame into a display reading.
* Mutates `memory` (the hot path) and returns a new reading object.
*/
function stepReading(frame, mode, memory) {
	if (frame.frequency == null || frame.confidence < .5) {
		memory.silence += 1;
		memory.recent = [];
		if (memory.silence >= CLEAR_FRAMES || memory.emaLog == null) {
			memory.emaLog = null;
			memory.midi = null;
			memory.stringIndex = null;
			memory.locked = false;
			memory.lockStreak = 0;
			return {
				...EMPTY_READING,
				rms: frame.rms
			};
		}
		if (memory.silence > HOLD_FRAMES) {
			memory.locked = false;
			memory.lockStreak = 0;
		}
		const held = describe(Math.exp(memory.emaLog), mode, memory, false);
		return {
			...held,
			rms: frame.rms,
			locked: memory.silence > HOLD_FRAMES ? false : held.locked
		};
	}
	memory.silence = 0;
	return {
		...describe(smoothFrequency(memory, frame.frequency), mode, memory, true),
		rms: frame.rms
	};
}
function describe(frequency, mode, memory, active) {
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
			rms: 0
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
		rms: 0
	};
}
var MAX_FREQ = 1400;
var YIN_THRESHOLD = .15;
var YIN_FAIL_CEILING = .3;
function analyzeFrame(input, sampleRate) {
	const n = input.length;
	if (n < 128 || sampleRate <= 0) return {
		frequency: null,
		confidence: 0,
		rms: 0
	};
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
	if (rms < .012) return {
		frequency: null,
		confidence: 0,
		rms
	};
	const tauMin = Math.max(2, Math.floor(sampleRate / MAX_FREQ));
	const tauMax = Math.min(n - 2, Math.ceil(sampleRate / 55));
	if (tauMax <= tauMin + 1) return {
		frequency: null,
		confidence: 0,
		rms
	};
	const window = n - tauMax;
	const prefix = new Float64Array(n + 1);
	for (let i = 0; i < n; i++) prefix[i + 1] = prefix[i] + x[i] * x[i];
	const diff = new Float64Array(tauMax + 1);
	for (let tau = 1; tau <= tauMax; tau++) {
		let ac = 0;
		const xTau = tau;
		for (let j = 0; j < window; j++) ac += x[j] * x[j + xTau];
		const e1 = prefix[window];
		const e2 = prefix[window + tau] - prefix[tau];
		diff[tau] = e1 + e2 - 2 * ac;
	}
	const cmndf = new Float64Array(tauMax + 1);
	cmndf[0] = 1;
	let running = 0;
	for (let tau = 1; tau <= tauMax; tau++) {
		running += diff[tau];
		cmndf[tau] = running > 0 ? diff[tau] * tau / running : 1;
	}
	let tau = -1;
	for (let t = tauMin; t <= tauMax; t++) if (cmndf[t] < YIN_THRESHOLD) {
		while (t + 1 <= tauMax && cmndf[t + 1] < cmndf[t]) t++;
		tau = t;
		break;
	}
	if (tau < 0) {
		let best = tauMin;
		for (let t = tauMin + 1; t <= tauMax; t++) if (cmndf[t] < cmndf[best]) best = t;
		if (cmndf[best] > YIN_FAIL_CEILING) return {
			frequency: null,
			confidence: 1 - cmndf[best],
			rms
		};
		tau = best;
	}
	const s0 = cmndf[tau - 1] ?? cmndf[tau];
	const s1 = cmndf[tau];
	const s2 = cmndf[tau + 1] ?? cmndf[tau];
	const denom = s0 - 2 * s1 + s2;
	let better = tau;
	if (denom !== 0) better = tau + (s0 - s2) / (2 * denom);
	if (!Number.isFinite(better) || better < 1) return {
		frequency: null,
		confidence: 0,
		rms
	};
	const frequency = sampleRate / better;
	if (frequency < 55 || frequency > 1400) return {
		frequency: null,
		confidence: 0,
		rms
	};
	return {
		frequency,
		confidence: 1 - s1,
		rms
	};
}
var MODE_KEY = "stagelock-mode";
var FRAME_MS = 48;
function explainMicError(err) {
	const name = err instanceof DOMException ? err.name : err instanceof Error ? err.name : "";
	if (name === "NotAllowedError" || name === "PermissionDeniedError") return {
		status: "denied",
		message: "Microphone access was blocked. Allow the microphone for this site in your browser settings, then try again."
	};
	if (name === "NotFoundError" || name === "DevicesNotFoundError") return {
		status: "error",
		message: "No microphone was found. Connect one or switch to a device that has one, then try again."
	};
	if (name === "NotReadableError" || name === "TrackStartError") return {
		status: "error",
		message: "The microphone is in use by another app. Close that app and try again."
	};
	if (name === "SecurityError") return {
		status: "error",
		message: "The browser blocked the microphone because this page is not a secure context."
	};
	return {
		status: "error",
		message: err instanceof Error && err.message ? err.message : "The microphone could not be opened."
	};
}
async function openStream() {
	const audio = {
		echoCancellation: false,
		noiseSuppression: false,
		autoGainControl: false,
		channelCount: 1
	};
	try {
		return await navigator.mediaDevices.getUserMedia({ audio });
	} catch (err) {
		const name = err instanceof DOMException ? err.name : "";
		if (name === "OverconstrainedError" || name === "ConstraintError") return navigator.mediaDevices.getUserMedia({ audio: true });
		throw err;
	}
}
function startSession(onFrame, onEnded) {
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
		const loop = (time) => {
			if (stopped) return;
			raf = requestAnimationFrame(loop);
			if (document.hidden || time - last < FRAME_MS) return;
			last = time;
			analyser.getFloatTimeDomainData(buf);
			onFrame(analyzeFrame(buf, ctx.sampleRate));
		};
		raf = requestAnimationFrame(loop);
		const track = stream.getAudioTracks()[0];
		if (track) track.addEventListener("ended", () => {
			if (!stopped) onEnded();
		});
		return { stop() {
			if (stopped) return;
			stopped = true;
			cancelAnimationFrame(raf);
			stream.getTracks().forEach((item) => item.stop());
			source.disconnect();
			analyser.disconnect();
			mute.disconnect();
			ctx.close();
		} };
	})();
}
function readingsDiffer(a, b) {
	if (a.active !== b.active || a.locked !== b.locked || a.note !== b.note) return true;
	if (a.octave !== b.octave || a.stringIndex !== b.stringIndex) return true;
	if (Math.abs(a.cents - b.cents) >= .05) return true;
	if (Math.abs(a.frequency - b.frequency) >= .05) return true;
	if (Math.abs(a.rms - b.rms) >= .004) return true;
	return false;
}
function useTuner() {
	const [status, setStatus] = (0, import_react.useState)("idle");
	const [error, setError] = (0, import_react.useState)(null);
	const [mode, setModeState] = (0, import_react.useState)("standard");
	const [reading, setReading] = (0, import_react.useState)(EMPTY_READING);
	const modeRef = (0, import_react.useRef)("standard");
	const memoryRef = (0, import_react.useRef)(createMemory());
	const sessionRef = (0, import_react.useRef)(null);
	const mountedRef = (0, import_react.useRef)(true);
	const readingRef = (0, import_react.useRef)(reading);
	readingRef.current = reading;
	const stop = (0, import_react.useCallback)(() => {
		sessionRef.current?.stop();
		sessionRef.current = null;
		memoryRef.current = createMemory();
		if (!mountedRef.current) return;
		setReading(EMPTY_READING);
		setStatus("idle");
		setError(null);
	}, []);
	(0, import_react.useEffect)(() => {
		mountedRef.current = true;
		try {
			const saved = localStorage.getItem(MODE_KEY);
			if (saved === "chromatic" || saved === "standard") {
				modeRef.current = saved;
				setModeState(saved);
			}
		} catch {}
		return () => {
			mountedRef.current = false;
			sessionRef.current?.stop();
			sessionRef.current = null;
		};
	}, []);
	return {
		status,
		error,
		mode,
		setMode: (0, import_react.useCallback)((next) => {
			modeRef.current = next;
			setModeState(next);
			try {
				localStorage.setItem(MODE_KEY, next);
			} catch {}
		}, []),
		reading,
		start: (0, import_react.useCallback)(async () => {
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
				const session = await startSession((frame) => {
					if (!mountedRef.current) return;
					const next = stepReading(frame, modeRef.current, memoryRef.current);
					if (readingsDiffer(readingRef.current, next)) {
						readingRef.current = next;
						setReading(next);
					}
				}, () => {
					if (!mountedRef.current) return;
					sessionRef.current?.stop();
					sessionRef.current = null;
					memoryRef.current = createMemory();
					setReading(EMPTY_READING);
					setStatus("error");
					setError("The microphone stopped. Check the system permission and try again.");
				});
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
		}, []),
		stop
	};
}
function formatCents(cents) {
	const rounded = Math.round(cents * 10) / 10;
	const abs = Math.abs(rounded).toFixed(1);
	if (rounded > 0) return `+${abs}`;
	if (rounded < 0) return `−${abs}`;
	return "0.0";
}
function formatHz(hz) {
	return hz.toFixed(1);
}
function TunerScreen() {
	const { status, error, mode, setMode, reading, start, stop } = useTuner();
	const listening = status === "listening";
	const busy = status === "requesting";
	const showPitch = listening && reading.active;
	const tone = showPitch && reading.locked ? "text-lock" : showPitch ? "text-amber" : "text-fg";
	let posture = "Ready";
	if (status === "requesting") posture = "Waiting for the microphone";
	else if (!listening) posture = "Microphone off";
	else if (!reading.active) posture = reading.rms > .02 ? "No clear pitch" : "Play a string";
	else if (reading.locked) posture = "In tune";
	else if (reading.cents < 0) posture = "Flat";
	else posture = "Sharp";
	const level = Math.max(0, Math.min(100, reading.rms / .18 * 100));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 py-4 stage-safe",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex items-end justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs font-medium tracking-widest text-muted",
					children: "TUNER"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-3xl leading-none tracking-wide text-fg",
					children: "STAGELOCK"
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "mb-1 flex items-center gap-2 text-xs text-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: listening && reading.active ? "size-2 rounded-full bg-lock" : listening ? "size-2 rounded-full bg-amber" : "size-2 rounded-full bg-line",
						"aria-hidden": "true"
					}), listening ? "Live" : "Idle"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 grid grid-cols-2 gap-1 rounded-full border border-line p-1",
				role: "group",
				"aria-label": "Tuning mode",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-pressed": mode === "standard",
					className: mode === "standard" ? "min-h-11 rounded-full bg-fg px-3 text-sm font-semibold text-bg" : "min-h-11 rounded-full px-3 text-sm font-medium text-muted",
					onClick: () => setMode("standard"),
					children: "Standard"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-pressed": mode === "chromatic",
					className: mode === "chromatic" ? "min-h-11 rounded-full bg-fg px-3 text-sm font-semibold text-bg" : "min-h-11 rounded-full px-3 text-sm font-medium text-muted",
					onClick: () => setMode("chromatic"),
					children: "Chromatic"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-4 flex flex-1 flex-col",
				"aria-live": "polite",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `font-display text-note leading-none ${showPitch && reading.locked ? "text-lock" : "text-fg"}`,
							children: showPitch ? reading.note : "–"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 font-display text-4xl leading-none text-muted",
							children: showPitch ? reading.octave : ""
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-2 text-center text-sm tabular-nums text-muted",
						children: [showPitch ? `${formatHz(reading.frequency)} Hz` : listening ? "Listening" : "— Hz", showPitch ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-muted",
							children: [" · target ", formatHz(reading.targetHz)]
						}) : null]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mx-auto mt-1 w-full max-w-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TuningDial, {
							cents: reading.cents,
							active: showPitch,
							locked: reading.locked
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between px-2 text-xs font-medium tracking-widest text-muted",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "FLAT" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "SHARP" })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: `text-center font-display text-4xl leading-none tabular-nums ${tone}`,
						children: [showPitch ? formatCents(reading.cents) : "—", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "ml-2 font-sans text-base font-medium tracking-normal text-muted",
							children: "cents"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: `mt-2 text-center text-sm font-semibold tracking-widest uppercase ${tone}`,
						children: posture
					}),
					mode === "standard" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "mt-4 grid grid-cols-6 gap-2",
						"aria-label": "Standard tuning",
						children: STANDARD_STRINGS.map((string, index) => {
							const on = showPitch && reading.stringIndex === index;
							const locked = on && reading.locked;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: locked ? "flex min-h-14 flex-col items-center justify-center rounded-2xl border border-lock bg-surface text-lock" : on ? "flex min-h-14 flex-col items-center justify-center rounded-2xl border border-amber bg-surface text-amber" : "flex min-h-14 flex-col items-center justify-center rounded-2xl border border-line bg-surface text-muted",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-display text-2xl leading-none",
									children: string.label
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mt-1 text-xs tabular-nums",
									children: string.octave
								})]
							}, string.midi);
						})
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-4 text-center text-sm text-muted",
						children: "Any note. Nearest pitch, not an open string."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
				className: "mt-4 flex flex-col gap-3",
				children: [
					listening ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-1.5 overflow-hidden rounded-full bg-line",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: reading.locked ? "meter-fill h-full bg-lock" : "meter-fill h-full bg-amber",
							style: { width: `${level}%` }
						})
					}) : null,
					error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "rounded-2xl border border-line bg-surface px-4 py-3 text-sm leading-relaxed text-fg",
						role: "alert",
						children: error
					}) : null,
					listening ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: stop,
						className: "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-line px-5 text-sm font-semibold text-fg",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MicOff, {
							className: "size-4",
							"aria-hidden": "true"
						}), "Stop listening"]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => void start(),
						disabled: busy,
						className: "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-fg px-5 text-sm font-semibold text-bg disabled:opacity-60",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, {
							className: "size-4",
							"aria-hidden": "true"
						}), busy ? "Waiting…" : status === "denied" || status === "error" ? "Try again" : "Enable microphone"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-center text-xs leading-relaxed text-muted",
						children: "Audio stays on this device. Nothing is recorded or uploaded."
					})
				]
			})
		]
	});
}
var SplitComponent = TunerScreen;
//#endregion
export { SplitComponent as component };

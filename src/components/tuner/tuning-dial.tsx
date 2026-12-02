const CX = 160;
const CY = 178;
const RADIUS = 128;
const SWEEP = 78;

function polar(cents: number, radius: number): [number, number] {
  const deg = (Math.max(-50, Math.min(50, cents)) / 50) * SWEEP;
  const rad = (deg * Math.PI) / 180;
  return [CX + radius * Math.sin(rad), CY - radius * Math.cos(rad)];
}

function arcPath(from: number, to: number, radius: number): string {
  const [x1, y1] = polar(from, radius);
  const [x2, y2] = polar(to, radius);
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

const TRACK = arcPath(-50, 50, RADIUS);
const WINDOW = arcPath(-3, 3, RADIUS);

const TICKS = [-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50].map((cents) => {
  const major = cents % 50 === 0;
  const [x1, y1] = polar(cents, major ? RADIUS - 16 : RADIUS - 10);
  const [x2, y2] = polar(cents, RADIUS);
  return { cents, x1, y1, x2, y2, major };
});

const LABEL_SPOTS = [
  { cents: -50, text: "−50" },
  { cents: 0, text: "0" },
  { cents: 50, text: "+50" },
] as const;

type TuningDialProps = {
  cents: number;
  active: boolean;
  locked: boolean;
};

export function TuningDial({ cents, active, locked }: TuningDialProps) {
  const clamped = Math.max(-50, Math.min(50, cents));
  const angle = active ? (clamped / 50) * SWEEP : 0;
  const tone = !active ? "text-muted" : locked ? "text-lock" : "text-amber";

  return (
    <svg viewBox="0 28 320 180" className="w-full" role="img" aria-hidden="true">
      <path d={TRACK} fill="none" className="stroke-line" strokeWidth="3" strokeLinecap="round" />
      <path d={WINDOW} fill="none" className="stroke-lock" strokeWidth="5" strokeLinecap="round" />
      {TICKS.map((tick) => (
        <line
          key={tick.cents}
          x1={tick.x1}
          y1={tick.y1}
          x2={tick.x2}
          y2={tick.y2}
          className="stroke-muted"
          strokeWidth={tick.major ? 2 : 1}
        />
      ))}
      {LABEL_SPOTS.map((spot) => {
        const [x, y] = polar(spot.cents, RADIUS + 16);
        return (
          <text
            key={spot.text}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="12"
            className="fill-muted font-sans"
          >
            {spot.text}
          </text>
        );
      })}
      <g transform={`translate(${CX} ${CY})`} className={tone}>
        <g transform={`rotate(${angle.toFixed(2)})`}>
          <line
            x1="0"
            y1="18"
            x2="0"
            y2="-112"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="0" cy="0" r="6" fill="currentColor" />
        </g>
      </g>
    </svg>
  );
}

import { RING_SAMPLES } from "@/lib/levelHistory";
import type { MicVisualState } from "@/components/MicButton";

interface VoiceRingProps {
  state: MicVisualState;
  /** Recent mic levels, oldest first. Only used while recording. */
  history: readonly number[];
}

const SIZE = 320;
const CENTER = SIZE / 2;
const INNER_RADIUS = 112;
const MAX_REACH = 42;
const ANGLES = Array.from({ length: RING_SAMPLES }, (_, i) => (i / RING_SAMPLES) * Math.PI * 2);

/** Resting length of each bar per state. Recording replaces this with the measured level. */
const REST_LENGTH: Record<MicVisualState, number> = {
  idle: 7,
  recording: 4,
  thinking: 12,
  speaking: 16,
  disabled: 5,
};

const STROKE: Record<MicVisualState, string> = {
  idle: "stroke-cream/40",
  recording: "stroke-coral",
  thinking: "stroke-cream",
  speaking: "stroke-cream/80",
  disabled: "stroke-cream/20",
};

/** Server and browser trig can differ in the last digits; rounding keeps hydration stable. */
function px(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Bar k (0 at twelve o'clock, clockwise) shows the k-th newest sample. */
function barLength(state: MicVisualState, history: readonly number[], k: number): number {
  if (state !== "recording") return REST_LENGTH[state];
  const sample = history[history.length - 1 - k] ?? 0;
  return REST_LENGTH.recording + sample * MAX_REACH;
}

/** Thinking is a sweep: brightness falls off behind the leading bar. */
function barOpacity(state: MicVisualState, k: number): number {
  return state === "thinking" ? 1 - k / RING_SAMPLES : 1;
}

/**
 * The ring of short glyph bars around the mic. While the patient speaks it draws their actual voice
 * level around the button, newest at the top; in every other state it holds still (thinking turns
 * slowly to show work is happening, and stops when reduced motion is requested).
 */
export function VoiceRing({ state, history }: VoiceRingProps) {
  const spin = state === "thinking" ? "animate-ring-sweep motion-reduce:animate-none" : "";
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <g className={`origin-center ${spin}`} style={{ transformBox: "fill-box" }}>
        {ANGLES.map((angle, k) => {
          const length = barLength(state, history, k);
          const sin = Math.sin(angle);
          const cos = -Math.cos(angle);
          return (
            <line
              key={k}
              x1={px(CENTER + sin * INNER_RADIUS)}
              y1={px(CENTER + cos * INNER_RADIUS)}
              x2={px(CENTER + sin * (INNER_RADIUS + length))}
              y2={px(CENTER + cos * (INNER_RADIUS + length))}
              strokeWidth={4}
              strokeLinecap="round"
              opacity={px(barOpacity(state, k))}
              className={`${STROKE[state]} transition-[stroke] duration-200 motion-reduce:transition-none`}
            />
          );
        })}
      </g>
    </svg>
  );
}

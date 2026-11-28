"use client";

export type MicVisualState = "idle" | "recording" | "thinking" | "speaking" | "disabled";

interface MicButtonProps {
  visualState: MicVisualState;
  level: number;
  disabled: boolean;
  onPress: () => void;
}

const LABELS: Record<MicVisualState, { ta: string; en: string; aria: string }> = {
  idle: {
    ta: "பேசுங்க",
    en: "Tap to speak",
    aria: "Tap to speak in Tamil or English",
  },
  recording: {
    ta: "பேசிக்கிட்டு இருக்கீங்க",
    en: "Listening · Tap to stop",
    aria: "Recording your voice. Tap to stop.",
  },
  thinking: {
    ta: "கேக்குறேன்",
    en: "Thinking",
    aria: "Processing your speech",
  },
  speaking: {
    ta: "குரல் பேசுது",
    en: "Speaking · Tap to interrupt",
    aria: "Kural is speaking. Tap to interrupt and speak.",
  },
  disabled: {
    ta: "தயார் இல்லை",
    en: "Mic unavailable",
    aria: "Microphone unavailable",
  },
};

const BUTTON_COLORS: Record<MicVisualState, string> = {
  idle: "bg-cobalt text-white border-ink shadow-[0_10px_0_#1A1A1A] hover:brightness-110 active:translate-y-1 active:shadow-[0_4px_0_#1A1A1A]",
  recording:
    "bg-amberpulse text-ink border-ink shadow-[0_10px_0_#1A1A1A] active:translate-y-1 active:shadow-[0_4px_0_#1A1A1A]",
  thinking: "bg-lavender text-ink border-ink shadow-[0_6px_0_#1A1A1A] cursor-wait",
  speaking:
    "bg-ink text-paper border-cobalt shadow-[0_10px_0_#0041CA] active:translate-y-1",
  disabled: "bg-ink/20 text-ink/50 border-ink/30 cursor-not-allowed",
};

interface MicIconProps {
  visualState: MicVisualState;
}

function SpeakerIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-16 w-16 fill-none stroke-current"
      strokeWidth="2.2"
      strokeLinecap="round"
    >
      <path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 6a8.5 8.5 0 0 1 0 12" />
    </svg>
  );
}

function MicrophoneIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-16 w-16 fill-none stroke-current"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <line x1="12" y1="18" x2="12" y2="21" />
      <line x1="8.5" y1="21" x2="15.5" y2="21" />
    </svg>
  );
}

function MicIcon({ visualState }: MicIconProps) {
  if (visualState === "thinking") {
    return (
      <span
        aria-hidden="true"
        className="h-14 w-14 animate-spin rounded-full border-4 border-ink border-t-transparent motion-reduce:animate-none"
      />
    );
  }
  if (visualState === "recording") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-16 w-16 fill-current">
        <rect x="6" y="6" width="12" height="12" rx="2.5" />
      </svg>
    );
  }
  return visualState === "speaking" ? <SpeakerIcon /> : <MicrophoneIcon />;
}

interface MicHaloProps {
  visualState: MicVisualState;
  level: number;
}

function MicHalo({ visualState, level }: MicHaloProps) {
  if (visualState === "recording") {
    const ringScale = 1 + Math.min(0.28, level * 0.28);
    return (
      <span
        aria-hidden="true"
        style={{ transform: `scale(${ringScale})` }}
        className="pointer-events-none absolute h-52 w-52 rounded-full bg-amberpulse/40 transition-transform duration-100 motion-reduce:transform-none sm:h-60 sm:w-60"
      />
    );
  }
  if (visualState === "speaking") {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute h-52 w-52 animate-pulse rounded-full border-4 border-cobalt/50 motion-reduce:animate-none sm:h-60 sm:w-60"
      />
    );
  }
  return null;
}

export function MicButton({ visualState, level, disabled, onPress }: MicButtonProps) {
  const label = LABELS[visualState];

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative flex items-center justify-center">
        <MicHalo visualState={visualState} level={level} />

        <button
          type="button"
          data-testid="mic-button"
          data-state={visualState}
          disabled={disabled || visualState === "thinking"}
          aria-label={label.aria}
          onClick={onPress}
          className={`relative z-10 flex h-44 w-44 flex-col items-center justify-center rounded-full border-4 transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amberpulse focus-visible:ring-offset-4 focus-visible:ring-offset-paper sm:h-52 sm:w-52 ${BUTTON_COLORS[visualState]}`}
        >
          <MicIcon visualState={visualState} />
        </button>
      </div>

      <div className="text-center">
        <p className="text-[28px] font-extrabold leading-tight text-ink">{label.ta}</p>
        <p className="mt-1 text-base font-semibold text-ink/75">{label.en}</p>
      </div>
    </div>
  );
}

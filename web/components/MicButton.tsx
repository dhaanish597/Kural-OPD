"use client";

import { VoiceRing } from "@/components/kiosk/VoiceRing";
import { FOCUS_RING_STAGE } from "@/components/ui/focus";
import { useLevelHistory } from "@/lib/levelHistory";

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

/** Coral is the patient's colour: the button is coral when it is their turn to speak. */
const DISC: Record<MicVisualState, string> = {
  idle: "bg-coral text-forest shadow-[0_18px_60px_-12px_rgba(239,185,152,0.55)] hover:bg-[#f5cbae]",
  recording: "bg-cream text-forest",
  thinking: "cursor-wait bg-pine text-haze",
  speaking: "bg-cream/90 text-forest",
  disabled: "cursor-not-allowed bg-pine text-haze/60",
};

function MicrophoneIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-16 w-16 fill-none stroke-current" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <line x1="12" y1="18" x2="12" y2="21" />
      <line x1="8.5" y1="21" x2="15.5" y2="21" />
    </svg>
  );
}

function SpeakerIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-16 w-16 fill-none stroke-current" strokeWidth="2.2" strokeLinecap="round">
      <path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 6a8.5 8.5 0 0 1 0 12" />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-14 w-14 fill-current">
      <rect x="6" y="6" width="12" height="12" rx="3" />
    </svg>
  );
}

function ThinkingDots() {
  return (
    <span aria-hidden="true" className="flex gap-2">
      {[0, 1, 2].map((dot) => (
        <span
          key={dot}
          className="h-3.5 w-3.5 animate-pulse rounded-full bg-current motion-reduce:animate-none"
          style={{ animationDelay: `${dot * 180}ms` }}
        />
      ))}
    </span>
  );
}

function MicIcon({ visualState }: { visualState: MicVisualState }) {
  if (visualState === "thinking") return <ThinkingDots />;
  if (visualState === "recording") return <StopIcon />;
  if (visualState === "speaking") return <SpeakerIcon />;
  return <MicrophoneIcon />;
}

export function MicButton({ visualState, level, disabled, onPress }: MicButtonProps) {
  const label = LABELS[visualState];
  const history = useLevelHistory(level, visualState === "recording");

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative grid h-[300px] w-[300px] place-items-center sm:h-[340px] sm:w-[340px]">
        <VoiceRing state={visualState} history={history} />
        <button
          type="button"
          data-testid="mic-button"
          data-state={visualState}
          disabled={disabled || visualState === "thinking"}
          aria-label={label.aria}
          onClick={onPress}
          className={`relative z-10 grid h-44 w-44 place-items-center rounded-full transition-[transform,background-color] duration-150 active:scale-95 motion-reduce:transition-none sm:h-52 sm:w-52 ${DISC[visualState]} ${FOCUS_RING_STAGE}`}
        >
          <MicIcon visualState={visualState} />
        </button>
      </div>
      <p lang="ta" className="font-tamil text-[30px] font-bold leading-tight text-cream">
        {label.ta}
      </p>
      <p className="text-lg font-semibold text-haze">{label.en}</p>
    </div>
  );
}

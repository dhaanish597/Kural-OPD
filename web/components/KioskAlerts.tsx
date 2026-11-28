"use client";

import { FOCUS_RING } from "@/components/ui/focus";
import type { SlowNotice } from "@/lib/useSlowNotice";

interface KioskAlertsProps {
  needsAudioTap: boolean;
  onUnlockAudio: () => void;
  slowNotice: SlowNotice;
  onRetrySlow: () => void;
  turnError: string | null;
  micDenied: boolean;
  onRetryMic: () => void;
}

interface ActionProps {
  onAction: () => void;
}

function AudioTapButton({ onAction: onUnlockAudio }: ActionProps) {
  return (
    <button
      type="button"
      onClick={onUnlockAudio}
      className={`rounded-full border-2 border-ink bg-lavender px-6 py-3 text-lg font-bold text-ink ${FOCUS_RING}`}
    >
      ஒலி கேட்க தட்டுங்க · Tap to hear Kural
    </button>
  );
}

function WaitNotice() {
  return (
    <p
      role="status"
      data-testid="slow-notice"
      className="rounded-xl border-2 border-ink bg-lavender px-5 py-2.5 text-xl font-bold text-ink"
    >
      சற்று காத்திருங்க · One moment
    </p>
  );
}

function RetryNotice({ onAction: onRetrySlow }: ActionProps) {
  return (
    <div
      role="alert"
      data-testid="retry-notice"
      className="flex flex-col items-center gap-3 rounded-2xl border-2 border-ink bg-amberpulse/40 px-6 py-4 text-center"
    >
      <p className="text-xl font-bold text-ink">
        இணையம் மெதுவா இருக்கு · Taking longer than usual
      </p>
      <button
        type="button"
        onClick={onRetrySlow}
        className={`rounded-full border-2 border-ink bg-cobalt px-6 py-2.5 text-lg font-bold text-white ${FOCUS_RING}`}
      >
        மீண்டும் முயற்சி · Try again
      </button>
    </div>
  );
}

function MicDeniedBanner({ onAction: onRetryMic }: ActionProps) {
  return (
    <div
      role="alert"
      data-testid="mic-denied-banner"
      className="flex max-w-xl flex-col items-center gap-4 rounded-2xl border-4 border-ink bg-amberpulse/45 p-6 text-center"
    >
      <p className="text-2xl font-bold text-ink">
        மைக் அனுமதி இல்லை. உலாவி அமைப்பில் மைக் அனுமதித்து மீண்டும் முயற்சிக்கவும்.
      </p>
      <p className="text-lg font-semibold text-ink/85">
        Microphone access was denied. Please allow the mic in your browser and tap Try again.
      </p>
      <button
        type="button"
        onClick={onRetryMic}
        className={`rounded-full border-4 border-ink bg-cobalt px-8 py-3.5 text-xl font-bold text-white ${FOCUS_RING}`}
      >
        மீண்டும் முயற்சி · Try again
      </button>
    </div>
  );
}

export function KioskAlerts(props: KioskAlertsProps) {
  return (
    <>
      {props.needsAudioTap ? <AudioTapButton onAction={props.onUnlockAudio} /> : null}
      {props.slowNotice === "wait" ? <WaitNotice /> : null}
      {props.slowNotice === "retry" ? <RetryNotice onAction={props.onRetrySlow} /> : null}
      {props.turnError ? (
        <p
          role="alert"
          className="rounded-xl border-2 border-ink bg-amberpulse/40 px-5 py-3 text-lg font-bold text-ink"
        >
          {props.turnError}
        </p>
      ) : null}
      {props.micDenied ? <MicDeniedBanner onAction={props.onRetryMic} /> : null}
    </>
  );
}

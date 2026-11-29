"use client";

import { Bilingual } from "@/components/ui/Bilingual";
import { stageButton } from "@/components/ui/buttons";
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

/** Problems sit on a cream card so they stand apart from the green stage and Kural's own words. */
const PROBLEM_CARD =
  "flex w-full max-w-2xl flex-col items-center gap-4 rounded-3xl bg-cream px-6 py-5 text-center text-pine";

function AudioTapButton({ onAction }: ActionProps) {
  return (
    <button type="button" onClick={onAction} className={stageButton("quiet")}>
      <Bilingual ta="ஒலி கேட்க தட்டுங்க" en="Tap to hear Kural" />
    </button>
  );
}

function WaitNotice() {
  return (
    <p role="status" data-testid="slow-notice" className="text-2xl font-bold text-haze">
      <span lang="ta" className="font-tamil">சற்று காத்திருங்க</span> / One moment
    </p>
  );
}

function RetryNotice({ onAction }: ActionProps) {
  return (
    <div role="alert" data-testid="retry-notice" className={PROBLEM_CARD}>
      <Bilingual
        ta="இணையம் மெதுவா இருக்கு"
        en="Taking longer than usual"
        enClassName="text-base font-semibold text-moss"
      />
      <button type="button" onClick={onAction} className={stageButton("primary")}>
        <Bilingual ta="மீண்டும் முயற்சி" en="Try again" />
      </button>
    </div>
  );
}

function MicDeniedBanner({ onAction }: ActionProps) {
  return (
    <div role="alert" data-testid="mic-denied-banner" className={PROBLEM_CARD}>
      <p lang="ta" className="font-tamil text-[28px] font-bold leading-snug">
        மைக் அனுமதி இல்லை. உலாவி அமைப்பில் மைக் அனுமதித்து மீண்டும் முயற்சிக்கவும்.
      </p>
      <p className="text-lg font-semibold text-moss">
        Microphone access was denied. Please allow the mic in your browser and tap Try again.
      </p>
      <button type="button" onClick={onAction} className={stageButton("primary")}>
        <Bilingual ta="மீண்டும் முயற்சி" en="Try again" />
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
        <p role="alert" className="max-w-2xl rounded-2xl bg-cream px-6 py-4 text-xl font-bold text-pine">
          {props.turnError}
        </p>
      ) : null}
      {props.micDenied ? <MicDeniedBanner onAction={props.onRetryMic} /> : null}
    </>
  );
}

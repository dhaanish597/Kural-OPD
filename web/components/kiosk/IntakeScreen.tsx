"use client";

import { Captions } from "@/components/Captions";
import { KioskAlerts } from "@/components/KioskAlerts";
import { MicButton, MicVisualState } from "@/components/MicButton";
import { Progress } from "@/components/Progress";
import { StageShell } from "@/components/ui/StageShell";
import type { SessionReply } from "@/lib/api";
import type { KioskSession } from "@/lib/useKioskSession";
import type { RecorderState } from "@/lib/useRecorder";

interface IntakeScreenProps {
  reply: SessionReply;
  kiosk: KioskSession;
}

function micVisualState(missingKeys: boolean, recorder: RecorderState, speaking: boolean): MicVisualState {
  if (missingKeys) return "disabled";
  if (recorder === "sending" || recorder === "requesting") return "thinking";
  if (recorder === "recording") return "recording";
  return speaking ? "speaking" : "idle";
}

function MissingKeysNote({ missing }: { missing: string[] }) {
  return (
    <div
      role="status"
      data-testid="missing-keys-banner"
      className="w-full max-w-2xl rounded-2xl border border-coral/60 bg-cream/[0.06] px-5 py-4 text-left"
    >
      <p className="text-xl font-bold text-cream">
        <span lang="ta" className="font-tamil">குரல் சாவிகள் அமைக்கப்படவில்லை</span>
        <span className="text-haze"> / Voice keys not set</span>
      </p>
      <p className="mt-1 text-base text-haze">
        Missing: {missing.join(", ")}. Ask staff to add them before patients use the kiosk.
      </p>
    </div>
  );
}

export function IntakeScreen({ reply, kiosk }: IntakeScreenProps) {
  const missing = reply.providers_missing;
  const visualState = micVisualState(missing.length > 0, kiosk.recorderState, kiosk.speaking);
  const progress =
    reply.state.phase === "INTAKE" ? (
      <Progress current={reply.state.follow_ups_asked} total={reply.state.max_follow_ups} />
    ) : undefined;

  return (
    <StageShell aside={progress} align="spread">
      {missing.length > 0 ? <MissingKeysNote missing={missing} /> : null}
      <div className="flex w-full flex-1 flex-col items-center justify-center gap-6">
        <Captions text={reply.reply.text} heardText={reply.heard_text} lang={reply.reply.lang} asHeading />
        <KioskAlerts
          needsAudioTap={kiosk.needsAudioTap}
          onUnlockAudio={kiosk.unlockAudio}
          slowNotice={kiosk.slowNotice}
          onRetrySlow={kiosk.retrySlow}
          turnError={kiosk.turnError}
          micDenied={kiosk.recorderState === "denied"}
          onRetryMic={kiosk.retryMic}
        />
      </div>
      <MicButton visualState={visualState} level={kiosk.level} disabled={missing.length > 0} onPress={kiosk.pressMic} />
    </StageShell>
  );
}

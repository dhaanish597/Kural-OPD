"use client";

import { Captions } from "@/components/Captions";
import { KioskAlerts } from "@/components/KioskAlerts";
import { MicButton, MicVisualState } from "@/components/MicButton";
import { Progress } from "@/components/Progress";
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

function IntakeHeader({ reply }: { reply: SessionReply }) {
  const missingKeys = reply.providers_missing.length > 0;
  return (
    <header className="flex w-full flex-col items-center gap-5 border-b border-ink/15 pb-5">
      <div className="flex items-center gap-3">
        <span className="h-3.5 w-3.5 rounded-full bg-cobalt ring-4 ring-cobalt/10" aria-hidden="true" />
        <span className="text-xl font-extrabold tracking-tight text-ink">குரல் OPD</span>
      </div>

      {missingKeys ? (
        <div role="status" data-testid="missing-keys-banner" className="w-full rounded-2xl border-2 border-ink bg-amberpulse/40 px-5 py-4 text-center text-ink">
          <p className="text-xl font-bold">குரல் சாவிகள் அமைக்கப்படவில்லை · Voice keys not set</p>
          <p className="mt-1 text-sm font-medium text-ink/90">Missing: {reply.providers_missing.join(", ")}</p>
        </div>
      ) : null}

      {reply.state.phase === "INTAKE" ? (
        <Progress current={reply.state.follow_ups_asked} total={reply.state.max_follow_ups} />
      ) : null}
    </header>
  );
}

export function IntakeScreen({ reply, kiosk }: IntakeScreenProps) {
  const missingKeys = reply.providers_missing.length > 0;
  const visualState = micVisualState(missingKeys, kiosk.recorderState, kiosk.speaking);

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-between gap-8 px-6 py-8 sm:py-12">
      <IntakeHeader reply={reply} />

      <div className="flex w-full flex-1 flex-col items-center justify-center gap-8 py-6">
        <Captions text={reply.reply.text} heardText={reply.heard_text} lang={reply.reply.lang} />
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

      <footer className="pb-4 pt-2">
        <MicButton visualState={visualState} level={kiosk.level} disabled={missingKeys} onPress={kiosk.pressMic} />
      </footer>
    </main>
  );
}

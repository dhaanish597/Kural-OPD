"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Captions } from "@/components/Captions";
import { KeyBanner } from "@/components/KeyBanner";
import { KioskAlerts } from "@/components/KioskAlerts";
import { DoneScreen, HandoffScreen, RedFlagScreen } from "@/components/KioskTerminalScreens";
import { MicButton, MicVisualState } from "@/components/MicButton";
import { Progress } from "@/components/Progress";
import { sendTimeout, sendTurn, SessionReply, startSession } from "@/lib/api";
import type { BannerState } from "@/lib/serverHealth";
import { useRecorder } from "@/lib/useRecorder";

const IDLE_REPLAY_MS = 6000;
const IDLE_FINAL_MS = 15000;
const SLOW_NOTICE_MS = 3000;
const RETRY_NOTICE_MS = 25000;

interface KioskClientProps {
  banner: BannerState;
}

export function KioskClient({ banner }: KioskClientProps) {
  const [reply, setReply] = useState<SessionReply | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [needsAudioTap, setNeedsAudioTap] = useState(false);
  const [slowNotice, setSlowNotice] = useState<"none" | "wait" | "retry">("none");
  const [replayedOnce, setReplayedOnce] = useState(false);
  const [turnError, setTurnError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastBlobRef = useRef<Blob | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const slowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearIdleTimer = useCallback(() => {
    if (idleTimerRef.current !== null) {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  }, []);

  const clearSlowTimers = useCallback(() => {
    if (slowTimerRef.current !== null) {
      clearTimeout(slowTimerRef.current);
      slowTimerRef.current = null;
    }
    if (retryTimerRef.current !== null) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    setSlowNotice("none");
  }, []);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setSpeaking(false);
  }, []);

  const playReplyAudio = useCallback(
    (data: SessionReply) => {
      stopAudio();
      setNeedsAudioTap(false);
      if (!data.reply.audio_b64) return;
      const audio = new Audio(`data:${data.reply.audio_mime};base64,${data.reply.audio_b64}`);
      audioRef.current = audio;
      const onDone = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
          setSpeaking(false);
        }
      };
      audio.onended = onDone;
      audio.onerror = onDone;
      setSpeaking(true);
      audio.play().catch(() => {
        if (audioRef.current === audio) {
          setSpeaking(false);
          setNeedsAudioTap(true);
        }
      });
    },
    [stopAudio],
  );

  const initSession = useCallback(async () => {
    clearIdleTimer();
    clearSlowTimers();
    stopAudio();
    setBootError(null);
    setTurnError(null);
    setReplayedOnce(false);
    lastBlobRef.current = null;
    try {
      const data = await startSession("web");
      setReply(data);
      playReplyAudio(data);
    } catch {
      setBootError("இணைப்பு கிடைக்கல. மீண்டும் முயற்சிக்கவும். / Could not reach Kural API.");
    }
  }, [clearIdleTimer, clearSlowTimers, playReplyAudio, stopAudio]);

  const submitBlob = useCallback(
    async (blob: Blob) => {
      if (!reply) return;
      lastBlobRef.current = blob;
      clearIdleTimer();
      clearSlowTimers();
      setTurnError(null);
      setReplayedOnce(false);

      const controller = new AbortController();
      abortRef.current = controller;
      slowTimerRef.current = setTimeout(() => setSlowNotice("wait"), SLOW_NOTICE_MS);
      retryTimerRef.current = setTimeout(() => setSlowNotice("retry"), RETRY_NOTICE_MS);

      try {
        const next = await sendTurn(reply.session_id, blob, controller.signal);
        clearSlowTimers();
        setReply(next);
        recorder.setSending(false);
        playReplyAudio(next);
      } catch (err) {
        clearSlowTimers();
        if ((err as Error).name !== "AbortError") {
          setTurnError("பதில் வரவில்லை. மீண்டும் தட்டுங்க. / Could not send audio. Try again.");
          recorder.setSending(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clearIdleTimer, clearSlowTimers, playReplyAudio, reply],
  );

  const recorder = useRecorder({
    silenceMs: 1500,
    maxMs: 90000,
    onBlob: (blob) => void submitBlob(blob),
  });

  useEffect(() => {
    void initSession();
    return () => {
      clearIdleTimer();
      clearSlowTimers();
      stopAudio();
      abortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    clearIdleTimer();
    if (!reply || reply.state.done || reply.providers_missing.length > 0) return;
    if (speaking || recorder.state !== "idle") return;

    const waitMs = replayedOnce ? IDLE_FINAL_MS : IDLE_REPLAY_MS;
    const stage: "replay" | "final" = replayedOnce ? "final" : "replay";
    idleTimerRef.current = setTimeout(async () => {
      try {
        const next = await sendTimeout(reply.session_id, stage);
        setReplayedOnce(true);
        setReply(next);
        playReplyAudio(next);
      } catch {
        // Ignore transient timeout error
      }
    }, waitMs);

    return () => clearIdleTimer();
  }, [clearIdleTimer, playReplyAudio, recorder.state, replayedOnce, reply, speaking]);

  const handleMicPress = () => {
    clearIdleTimer();
    setTurnError(null);
    setNeedsAudioTap(false);
    if (speaking) {
      stopAudio();
      void recorder.start();
      return;
    }
    if (recorder.state === "recording") {
      recorder.stop();
      return;
    }
    if (recorder.state === "idle" || recorder.state === "denied") {
      void recorder.start();
    }
  };

  const handleRetrySlow = () => {
    abortRef.current?.abort();
    clearSlowTimers();
    if (lastBlobRef.current) {
      void submitBlob(lastBlobRef.current);
    } else {
      recorder.setSending(false);
    }
  };

  if (bootError) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-6 px-6 text-center">
        <p className="text-[28px] font-bold text-ink">{bootError}</p>
        <button type="button" onClick={() => void initSession()} className="rounded-full border-4 border-ink bg-cobalt px-8 py-4 text-xl font-bold text-white">
          மீண்டும் முயற்சி · Try again
        </button>
      </main>
    );
  }

  if (!reply) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-4 px-6 text-center">
        <KeyBanner state={banner} />
        <span aria-hidden="true" className="h-14 w-14 animate-spin rounded-full border-4 border-cobalt border-t-transparent motion-reduce:animate-none" />
        <p className="text-[28px] font-bold text-ink">குரல் தயாராகுது... · Starting Kural</p>
      </main>
    );
  }

  if (reply.state.red_flag || reply.state.phase === "ESCALATED") {
    return <RedFlagScreen reply={reply} onReset={() => void initSession()} />;
  }
  if (reply.state.phase === "DONE") {
    return <DoneScreen reply={reply} onReset={() => void initSession()} />;
  }
  if (reply.state.phase === "HANDOFF") {
    return <HandoffScreen reply={reply} onReset={() => void initSession()} />;
  }

  const missingKeys = reply.providers_missing.length > 0;
  const visualState: MicVisualState = missingKeys
    ? "disabled"
    : recorder.state === "sending" || recorder.state === "requesting"
      ? "thinking"
      : recorder.state === "recording"
        ? "recording"
        : speaking
          ? "speaking"
          : "idle";

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-between gap-8 px-6 py-8 sm:py-12">
      <header className="flex w-full flex-col items-center gap-4">
        <div className="flex items-center gap-3">
          <span className="h-3.5 w-3.5 rounded-full bg-cobalt" aria-hidden="true" />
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

      <div className="flex w-full flex-1 flex-col items-center justify-center gap-6">
        <Captions text={reply.reply.text} heardText={reply.heard_text} lang={reply.reply.lang} />
        <KioskAlerts
          needsAudioTap={needsAudioTap}
          onUnlockAudio={() => {
            if (audioRef.current) {
              setNeedsAudioTap(false);
              setSpeaking(true);
              audioRef.current.play().catch(() => setSpeaking(false));
            }
          }}
          slowNotice={slowNotice}
          onRetrySlow={handleRetrySlow}
          turnError={turnError}
          micDenied={recorder.state === "denied"}
          onRetryMic={() => void recorder.start()}
        />
      </div>

      <footer className="pb-4 pt-2">
        <MicButton visualState={visualState} level={recorder.level} disabled={missingKeys} onPress={handleMicPress} />
      </footer>
    </main>
  );
}

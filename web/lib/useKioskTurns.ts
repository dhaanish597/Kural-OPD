"use client";

import { MutableRefObject, useCallback, useEffect, useRef, useState } from "react";
import { sendTurn, SessionReply, startSession } from "@/lib/api";
import type { KioskAudio } from "@/lib/useKioskAudio";
import type { SlowNoticeControls } from "@/lib/useSlowNotice";
import type { TimeoutHandle } from "@/lib/useTimeoutRef";
import { RecordedTurn, turnFor } from "@/lib/turnId";

const BOOT_ERROR = "இணைப்பு கிடைக்கல. மீண்டும் முயற்சிக்கவும். / Could not reach Kural API.";
const TURN_ERROR = "பதில் வரவில்லை. மீண்டும் தட்டுங்க. / Could not send audio. Try again.";

export interface ReplyState {
  reply: SessionReply | null;
  setReply: (reply: SessionReply) => void;
  bootError: string | null;
  setBootError: (error: string | null) => void;
  turnError: string | null;
  setTurnError: (error: string | null) => void;
  replayedOnce: boolean;
  setReplayedOnce: (value: boolean) => void;
  lastTurnRef: MutableRefObject<RecordedTurn | null>;
  abortRef: MutableRefObject<AbortController | null>;
}

export interface TurnDeps {
  audio: KioskAudio;
  slow: SlowNoticeControls;
  idle: TimeoutHandle;
  state: ReplyState;
  setSending: (sending: boolean) => void;
}

/** All kiosk conversation state in one place, so the action hooks can share it. */
export function useReplyState(): ReplyState {
  const [reply, setReply] = useState<SessionReply | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [turnError, setTurnError] = useState<string | null>(null);
  const [replayedOnce, setReplayedOnce] = useState(false);
  const lastTurnRef = useRef<RecordedTurn | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  return {
    reply, setReply, bootError, setBootError, turnError, setTurnError,
    replayedOnce, setReplayedOnce, lastTurnRef, abortRef,
  };
}

/** Starts a session on mount and returns the function that restarts it. */
export function useSessionStart({ audio, slow, idle, state }: TurnDeps): () => Promise<void> {
  const { stopAudio, playReplyAudio } = audio;
  const { clear: clearSlow } = slow;
  const { setReply, setBootError, setTurnError, setReplayedOnce, lastTurnRef, abortRef } = state;

  const initSession = useCallback(async () => {
    idle.clear();
    clearSlow();
    stopAudio();
    setBootError(null);
    setTurnError(null);
    setReplayedOnce(false);
    lastTurnRef.current = null;
    try {
      const data = await startSession("web");
      setReply(data);
      playReplyAudio(data);
    } catch {
      setBootError(BOOT_ERROR);
    }
  }, [
    clearSlow, idle, lastTurnRef, playReplyAudio, setBootError, setReplayedOnce, setReply,
    setTurnError, stopAudio,
  ]);

  useEffect(() => {
    void initSession();
    return () => {
      idle.clear();
      clearSlow();
      stopAudio();
      abortRef.current?.abort();
    };
    // Mount only: restarting is explicit through the returned function.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return initSession;
}

/** Sends one recorded answer and plays Kural's reply, with slow and error notices. */
export function useTurnSubmit(deps: TurnDeps): (blob: Blob) => Promise<void> {
  const { audio, slow, idle, state, setSending } = deps;
  const { playReplyAudio } = audio;
  const { start: startSlow, clear: clearSlow } = slow;
  const { reply, setReply, setTurnError, setReplayedOnce, lastTurnRef, abortRef } = state;

  return useCallback(
    async (blob: Blob) => {
      if (!reply) return;
      const turn = turnFor(lastTurnRef.current, blob);
      lastTurnRef.current = turn;
      idle.clear();
      clearSlow();
      setTurnError(null);
      setReplayedOnce(false);
      const controller = new AbortController();
      abortRef.current = controller;
      startSlow();
      try {
        const next = await sendTurn(reply.session_id, blob, controller.signal, turn.id);
        clearSlow();
        setReply(next);
        setSending(false);
        playReplyAudio(next);
      } catch (err) {
        clearSlow();
        if ((err as Error).name === "AbortError") return;
        setTurnError(TURN_ERROR);
        setSending(false);
      }
    },
    [
      abortRef, clearSlow, idle, lastTurnRef, playReplyAudio, reply, setReplayedOnce, setReply,
      setSending, setTurnError, startSlow,
    ],
  );
}

/** Accepts the reply to an idle timeout: marks the replay as used and speaks it. */
export function useTimeoutReply({ audio, state }: Pick<TurnDeps, "audio" | "state">): (next: SessionReply) => void {
  const { playReplyAudio } = audio;
  const { setReplayedOnce, setReply } = state;
  return useCallback(
    (next: SessionReply) => {
      setReplayedOnce(true);
      setReply(next);
      playReplyAudio(next);
    },
    [playReplyAudio, setReplayedOnce, setReply],
  );
}

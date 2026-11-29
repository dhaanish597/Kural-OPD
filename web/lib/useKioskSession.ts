"use client";

import { useRef } from "react";
import type { SessionReply } from "@/lib/api";
import { useIdleTimeout } from "@/lib/useIdleTimeout";
import { KioskAudio, useKioskAudio } from "@/lib/useKioskAudio";
import {
  ReplyState,
  useReplyState,
  useSessionStart,
  useTimeoutReply,
  useTurnSubmit,
} from "@/lib/useKioskTurns";
import { RecorderState, useRecorder, UseRecorderResult } from "@/lib/useRecorder";
import { SlowNotice, SlowNoticeControls, useSlowNotice } from "@/lib/useSlowNotice";
import { TimeoutHandle, useTimeoutRef } from "@/lib/useTimeoutRef";

/** Quiet time after speech before the answer is sent. Plan said 1500; cut for speed (DECISIONS 17). */
export const KIOSK_SILENCE_MS = 1100;

export interface KioskSession {
  reply: SessionReply | null;
  bootError: string | null;
  turnError: string | null;
  slowNotice: SlowNotice;
  speaking: boolean;
  needsAudioTap: boolean;
  recorderState: RecorderState;
  level: number;
  restart: () => void;
  pressMic: () => void;
  retrySlow: () => void;
  retryMic: () => void;
  unlockAudio: () => void;
}

/** The whole kiosk conversation loop: session, recorder, replies, idle and slow timers. */
export function useKioskSession(): KioskSession {
  const audio = useKioskAudio();
  const slow = useSlowNotice();
  const idle = useTimeoutRef();
  const state = useReplyState();
  const submitRef = useRef<(blob: Blob) => void>(() => undefined);
  const recorder = useRecorder({
    silenceMs: KIOSK_SILENCE_MS,
    maxMs: 90000,
    onBlob: (blob) => submitRef.current(blob),
  });
  const deps = { audio, slow, idle, state, setSending: recorder.setSending };
  const initSession = useSessionStart(deps);
  const submitBlob = useTurnSubmit(deps);
  submitRef.current = (blob) => void submitBlob(blob);

  const onTimeoutReply = useTimeoutReply(deps);
  useIdleTimeout({
    timer: idle,
    reply: state.reply,
    busy: audio.speaking || recorder.state !== "idle",
    replayedOnce: state.replayedOnce,
    onReply: onTimeoutReply,
  });

  return {
    reply: state.reply, bootError: state.bootError, turnError: state.turnError,
    slowNotice: slow.slowNotice, speaking: audio.speaking, needsAudioTap: audio.needsAudioTap,
    recorderState: recorder.state, level: recorder.level, unlockAudio: audio.unlockAudio,
    restart: () => void initSession(),
    retryMic: () => void recorder.start(),
    ...kioskControls({ audio, slow, idle, state, recorder, submitBlob }),
  };
}

interface ControlDeps {
  audio: KioskAudio;
  slow: SlowNoticeControls;
  idle: TimeoutHandle;
  state: ReplyState;
  recorder: UseRecorderResult;
  submitBlob: (blob: Blob) => Promise<void>;
}

function kioskControls(d: ControlDeps): Pick<KioskSession, "pressMic" | "retrySlow"> {
  const pressMic = () => {
    d.idle.clear();
    d.state.setTurnError(null);
    d.audio.dismissAudioTap();
    if (d.audio.speaking) {
      d.audio.stopAudio();
      void d.recorder.start();
      return;
    }
    if (d.recorder.state === "recording") {
      d.recorder.stop();
      return;
    }
    if (d.recorder.state === "idle" || d.recorder.state === "denied") void d.recorder.start();
  };
  const retrySlow = () => {
    d.state.abortRef.current?.abort();
    d.slow.clear();
    const last = d.state.lastTurnRef.current;
    if (last) void d.submitBlob(last.blob);
    else d.recorder.setSending(false);
  };
  return { pressMic, retrySlow };
}

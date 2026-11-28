"use client";

import { useEffect } from "react";
import { sendTimeout, SessionReply } from "@/lib/api";
import type { TimeoutHandle } from "@/lib/useTimeoutRef";

const IDLE_REPLAY_MS = 6000;
const IDLE_FINAL_MS = 15000;

interface IdleTimeoutParams {
  timer: TimeoutHandle;
  reply: SessionReply | null;
  busy: boolean;
  replayedOnce: boolean;
  onReply: (next: SessionReply) => void;
}

/** Replays the question after 6 s of silence, then asks the server to hand off after 15 s more. */
export function useIdleTimeout({ timer, reply, busy, replayedOnce, onReply }: IdleTimeoutParams): void {
  useEffect(() => {
    timer.clear();
    if (!reply || reply.state.done || reply.providers_missing.length > 0) return;
    if (busy) return;

    const stage: "replay" | "final" = replayedOnce ? "final" : "replay";
    const fire = async () => {
      try {
        onReply(await sendTimeout(reply.session_id, stage));
      } catch {
        // A failed timeout call is transient: the patient can still tap the mic, and the
        // next reply re-arms this timer.
      }
    };
    timer.schedule(() => void fire(), replayedOnce ? IDLE_FINAL_MS : IDLE_REPLAY_MS);

    return () => timer.clear();
  }, [busy, onReply, replayedOnce, reply, timer]);
}

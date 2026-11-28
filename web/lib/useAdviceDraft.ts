"use client";

import { useState } from "react";
import {
  AdviceDraft,
  AdviceSendResult,
  draftAdviceAudio,
  draftAdviceText,
  sendAdvice,
} from "@/lib/staffApi";
import { useBusyTask } from "@/lib/useBusyTask";
import { useRecorder } from "@/lib/useRecorder";

const AUDIO_ERROR = "Could not transcribe advice audio.";
const DRAFT_ERROR = "Could not draft Tamil advice.";
const SEND_ERROR = "Blocked or failed to send advice. Check drug names and doses.";

export interface AdviceDraftOptions {
  encounterId: string;
  pin: string;
  initialEn: string | null;
  initialTa: string | null;
  initialCode: string | null;
}

export interface AdviceDraftState {
  adviceEn: string;
  setAdviceEn: (value: string) => void;
  draft: AdviceDraft | null;
  editedTa: string;
  setEditedTa: (value: string) => void;
  sent: AdviceSendResult | null;
  busy: boolean;
  error: string | null;
  isDictating: boolean;
  micDenied: boolean;
  toggleDictation: () => void;
  draftText: () => void;
  send: () => void;
}

function initialSent(code: string | null): AdviceSendResult | null {
  return code ? { advice_code: code, url: `/a/${code}` } : null;
}

/** Doctor advice flow: dictate or type English, review the Tamil draft, then send. */
export function useAdviceDraft(opts: AdviceDraftOptions): AdviceDraftState {
  const { encounterId, pin } = opts;
  const [adviceEn, setAdviceEn] = useState(opts.initialEn || "");
  // A reload never restores a sendable draft: the back-translation is not stored, so the
  // doctor must draft again before sending. Already-sent advice still shows via `sent`.
  const [draft, setDraft] = useState<AdviceDraft | null>(null);
  const [editedTa, setEditedTa] = useState("");
  const [sent, setSent] = useState(() => initialSent(opts.initialCode));
  const { busy, error, run } = useBusyTask();

  const applyDraft = (res: AdviceDraft) => {
    setDraft(res);
    setEditedTa(res.advice_ta);
  };
  const recorder = useRecorder({
    silenceMs: 1800,
    maxMs: 60000,
    onBlob: (blob) => {
      const task = async () => {
        const res = await draftAdviceAudio(encounterId, blob, pin);
        setAdviceEn(res.advice_en);
        applyDraft(res);
      };
      void run(task, AUDIO_ERROR).then(() => recorder.setSending(false));
    },
  });

  const isDictating = recorder.state === "recording";
  return {
    adviceEn, setAdviceEn, draft, editedTa, setEditedTa, sent, busy, error, isDictating,
    micDenied: recorder.state === "denied",
    toggleDictation: () => (isDictating ? recorder.stop() : void recorder.start()),
    draftText: () => {
      if (!adviceEn.trim()) return;
      void run(async () => applyDraft(await draftAdviceText(encounterId, adviceEn, pin)), DRAFT_ERROR);
    },
    send: () => void run(async () => setSent(await sendAdvice(encounterId, editedTa, pin)), SEND_ERROR),
  };
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ApiError } from "@/lib/api";
import {
  AdviceDraft,
  AdviceSendResult,
  draftAdviceAudio,
  draftAdviceText,
  sendAdvice,
} from "@/lib/staffApi";
import { useRecorder } from "@/lib/useRecorder";

interface AdvicePanelProps {
  encounterId: string;
  pin: string;
  initialEn: string | null;
  initialTa: string | null;
  initialCode: string | null;
}

export function AdvicePanel({
  encounterId,
  pin,
  initialEn,
  initialTa,
  initialCode,
}: AdvicePanelProps) {
  const [adviceEn, setAdviceEn] = useState(initialEn || "");
  const [draft, setDraft] = useState<AdviceDraft | null>(
    initialTa
      ? {
          advice_en: initialEn || "",
          advice_ta: initialTa,
          back_translation_en: "",
          safety_issues: [],
          can_send: true,
        }
      : null,
  );
  const [editedTa, setEditedTa] = useState(initialTa || "");
  const [sent, setSent] = useState<AdviceSendResult | null>(
    initialCode ? { advice_code: initialCode, url: `/a/${initialCode}` } : null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recorder = useRecorder({
    silenceMs: 1800,
    maxMs: 60000,
    onBlob: async (blob) => {
      setBusy(true);
      setError(null);
      try {
        const res = await draftAdviceAudio(encounterId, blob, pin);
        setAdviceEn(res.advice_en);
        setDraft(res);
        setEditedTa(res.advice_ta);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Could not transcribe advice audio.");
      } finally {
        setBusy(false);
        recorder.setSending(false);
      }
    },
  });

  const handleDraft = async () => {
    if (!adviceEn.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await draftAdviceText(encounterId, adviceEn, pin);
      setDraft(res);
      setEditedTa(res.advice_ta);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not draft Tamil advice.");
    } finally {
      setBusy(false);
    }
  };

  const handleSend = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await sendAdvice(encounterId, editedTa, pin);
      setSent(res);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Blocked or failed to send advice. Check drug names and doses.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-label="Tamil advice voice note"
      className="space-y-5 rounded-2xl border-2 border-ink bg-white p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-extrabold text-ink">Tamil Advice Voice Note</h2>
        <button
          type="button"
          onClick={() => (recorder.state === "recording" ? recorder.stop() : void recorder.start())}
          className={`rounded-full border-2 border-ink px-4 py-2 text-sm font-bold ${
            recorder.state === "recording" ? "bg-amberpulse text-ink" : "bg-lavender text-ink"
          }`}
        >
          {recorder.state === "recording" ? "Stop Dictation" : "Dictate English"}
        </button>
      </div>

      <div className="space-y-2">
        <label htmlFor="advice-en" className="block text-sm font-bold uppercase text-ink/75">
          Doctor Advice (English)
        </label>
        <textarea
          id="advice-en"
          rows={3}
          value={adviceEn}
          onChange={(e) => setAdviceEn(e.target.value)}
          placeholder="e.g. Paracetamol 650 thrice daily after food for 3 days. Drink plenty of water."
          className="w-full rounded-xl border-2 border-ink p-3 text-lg"
        />
        <button
          type="button"
          disabled={busy || !adviceEn.trim()}
          onClick={() => void handleDraft()}
          className="rounded-full border-2 border-ink bg-cobalt px-6 py-2.5 text-base font-bold text-white disabled:opacity-50"
        >
          {busy ? "Working..." : "Draft Tamil & Back-Translation"}
        </button>
      </div>

      {error ? (
        <p role="alert" data-testid="advice-error" className="rounded-xl border-2 border-[#B91C1C] bg-[#B91C1C]/10 p-3 text-base font-bold text-[#B91C1C]">
          {error}
        </p>
      ) : null}

      {draft ? (
        <div className="space-y-4 rounded-xl border-2 border-ink/30 bg-paper p-4">
          <div className="space-y-1">
            <label htmlFor="advice-ta" className="block text-sm font-bold uppercase text-ink/75">
              Tamil Draft (editable, drug names stay in English)
            </label>
            <textarea
              id="advice-ta"
              rows={3}
              value={editedTa}
              onChange={(e) => setEditedTa(e.target.value)}
              className="w-full rounded-xl border-2 border-ink bg-white p-3 text-xl font-semibold"
            />
          </div>

          {draft.back_translation_en ? (
            <div data-testid="back-translation" className="rounded-xl border border-ink/30 bg-lavender/45 p-3">
              <p className="text-xs font-extrabold uppercase text-ink/70">
                English Back-Translation (verify before sending)
              </p>
              <p className="mt-1 text-base font-semibold text-ink">{draft.back_translation_en}</p>
            </div>
          ) : null}

          {draft.safety_issues.length > 0 ? (
            <div role="alert" data-testid="safety-blocker" className="rounded-xl border-2 border-[#B91C1C] bg-[#B91C1C]/10 p-3 text-[#B91C1C]">
              <p className="font-extrabold">Send blocked: drug or number mismatch</p>
              <ul className="mt-1 list-disc pl-5 text-sm font-semibold">
                {draft.safety_issues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <button
            type="button"
            data-testid="send-advice-btn"
            disabled={busy || !editedTa.trim() || !draft.can_send}
            onClick={() => void handleSend()}
            className="rounded-full border-2 border-ink bg-ink px-6 py-3 text-base font-extrabold text-paper disabled:cursor-not-allowed disabled:opacity-40"
          >
            Send to Patient
          </button>
        </div>
      ) : null}

      {sent ? (
        <div
          data-testid="advice-sent-box"
          className="flex flex-wrap items-center gap-6 rounded-2xl border-2 border-cobalt bg-paper p-5"
        >
          <div className="rounded-xl bg-white p-3">
            <QRCodeSVG value={sent.url} size={128} />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-extrabold uppercase text-cobalt">Advice Voice Note Ready</p>
            <p className="text-lg font-bold text-ink">Code: {sent.advice_code}</p>
            <Link
              href={`/a/${sent.advice_code}`}
              className="inline-block rounded-full border-2 border-ink bg-cobalt px-5 py-2 text-base font-bold text-white"
            >
              Open Patient Page (/a/{sent.advice_code})
            </Link>
          </div>
        </div>
      ) : null}
    </section>
  );
}

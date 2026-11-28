"use client";

import { FOCUS_RING } from "@/components/ui/focus";
import { SendGate, sendGate } from "@/lib/adviceGate";
import type { AdviceDraft } from "@/lib/staffApi";
import type { AdviceDraftState } from "@/lib/useAdviceDraft";

interface AdviceReviewProps {
  advice: AdviceDraftState;
  draft: AdviceDraft;
}

function SafetyBlocker({ issues }: { issues: string[] }) {
  if (issues.length === 0) return null;
  return (
    <div role="alert" data-testid="safety-blocker" className="rounded-xl border-2 border-[#B91C1C] bg-[#B91C1C]/10 p-3 text-[#B91C1C]">
      <p className="font-extrabold">Send blocked: drug or number mismatch</p>
      <ul className="mt-1 list-disc pl-5 text-sm font-semibold">
        {issues.map((issue) => (
          <li key={issue}>{issue}</li>
        ))}
      </ul>
    </div>
  );
}

function BackTranslation({ text }: { text: string }) {
  if (!text) return null;
  return (
    <div data-testid="back-translation" className="rounded-xl border border-ink/30 bg-lavender/45 p-3">
      <p className="text-xs font-extrabold uppercase text-ink/70">
        English Back-Translation (verify before sending)
      </p>
      <p className="mt-1 text-base font-semibold text-ink">{text}</p>
    </div>
  );
}

function SendGateNote({ gate }: { gate: SendGate }) {
  if (gate.canSend && !gate.tamilEdited) return null;
  const text = gate.canSend
    ? "You edited the Tamil. The back-translation above is for the original draft; the server re-checks drugs and doses on send."
    : gate.reason;
  return (
    <p role="status" data-testid="send-gate-note" className="rounded-xl border border-ink/30 bg-amberpulse/30 p-3 text-sm font-semibold text-ink">
      {text}
    </p>
  );
}

export function AdviceReview({ advice, draft }: AdviceReviewProps) {
  const gate = sendGate(draft, advice.adviceEn, advice.editedTa);
  return (
    <div className="space-y-4 rounded-xl border-2 border-ink/30 bg-paper p-4">
      <div className="space-y-1">
        <label htmlFor="advice-ta" className="block text-sm font-bold uppercase text-ink/75">
          Tamil Draft (editable, drug names stay in English)
        </label>
        <textarea
          id="advice-ta"
          rows={3}
          value={advice.editedTa}
          onChange={(e) => advice.setEditedTa(e.target.value)}
          className={`w-full rounded-xl border-2 border-ink bg-white p-3 text-xl font-semibold ${FOCUS_RING}`}
        />
      </div>

      <BackTranslation text={draft.back_translation_en} />

      <SafetyBlocker issues={draft.safety_issues} />
      <SendGateNote gate={gate} />

      <button
        type="button"
        data-testid="send-advice-btn"
        disabled={advice.busy || !gate.canSend}
        onClick={advice.send}
        className={`rounded-full border-2 border-ink bg-ink px-6 py-3 text-base font-extrabold text-paper disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS_RING}`}
      >
        Send to Patient
      </button>
    </div>
  );
}

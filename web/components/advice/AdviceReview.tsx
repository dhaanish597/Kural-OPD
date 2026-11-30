"use client";

import { stageButton } from "@/components/ui/buttons";
import { STAGE_FIELD } from "@/components/ui/fields";
import { SendGate, sendGate } from "@/lib/adviceGate";
import type { AdviceDraft } from "@/lib/staffApi";
import type { AdviceDraftState } from "@/lib/useAdviceDraft";

interface AdviceReviewProps {
  advice: AdviceDraftState;
  draft: AdviceDraft;
}

function SafetyBlocker({ issues, edited }: { issues: string[]; edited: boolean }) {
  if (issues.length === 0) return null;
  const heading = edited
    ? "The draft had these issues. Your edit is checked again when you send."
    : "Send blocked: drug or number mismatch";
  return (
    <div role="alert" data-testid="safety-blocker" className="rounded-2xl border-l-[6px] border-alarm bg-cream px-4 py-3 text-pine">
      <p className="font-bold text-alarm">{heading}</p>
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
    <div data-testid="back-translation" className="rounded-2xl border border-cream/25 bg-cream/[0.06] p-4">
      <p className="text-sm font-bold text-haze">English back-translation. Check it matches what you meant.</p>
      <p className="mt-2 text-lg">{text}</p>
    </div>
  );
}

function SendGateNote({ gate }: { gate: SendGate }) {
  if (gate.canSend && !gate.tamilEdited) return null;
  const text = gate.canSend
    ? "You edited the Tamil. The back-translation above is for the original draft; the server re-checks drugs and doses on send."
    : gate.reason;
  return (
    <p role="status" data-testid="send-gate-note" className="rounded-2xl bg-butter px-4 py-3 text-sm font-semibold text-pine">
      {text}
    </p>
  );
}

export function AdviceReview({ advice, draft }: AdviceReviewProps) {
  const gate = sendGate(draft, advice.adviceEn, advice.editedTa);
  return (
    <div className="space-y-5 border-t border-cream/15 pt-6">
      <div className="space-y-2">
        <label htmlFor="advice-ta" className="block text-sm font-bold text-haze">
          Tamil draft (you can edit it; drug names stay in English)
        </label>
        <textarea
          id="advice-ta"
          lang="ta"
          rows={3}
          value={advice.editedTa}
          onChange={(e) => advice.setEditedTa(e.target.value)}
          className={`${STAGE_FIELD} font-tamil text-xl font-semibold`}
        />
      </div>

      <BackTranslation text={draft.back_translation_en} />
      <SafetyBlocker issues={draft.safety_issues} edited={gate.tamilEdited} />
      <SendGateNote gate={gate} />

      <button
        type="button"
        data-testid="send-advice-btn"
        disabled={advice.busy || !gate.canSend}
        onClick={advice.send}
        className={stageButton("primary", "md")}
      >
        Send to patient
      </button>
    </div>
  );
}

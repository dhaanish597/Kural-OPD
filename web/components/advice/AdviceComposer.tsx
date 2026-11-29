"use client";

import { stageButton } from "@/components/ui/buttons";
import { FOCUS_RING_STAGE } from "@/components/ui/focus";
import type { AdviceDraftState } from "@/lib/useAdviceDraft";

interface AdviceComposerProps {
  advice: AdviceDraftState;
}

/** Text field on the forest stage: cream paper, pine ink, coral focus ring. */
export const STAGE_FIELD = `w-full rounded-2xl border-0 bg-cream p-4 text-pine placeholder:text-moss ${FOCUS_RING_STAGE}`;

function DictateButton({ advice }: AdviceComposerProps) {
  return (
    <button
      type="button"
      onClick={advice.toggleDictation}
      aria-pressed={advice.isDictating}
      className={stageButton(advice.isDictating ? "primary" : "quiet", "md")}
    >
      <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${advice.isDictating ? "bg-alarm" : "bg-coral"}`} />
      {advice.isDictating ? "Stop dictation" : "Dictate in English"}
    </button>
  );
}

export function AdviceComposer({ advice }: AdviceComposerProps) {
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <h2 id="advice-title" className="font-serif text-[30px] font-semibold tracking-[-0.02em]">
            Tamil advice voice note
          </h2>
          <p className="mt-2 text-base text-haze">
            Write or dictate your advice in English. Kural drafts the Tamil and reads it back in English so you can
            check it before the patient hears it.
          </p>
        </div>
        <DictateButton advice={advice} />
      </div>
      {advice.micDenied ? (
        <p role="alert" data-testid="advice-mic-denied" className="rounded-2xl bg-butter px-4 py-3 text-base font-bold text-pine">
          Microphone access was denied. Allow the mic in your browser, or type the advice below.
        </p>
      ) : null}

      <div className="space-y-3">
        <label htmlFor="advice-en" className="block text-sm font-bold text-haze">
          Your advice in English
        </label>
        <textarea
          id="advice-en"
          rows={3}
          value={advice.adviceEn}
          onChange={(e) => advice.setAdviceEn(e.target.value)}
          placeholder="e.g. Paracetamol 650 thrice daily after food for 3 days. Drink plenty of water."
          className={`${STAGE_FIELD} text-lg`}
        />
        <button
          type="button"
          disabled={advice.busy || !advice.adviceEn.trim()}
          onClick={advice.draftText}
          className={stageButton("primary", "md")}
        >
          {advice.busy ? "Working..." : "Draft Tamil and back-translation"}
        </button>
      </div>
    </>
  );
}

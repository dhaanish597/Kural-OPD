"use client";

import { FOCUS_RING } from "@/components/ui/focus";
import type { AdviceDraftState } from "@/lib/useAdviceDraft";

interface AdviceComposerProps {
  advice: AdviceDraftState;
}

function DictateButton({ advice }: AdviceComposerProps) {
  return (
    <button
      type="button"
      onClick={advice.toggleDictation}
      className={`rounded-full border-2 border-ink px-4 py-2 text-sm font-bold ${FOCUS_RING} ${
        advice.isDictating ? "bg-amberpulse text-ink" : "bg-lavender text-ink"
      }`}
    >
      {advice.isDictating ? "Stop Dictation" : "Dictate English"}
    </button>
  );
}

export function AdviceComposer({ advice }: AdviceComposerProps) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl font-bold text-[#1A1A1A]">Tamil Advice Voice Note</h2>
        <DictateButton advice={advice} />
      </div>
      {advice.micDenied ? (
        <p role="alert" data-testid="advice-mic-denied" className="rounded-xl border-2 border-ink bg-amberpulse/40 p-3 text-base font-bold text-ink">
          Microphone access was denied. Allow the mic in your browser, or type the advice below.
        </p>
      ) : null}

      <div className="space-y-2">
        <label htmlFor="advice-en" className="block text-sm font-bold uppercase text-ink/75">
          Doctor Advice (English)
        </label>
        <textarea
          id="advice-en"
          rows={3}
          value={advice.adviceEn}
          onChange={(e) => advice.setAdviceEn(e.target.value)}
          placeholder="e.g. Paracetamol 650 thrice daily after food for 3 days. Drink plenty of water."
          className={`w-full rounded-md border border-[#777777] bg-white p-4 text-lg ${FOCUS_RING}`}
        />
        <button
          type="button"
          disabled={advice.busy || !advice.adviceEn.trim()}
          onClick={advice.draftText}
          className={`rounded-full bg-[#0041CA] px-6 py-3 text-base font-bold text-white disabled:opacity-50 ${FOCUS_RING}`}
        >
          {advice.busy ? "Working..." : "Draft Tamil & Back-Translation"}
        </button>
      </div>
    </>
  );
}

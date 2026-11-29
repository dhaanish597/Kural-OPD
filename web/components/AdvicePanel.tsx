"use client";

import { AdviceComposer } from "@/components/advice/AdviceComposer";
import { AdviceReview } from "@/components/advice/AdviceReview";
import { AdviceSentBox } from "@/components/advice/AdviceSentBox";
import { AdviceDraftOptions, useAdviceDraft } from "@/lib/useAdviceDraft";

type AdvicePanelProps = AdviceDraftOptions;

/**
 * The doctor's reply goes back to the patient's side of Kural, so it sits on the same forest stage as
 * the kiosk. Draft, check the back-translation, then send.
 */
export function AdvicePanel(props: AdvicePanelProps) {
  const advice = useAdviceDraft(props);

  return (
    <section aria-labelledby="advice-title" className="space-y-6 rounded-[2rem] bg-forest p-6 text-cream sm:p-10">
      <AdviceComposer advice={advice} />

      {advice.error ? (
        <p role="alert" data-testid="advice-error" className="rounded-2xl border-l-[6px] border-alarm bg-cream px-4 py-3 text-base font-bold text-alarm">
          {advice.error}
        </p>
      ) : null}

      {advice.draft ? <AdviceReview advice={advice} draft={advice.draft} /> : null}
      {advice.sent ? <AdviceSentBox sent={advice.sent} /> : null}
    </section>
  );
}

"use client";

import { AdviceComposer } from "@/components/advice/AdviceComposer";
import { AdviceReview } from "@/components/advice/AdviceReview";
import { AdviceSentBox } from "@/components/advice/AdviceSentBox";
import { AdviceDraftOptions, useAdviceDraft } from "@/lib/useAdviceDraft";

type AdvicePanelProps = AdviceDraftOptions;

export function AdvicePanel(props: AdvicePanelProps) {
  const advice = useAdviceDraft(props);

  return (
    <section
      aria-label="Tamil advice voice note"
      className="space-y-5 border-t-4 border-[#0041CA] bg-[#F0D7FF] p-5 sm:p-7"
    >
      <AdviceComposer advice={advice} />

      {advice.error ? (
        <p role="alert" data-testid="advice-error" className="rounded-xl border-2 border-[#B91C1C] bg-[#B91C1C]/10 p-3 text-base font-bold text-[#B91C1C]">
          {advice.error}
        </p>
      ) : null}

      {advice.draft ? <AdviceReview advice={advice} draft={advice.draft} /> : null}
      {advice.sent ? <AdviceSentBox sent={advice.sent} /> : null}
    </section>
  );
}

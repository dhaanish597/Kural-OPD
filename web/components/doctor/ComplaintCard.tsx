import { FactChip, FieldValue } from "@/components/doctor/FieldValue";
import { listField, scalarField } from "@/lib/cardFields";
import type { EncounterCard } from "@/lib/staffApi";

interface ComplaintCardProps {
  card: EncounterCard;
}

const LABEL = "text-sm font-bold text-moss";

export function ComplaintCard({ card }: ComplaintCardProps) {
  const { unclear } = card;
  const duration = card.duration_days ? `${card.duration_days} days` : null;

  return (
    <article className="min-w-0 space-y-6 rounded-3xl border border-rule bg-paper p-6 sm:p-8">
      <div className="space-y-2">
        <h2 className={LABEL}>Chief complaint</h2>
        <p className="break-words font-serif text-[32px] font-semibold leading-tight tracking-[-0.02em] sm:text-[36px]">
          <FieldValue display={scalarField(card.chief_complaint_en, "chief_complaint", unclear)} slot="chief_complaint" />
        </p>
        {card.chief_complaint_ta ? (
          <p lang="ta" className="font-tamil text-xl text-moss">
            {card.chief_complaint_ta}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-3">
        <FactChip label="Duration" display={scalarField(duration, "duration", unclear)} slot="duration" />
        <FactChip label="Severity" display={scalarField(card.severity, "severity", unclear)} slot="severity" />
      </div>
      {card.summary_en ? (
        <div className="space-y-2">
          <h3 className={LABEL}>Intake summary</h3>
          <p className="max-w-prose text-lg leading-relaxed">{card.summary_en}</p>
        </div>
      ) : null}
      <div className="space-y-2">
        <h3 className={LABEL}>Associated symptoms</h3>
        <p className="break-words text-lg font-semibold">
          <FieldValue
            display={listField(card.associated_symptoms_en, "associated_symptoms", unclear)}
            slot="associated_symptoms"
          />
        </p>
      </div>
    </article>
  );
}

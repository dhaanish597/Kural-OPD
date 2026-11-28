import { FactChip, FieldValue } from "@/components/doctor/FieldValue";
import { listField, scalarField } from "@/lib/cardFields";
import type { EncounterCard } from "@/lib/staffApi";

interface ComplaintCardProps {
  card: EncounterCard;
}

export function ComplaintCard({ card }: ComplaintCardProps) {
  const { unclear } = card;
  const duration = card.duration_days ? `${card.duration_days} days` : null;

  return (
    <div className="min-w-0 space-y-4 rounded-2xl border-2 border-ink bg-white p-5 sm:p-6">
      <h2 className="text-sm font-extrabold uppercase tracking-wider text-cobalt">
        Chief Complaint &amp; History
      </h2>
      <p className="break-words text-2xl font-extrabold text-ink">
        <FieldValue
          display={scalarField(card.chief_complaint_en, "chief_complaint", unclear)}
          slot="chief_complaint"
        />
      </p>
      {card.chief_complaint_ta ? (
        <p className="text-lg font-semibold text-ink/80">{card.chief_complaint_ta}</p>
      ) : null}
      <div className="flex flex-wrap gap-3 text-base font-bold">
        <FactChip label="Duration" display={scalarField(duration, "duration", unclear)} slot="duration" />
        <FactChip label="Severity" display={scalarField(card.severity, "severity", unclear)} slot="severity" />
      </div>
      {card.summary_en ? (
        <p className="rounded-xl bg-paper p-3 text-base font-medium text-ink">{card.summary_en}</p>
      ) : null}
      <div>
        <p className="text-sm font-extrabold uppercase text-ink/70">Associated Symptoms</p>
        <p className="mt-1 break-words text-base font-semibold">
          <FieldValue
            display={listField(card.associated_symptoms_en, "associated_symptoms", unclear)}
            slot="associated_symptoms"
          />
        </p>
      </div>
    </div>
  );
}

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
    <div className="min-w-0 space-y-5 border-t-4 border-[#FFA946] bg-[#ffffff] p-5 sm:p-7">
      <h2 className="text-xs font-extrabold uppercase tracking-[0.15em] text-[#704000]">
        Chief Complaint &amp; History
      </h2>
      <p className="break-words text-3xl font-bold leading-tight text-[#1A1A1A]">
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
        <p className="border-l-2 border-[#FFA946] bg-[#F1F0EC] p-4 text-base font-medium leading-relaxed text-ink">{card.summary_en}</p>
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

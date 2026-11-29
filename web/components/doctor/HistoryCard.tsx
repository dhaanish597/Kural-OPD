import { FieldValue, UnclearChip } from "@/components/doctor/FieldValue";
import { humanizeCode } from "@/lib/labels";
import { listField, otherUnclearSlots } from "@/lib/cardFields";
import type { EncounterCard } from "@/lib/staffApi";

interface HistoryCardProps {
  card: EncounterCard;
}

function MedicationList({ card }: HistoryCardProps) {
  if (card.unclear.includes("medications")) return <UnclearChip slot="medications" />;
  if (card.medications.length === 0) {
    return <p className="mt-1 text-base font-semibold text-ink">None reported</p>;
  }
  return (
    <ul className="mt-2 space-y-2">
      {card.medications.map((m, idx) => (
        <li key={`${idx}-${m.name}`} className="flex flex-wrap items-center gap-2 text-lg font-bold">
          <span>{m.name}</span>
          {m.missed ? (
            <span className="rounded-full border border-ink bg-amberpulse px-3 py-0.5 text-xs font-extrabold uppercase text-ink">
              MISSED DOSE
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function OtherUnclear({ slots }: { slots: string[] }) {
  if (slots.length === 0) return null;
  return (
    <div data-testid="other-unclear" className="rounded-xl border-2 border-ink bg-amberpulse/40 p-3">
      <p className="text-xs font-extrabold uppercase text-ink">Unclear, ask patient:</p>
      <p className="mt-1 text-base font-bold text-ink">{slots.map(humanizeCode).join(", ")}</p>
    </div>
  );
}

export function HistoryCard({ card }: HistoryCardProps) {
  const { unclear } = card;
  return (
    <div className="min-w-0 space-y-5 border-t-4 border-[#0041CA] bg-[#ffffff] p-5 sm:p-7">
      <h2 className="text-xs font-extrabold uppercase tracking-[0.15em] text-[#0041CA]">
        Medications, Allergies &amp; Conditions
      </h2>
      <div>
        <p className="text-sm font-extrabold uppercase text-ink/70">Current Medications</p>
        <MedicationList card={card} />
      </div>
      <div>
        <p className="text-sm font-extrabold uppercase text-ink/70">Allergies</p>
        <p data-testid="allergies-value" className="mt-1 break-words text-lg font-bold">
          <FieldValue
            display={listField(card.allergies_en, "allergies", unclear)}
            slot="allergies"
            valueClassName="text-[#B91C1C]"
          />
        </p>
      </div>
      <div>
        <p className="text-sm font-extrabold uppercase text-ink/70">Chronic Conditions</p>
        <p className="mt-1 break-words text-lg font-semibold">
          <FieldValue
            display={listField(card.chronic_conditions_en, "chronic_conditions", unclear)}
            slot="chronic_conditions"
          />
        </p>
      </div>
      <OtherUnclear slots={otherUnclearSlots(unclear)} />
    </div>
  );
}

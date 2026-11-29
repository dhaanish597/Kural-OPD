import type { ReactNode } from "react";
import { FieldValue, UnclearChip } from "@/components/doctor/FieldValue";
import { humanizeCode } from "@/lib/labels";
import { listField, otherUnclearSlots } from "@/lib/cardFields";
import type { EncounterCard } from "@/lib/staffApi";

interface HistoryCardProps {
  card: EncounterCard;
}

function MedicationList({ card }: HistoryCardProps) {
  if (card.unclear.includes("medications")) return <UnclearChip slot="medications" />;
  if (card.medications.length === 0) return <p className="text-lg font-semibold">None reported</p>;
  return (
    <ul className="space-y-2">
      {card.medications.map((m, idx) => (
        <li key={`${idx}-${m.name}`} className="flex flex-wrap items-center gap-2 text-lg font-bold">
          <span>{m.name}</span>
          {m.missed ? (
            <span className="rounded-full border border-moss bg-butter px-2.5 py-0.5 text-sm font-bold">Missed dose</span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function OtherUnclear({ slots }: { slots: string[] }) {
  if (slots.length === 0) return null;
  return (
    <div data-testid="other-unclear" className="rounded-2xl border border-moss bg-butter px-4 py-3">
      <p className="text-sm font-bold">Unclear, ask patient:</p>
      <p className="mt-1 text-base font-bold">{slots.map(humanizeCode).join(", ")}</p>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5 border-b border-rule pb-4 last:border-b-0 last:pb-0">
      <dt className="text-sm font-bold text-moss">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function HistoryCard({ card }: HistoryCardProps) {
  const { unclear } = card;
  return (
    <aside aria-label="Medications, allergies and conditions" className="min-w-0 space-y-5 rounded-3xl border border-rule p-6 sm:p-8">
      <dl className="space-y-4">
        <Row label="Current medications">
          <MedicationList card={card} />
        </Row>
        <Row label="Allergies">
          <p data-testid="allergies-value" className="break-words text-lg font-bold">
            <FieldValue display={listField(card.allergies_en, "allergies", unclear)} slot="allergies" valueClassName="text-alarm" />
          </p>
        </Row>
        <Row label="Chronic conditions">
          <p className="break-words text-lg font-semibold">
            <FieldValue display={listField(card.chronic_conditions_en, "chronic_conditions", unclear)} slot="chronic_conditions" />
          </p>
        </Row>
      </dl>
      <OtherUnclear slots={otherUnclearSlots(unclear)} />
    </aside>
  );
}

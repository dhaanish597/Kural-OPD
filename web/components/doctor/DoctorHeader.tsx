import Link from "next/link";
import { FOCUS_RING } from "@/components/ui/focus";
import { StatusPill } from "@/components/ui/StatusPill";
import type { EncounterCard } from "@/lib/staffApi";

interface DoctorHeaderProps {
  card: EncounterCard;
}

function patientFacts(card: EncounterCard): string {
  const facts = [
    card.age ? `${card.age} years` : null,
    card.sex,
    card.pregnant ? "pregnant" : null,
  ].filter((fact): fact is string => Boolean(fact));
  return facts.length > 0 ? facts.join(", ") : "Age and sex not recorded";
}

export function DoctorHeader({ card }: DoctorHeaderProps) {
  return (
    <header className="space-y-5">
      <Link href="/nurse" className={`inline-flex items-center gap-2 rounded text-base font-bold text-clay hover:underline ${FOCUS_RING}`}>
        <span aria-hidden="true">←</span> Back to queue
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-6 border-b-2 border-pine pb-6">
        <div className="min-w-0">
          <h1 className="break-words font-serif text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[52px]">
            {card.name || "Unnamed patient"}
          </h1>
          <p className="mt-2 text-lg text-moss">{patientFacts(card)}</p>
        </div>
        <div className="flex items-center gap-4">
          <StatusPill status={card.status} testId="card-status" />
          {card.token_no ? (
            <p className="text-right leading-none">
              <span className="block text-sm font-bold text-moss">Token</span>
              <span className="font-serif text-[52px] font-semibold tracking-[-0.04em] text-clay">{card.token_no}</span>
            </p>
          ) : null}
        </div>
      </div>
    </header>
  );
}

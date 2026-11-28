import Link from "next/link";
import { FOCUS_RING } from "@/components/ui/focus";
import { statusLabel } from "@/lib/labels";
import type { EncounterCard } from "@/lib/staffApi";

interface DoctorHeaderProps {
  card: EncounterCard;
}

export function DoctorHeader({ card }: DoctorHeaderProps) {
  return (
    <header className="staff-header flex flex-wrap items-center justify-between gap-4 border-b-2 border-ink pb-4">
      <div className="min-w-0">
        <Link href="/nurse" className={`staff-brand ${FOCUS_RING}`}>
          <span className="staff-brand-dot" aria-hidden="true" /> CARE DESK <span className="staff-brand-divider">/</span> BACK TO QUEUE
        </Link>
        <h1 className="mt-1 break-words font-serif text-3xl font-bold text-[#1A1A1A] sm:text-4xl">
          {card.name || "Unnamed Patient"} {card.age ? `· ${card.age}y` : ""}{" "}
          {card.sex ? `· ${card.sex}` : ""}
        </h1>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {card.token_no ? (
          <span className="rounded-full bg-[#F0D7FF] px-4 py-2 text-lg font-bold text-[#0041CA]">
            Token #{card.token_no}
          </span>
        ) : null}
        <span
          data-testid="card-status"
          className="rounded-full border border-[#a9a9a5] bg-white px-4 py-2 text-sm font-bold"
        >
          {statusLabel(card.status)}
        </span>
      </div>
    </header>
  );
}

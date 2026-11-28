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
        <h1 className="mt-1 break-words text-3xl font-extrabold text-ink sm:text-4xl">
          {card.name || "Unnamed Patient"} {card.age ? `· ${card.age}y` : ""}{" "}
          {card.sex ? `· ${card.sex}` : ""}
        </h1>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {card.token_no ? (
          <span className="rounded-full border-2 border-ink bg-lavender px-4 py-1.5 text-xl font-black">
            Token #{card.token_no}
          </span>
        ) : null}
        <span
          data-testid="card-status"
          className="rounded-full border-2 border-ink bg-white px-4 py-1.5 text-sm font-extrabold"
        >
          {statusLabel(card.status)}
        </span>
      </div>
    </header>
  );
}

"use client";

import Link from "next/link";
import { FOCUS_RING } from "@/components/ui/focus";

interface NurseHeaderProps {
  soundOn: boolean;
  onToggleSound: () => void;
}

export function NurseHeader({ soundOn, onToggleSound }: NurseHeaderProps) {
  return (
    <header className="staff-header flex flex-wrap items-center justify-between gap-4 border-b-2 border-ink pb-5">
      <div>
        <Link href="/" className={`staff-brand ${FOCUS_RING}`}>
          <span className="staff-brand-dot" aria-hidden="true" /> KURAL <span className="staff-brand-divider">/</span> CARE DESK
        </Link>
        <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">Nurse Queue</h1>
        <p className="staff-subtitle">A clearer view of who needs care next.</p>
      </div>

      <button
        type="button"
        data-testid="sound-toggle"
        onClick={onToggleSound}
        aria-pressed={soundOn}
        className={`sound-toggle ${FOCUS_RING}`}
        data-sound-on={soundOn}
      >
        {soundOn ? "Sound ON (Beep Ready)" : "Enable Sound"}
      </button>
    </header>
  );
}

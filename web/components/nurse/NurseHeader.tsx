"use client";

import Link from "next/link";
import { FOCUS_RING } from "@/components/ui/focus";

interface NurseHeaderProps {
  soundOn: boolean;
  onToggleSound: () => void;
}

export function NurseHeader({ soundOn, onToggleSound }: NurseHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-ink pb-5">
      <div>
        <Link href="/" className={`text-sm font-bold uppercase tracking-wider text-cobalt ${FOCUS_RING}`}>
          Kural OPD
        </Link>
        <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">Nurse Queue</h1>
      </div>

      <button
        type="button"
        data-testid="sound-toggle"
        onClick={onToggleSound}
        className={`rounded-full border-2 border-ink px-5 py-2.5 text-lg font-extrabold ${FOCUS_RING} ${
          soundOn ? "bg-cobalt text-white" : "bg-amberpulse text-ink"
        }`}
      >
        {soundOn ? "Sound ON (Beep Ready)" : "Enable Sound"}
      </button>
    </header>
  );
}

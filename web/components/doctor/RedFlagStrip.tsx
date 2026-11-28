import { categoryLabel } from "@/lib/labels";
import type { EncounterCard } from "@/lib/staffApi";

interface RedFlagStripProps {
  redFlags: EncounterCard["red_flags"];
}

export function RedFlagStrip({ redFlags }: RedFlagStripProps) {
  if (redFlags.length === 0) return null;
  return (
    <section
      role="alert"
      data-testid="doctor-red-flag-strip"
      className="rounded-2xl border-4 border-ink bg-[#B91C1C] p-5 text-white"
    >
      <p className="text-sm font-extrabold uppercase tracking-wider text-amberpulse">
        RED FLAG DETECTED
      </p>
      <ul className="mt-2 space-y-1 break-words text-xl font-bold">
        {redFlags.map((rf, i) => (
          <li key={`${i}-${rf.category}`}>
            {categoryLabel(rf.category)}: &quot;{rf.utterance}&quot; (matched {rf.term})
          </li>
        ))}
      </ul>
    </section>
  );
}

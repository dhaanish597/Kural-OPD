import { categoryLabel } from "@/lib/labels";
import type { EncounterCard } from "@/lib/staffApi";

interface RedFlagStripProps {
  redFlags: EncounterCard["red_flags"];
}

/** Every red-flag match, with the patient's own words and the lexicon term that triggered it. */
export function RedFlagStrip({ redFlags }: RedFlagStripProps) {
  if (redFlags.length === 0) return null;
  return (
    <section role="alert" data-testid="doctor-red-flag-strip" className="rounded-2xl bg-alarm px-6 py-5 text-cream">
      <p className="flex items-center gap-2 text-lg font-bold">
        <span aria-hidden="true" className="grid h-6 w-6 place-items-center rounded-full bg-cream text-sm font-black text-alarm">
          !
        </span>
        Red flag detected
      </p>
      <ul className="mt-3 space-y-2 break-words">
        {redFlags.map((rf, i) => (
          <li key={`${i}-${rf.category}`} className="text-xl">
            <span className="font-bold">{categoryLabel(rf.category)}:</span> &quot;{rf.utterance}&quot;{" "}
            <span className="text-base opacity-90">(matched {rf.term})</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

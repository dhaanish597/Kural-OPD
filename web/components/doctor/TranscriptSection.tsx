import { roleLabel } from "@/lib/labels";
import type { EncounterCard } from "@/lib/staffApi";

interface TranscriptSectionProps {
  quotes: EncounterCard["quotes"];
  turns: EncounterCard["turns"];
}

function QuoteGrid({ quotes }: Pick<TranscriptSectionProps, "quotes">) {
  if (quotes.length === 0) return null;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {quotes.map((q, i) => (
        <blockquote key={`${i}-${q.en}`} className="border-l-4 border-coral pl-4">
          <p lang="ta" className="break-words font-tamil-serif text-xl font-semibold leading-relaxed">
            &quot;{q.ta}&quot;
          </p>
          <p className="mt-1 text-base text-moss">{q.en}</p>
        </blockquote>
      ))}
    </div>
  );
}

const SPEAKER_DOT: Record<string, string> = {
  patient: "bg-coral",
  kural: "bg-pine",
};

/** The patient's own words up top, then every turn with its original recording as evidence. */
export function TranscriptSection({ quotes, turns }: TranscriptSectionProps) {
  return (
    <section aria-labelledby="transcript-title" className="space-y-6">
      <h2 id="transcript-title" className="font-serif text-[28px] font-semibold tracking-[-0.02em]">
        The patient&apos;s words and original audio
      </h2>
      <QuoteGrid quotes={quotes} />
      {quotes.length === 0 && turns.length === 0 ? (
        <p className="text-lg text-moss">No recorded turns for this intake.</p>
      ) : null}
      {turns.length > 0 ? <TurnList turns={turns} /> : null}
    </section>
  );
}

function TurnList({ turns }: Pick<TranscriptSectionProps, "turns">) {
  return (
    <ol className="divide-y divide-rule rounded-3xl border border-rule bg-paper px-5">
      {turns.map((t) => (
        <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
          <div className="min-w-0 flex-1 basis-72 break-words">
            <span className="mr-3 inline-flex items-center gap-1.5 text-sm font-bold text-moss">
              <span aria-hidden="true" className={`h-2 w-2 rounded-full ${SPEAKER_DOT[t.role] ?? "bg-moss"}`} />
              {roleLabel(t.role)}
            </span>
            <span className="text-base">{t.text}</span>
          </div>
          {t.audio_id ? (
            <audio
              controls
              preload="none"
              src={`/api/audio/${t.audio_id}`}
              aria-label={`${roleLabel(t.role)} recording`}
              className="h-9 max-w-full"
            />
          ) : null}
        </li>
      ))}
    </ol>
  );
}

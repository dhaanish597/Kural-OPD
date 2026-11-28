import type { EncounterCard } from "@/lib/staffApi";

interface TranscriptSectionProps {
  quotes: EncounterCard["quotes"];
  turns: EncounterCard["turns"];
}

function QuoteGrid({ quotes }: Pick<TranscriptSectionProps, "quotes">) {
  if (quotes.length === 0) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {quotes.map((q, i) => (
        <blockquote key={`${i}-${q.en}`} className="border-l-2 border-[#FFA946] bg-[#F1F0EC] p-4">
          <p className="break-words text-lg font-bold text-ink">&quot;{q.ta}&quot;</p>
          <p className="mt-1 text-sm font-medium text-ink/75">{q.en}</p>
        </blockquote>
      ))}
    </div>
  );
}

export function TranscriptSection({ quotes, turns }: TranscriptSectionProps) {
  return (
    <section className="space-y-5 border-t border-[#c9c9c5] bg-[#ffffff] p-5 sm:p-7">
      <h2 className="font-serif text-2xl font-bold text-[#1A1A1A]">Patient Words &amp; Original Audio</h2>
      <QuoteGrid quotes={quotes} />
      <div className="space-y-2">
        {turns.map((t) => (
          <div
            key={t.id}
            className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d4d4d0] px-1 py-3"
          >
            <div className="min-w-0 break-words">
              <span className="mr-2 rounded bg-ink px-2 py-0.5 text-xs font-bold uppercase text-paper">
                {t.role}
              </span>
              <span className="text-base font-semibold text-ink">{t.text}</span>
            </div>
            {t.audio_id ? (
              <audio controls preload="none" src={`/api/audio/${t.audio_id}`} className="h-9 max-w-full" />
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}

"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { AdvicePanel } from "@/components/AdvicePanel";
import { ComplaintCard } from "@/components/doctor/ComplaintCard";
import { DoctorHeader } from "@/components/doctor/DoctorHeader";
import { HistoryCard } from "@/components/doctor/HistoryCard";
import { RedFlagStrip } from "@/components/doctor/RedFlagStrip";
import { TranscriptSection } from "@/components/doctor/TranscriptSection";
import { FOCUS_RING } from "@/components/ui/focus";
import { useEncounterCard } from "@/lib/useEncounterCard";

function CardError({ message }: { message: string }) {
  return (
    <main className="mx-auto max-w-3xl space-y-4 px-6 py-12">
      <p role="alert" className="text-2xl font-bold text-[#B91C1C]">
        {message}
      </p>
      <Link
        href="/nurse"
        className={`inline-block rounded-full border-2 border-ink bg-cobalt px-5 py-2 font-bold text-white ${FOCUS_RING}`}
      >
        Back to Nurse Queue
      </Link>
    </main>
  );
}

export default function DoctorCardPage() {
  const params = useParams<{ id: string }>();
  const { card, pin, error } = useEncounterCard(params?.id || "");

  if (error) return <CardError message={error} />;
  if (!card) {
    return (
      <main role="status" className="mx-auto max-w-3xl px-6 py-12 text-center text-2xl font-bold">
        Loading doctor card...
      </main>
    );
  }

  return (
    <main className="staff-page mx-auto min-h-screen max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <DoctorHeader card={card} />
      <RedFlagStrip redFlags={card.red_flags} />
      <div className="border-b border-[#c9c9c5] pb-3"><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#704000]">Intake / Clinical overview</p><p className="mt-1 text-sm text-[#4a4a4a]">Review patient-reported information and confirm unclear details.</p></div>
      <section aria-label="Clinical overview" className="grid gap-4 md:grid-cols-[1.15fr_0.85fr]">
        <ComplaintCard card={card} />
        <HistoryCard card={card} />
      </section>
      <TranscriptSection quotes={card.quotes} turns={card.turns} />
      <AdvicePanel
        encounterId={card.id}
        pin={pin}
        initialEn={card.advice_en}
        initialTa={card.advice_ta}
        initialCode={card.advice_code}
      />
    </main>
  );
}

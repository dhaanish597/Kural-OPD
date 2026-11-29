"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { AdvicePanel } from "@/components/AdvicePanel";
import { ComplaintCard } from "@/components/doctor/ComplaintCard";
import { DoctorHeader } from "@/components/doctor/DoctorHeader";
import { HistoryCard } from "@/components/doctor/HistoryCard";
import { RedFlagStrip } from "@/components/doctor/RedFlagStrip";
import { TranscriptSection } from "@/components/doctor/TranscriptSection";
import { staffButton } from "@/components/ui/buttons";
import { StaffShell } from "@/components/ui/StaffShell";
import { useEncounterCard } from "@/lib/useEncounterCard";

function CardError({ message }: { message: string }) {
  return (
    <StaffShell width="record">
      <div className="space-y-5 rounded-3xl border border-rule bg-paper p-8">
        <h1 className="font-serif text-3xl font-semibold">This card did not open</h1>
        <p role="alert" className="border-l-[6px] border-alarm pl-4 text-lg font-bold">
          {message}
        </p>
        <Link href="/nurse" className={staffButton("primary")}>
          Back to Nurse Queue
        </Link>
      </div>
    </StaffShell>
  );
}

function CardLoading() {
  return (
    <StaffShell width="record">
      <p role="status" className="py-16 text-center font-serif text-2xl text-moss">
        Loading doctor card...
      </p>
    </StaffShell>
  );
}

export default function DoctorCardPage() {
  const params = useParams<{ id: string }>();
  const { card, pin, error } = useEncounterCard(params?.id || "");

  if (error) return <CardError message={error} />;
  if (!card) return <CardLoading />;

  return (
    <StaffShell width="record">
      <DoctorHeader card={card} />
      <RedFlagStrip redFlags={card.red_flags} />
      <section aria-label="Clinical overview" className="grid gap-5 md:grid-cols-[1.25fr_0.75fr]">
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
    </StaffShell>
  );
}

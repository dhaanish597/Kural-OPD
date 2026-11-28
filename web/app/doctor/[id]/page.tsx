"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AdvicePanel } from "@/components/AdvicePanel";
import { ApiError } from "@/lib/api";
import { EncounterCard, fetchEncounterCard } from "@/lib/staffApi";

export default function DoctorCardPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id || "";
  const [card, setCard] = useState<EncounterCard | null>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const saved = typeof window !== "undefined" ? sessionStorage.getItem("kural_staff_pin") || "" : "";
    setPin(saved);
    if (!id) return;
    fetchEncounterCard(id, saved)
      .then(setCard)
      .catch((err) => {
        setError(
          err instanceof ApiError && err.status === 401
            ? "Staff PIN required. Unlock from the Nurse Queue first."
            : "Could not load encounter card.",
        );
      });
  }, [id]);

  if (error) {
    return (
      <main className="mx-auto max-w-3xl space-y-4 px-6 py-12">
        <p role="alert" className="text-2xl font-bold text-[#B91C1C]">
          {error}
        </p>
        <Link href="/nurse" className="inline-block rounded-full border-2 border-ink bg-cobalt px-5 py-2 font-bold text-white">
          Back to Nurse Queue
        </Link>
      </main>
    );
  }

  if (!card) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-12 text-center text-2xl font-bold">
        Loading doctor card...
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-5xl space-y-6 px-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-ink pb-4">
        <div>
          <Link href="/nurse" className="text-sm font-bold uppercase tracking-wider text-cobalt">
            Back to Nurse Queue
          </Link>
          <h1 className="mt-1 text-3xl font-extrabold text-ink sm:text-4xl">
            {card.name || "Unnamed Patient"} {card.age ? `· ${card.age}y` : ""}{" "}
            {card.sex ? `· ${card.sex}` : ""}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {card.token_no ? (
            <span className="rounded-full border-2 border-ink bg-lavender px-4 py-1.5 text-xl font-black">
              Token #{card.token_no}
            </span>
          ) : null}
          <span className="rounded-full border-2 border-ink bg-white px-4 py-1.5 text-sm font-extrabold">
            {card.status}
          </span>
        </div>
      </header>

      {card.red_flags.length > 0 ? (
        <section
          role="alert"
          data-testid="doctor-red-flag-strip"
          className="rounded-2xl border-4 border-ink bg-[#B91C1C] p-5 text-white"
        >
          <p className="text-sm font-extrabold uppercase tracking-wider text-amberpulse">
            RED FLAG DETECTED
          </p>
          <ul className="mt-2 space-y-1 text-xl font-bold">
            {card.red_flags.map((rf, i) => (
              <li key={i}>
                {rf.category}: &quot;{rf.utterance}&quot; (matched {rf.term})
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="grid gap-5 md:grid-cols-2">
        <div className="space-y-4 rounded-2xl border-2 border-ink bg-white p-6">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-cobalt">
            Chief Complaint &amp; History
          </h2>
          <p className="text-2xl font-extrabold text-ink">
            {card.chief_complaint_en || "Not captured"}
          </p>
          {card.chief_complaint_ta ? (
            <p className="text-lg font-semibold text-ink/80">{card.chief_complaint_ta}</p>
          ) : null}
          <div className="flex flex-wrap gap-3 text-base font-bold">
            <span className="rounded-lg border border-ink bg-paper px-3 py-1">
              Duration: {card.duration_days ? `${card.duration_days} days` : "unclear"}
            </span>
            <span className="rounded-lg border border-ink bg-paper px-3 py-1">
              Severity: {card.severity || "unclear"}
            </span>
          </div>
          {card.summary_en ? (
            <p className="rounded-xl bg-paper p-3 text-base font-medium text-ink">
              {card.summary_en}
            </p>
          ) : null}
          <div>
            <p className="text-sm font-extrabold uppercase text-ink/70">Associated Symptoms</p>
            <p className="mt-1 text-base font-semibold">
              {card.associated_symptoms_en.length > 0
                ? card.associated_symptoms_en.join(", ")
                : "None reported"}
            </p>
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border-2 border-ink bg-white p-6">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-cobalt">
            Medications, Allergies &amp; Conditions
          </h2>

          <div>
            <p className="text-sm font-extrabold uppercase text-ink/70">Current Medications</p>
            {card.medications.length === 0 ? (
              <p className="mt-1 text-base font-semibold">None reported</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {card.medications.map((m, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-lg font-bold">
                    <span>{m.name}</span>
                    {m.missed ? (
                      <span className="rounded-full border border-ink bg-amberpulse px-3 py-0.5 text-xs font-extrabold uppercase text-ink">
                        MISSED DOSE
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <p className="text-sm font-extrabold uppercase text-ink/70">Allergies</p>
            <p className="mt-1 text-lg font-bold text-[#B91C1C]">
              {card.allergies_en.length > 0 ? card.allergies_en.join(", ") : "None reported"}
            </p>
          </div>

          <div>
            <p className="text-sm font-extrabold uppercase text-ink/70">Chronic Conditions</p>
            <p className="mt-1 text-lg font-semibold">
              {card.chronic_conditions_en.length > 0
                ? card.chronic_conditions_en.join(", ")
                : "None reported"}
            </p>
          </div>

          {card.unclear.length > 0 ? (
            <div className="rounded-xl border-2 border-ink bg-amberpulse/40 p-3">
              <p className="text-xs font-extrabold uppercase text-ink">
                Unclear, ask patient:
              </p>
              <p className="mt-1 text-base font-bold text-ink">{card.unclear.join(", ")}</p>
            </div>
          ) : null}
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border-2 border-ink bg-white p-6">
        <h2 className="text-xl font-extrabold text-ink">Patient Words &amp; Original Audio</h2>
        {card.quotes.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {card.quotes.map((q, i) => (
              <blockquote key={i} className="rounded-xl border border-ink/25 bg-paper p-3">
                <p className="text-lg font-bold text-ink">&quot;{q.ta}&quot;</p>
                <p className="mt-1 text-sm font-medium text-ink/75">{q.en}</p>
              </blockquote>
            ))}
          </div>
        ) : null}
        <div className="space-y-2">
          {card.turns.map((t) => (
            <div
              key={t.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink/20 bg-paper/70 px-4 py-3"
            >
              <div>
                <span className="mr-2 rounded bg-ink px-2 py-0.5 text-xs font-bold uppercase text-paper">
                  {t.role}
                </span>
                <span className="text-base font-semibold text-ink">{t.text}</span>
              </div>
              {t.audio_id ? (
                <audio controls preload="none" src={`/api/audio/${t.audio_id}`} className="h-9" />
              ) : null}
            </div>
          ))}
        </div>
      </section>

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

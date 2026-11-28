import Link from "next/link";
import { KeyBanner } from "@/components/KeyBanner";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center gap-8 px-6 py-12">
      <header className="space-y-3">
        <span className="inline-block rounded-full border border-ink bg-lavender px-3 py-1 text-xs font-semibold uppercase tracking-wider text-ink">
          Tamil Nadu OPD Prototype
        </span>
        <h1 className="text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
          குரல் OPD · Kural OPD
        </h1>
        <p className="max-w-2xl text-lg text-ink/85">
          Voice-first Tamil and Tanglish outpatient intake. Patients speak in their own words,
          red flags alert the nurse immediately, and doctors get a structured English card with
          original audio and a Tamil advice voice note.
        </p>
      </header>

      <KeyBanner />

      <section aria-label="Workspace screens" className="grid gap-4 sm:grid-cols-3">
        <Link
          href="/kiosk"
          className="group rounded-2xl border-2 border-ink bg-cobalt p-6 text-white transition hover:translate-y-[-2px] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amberpulse"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
            Patient
          </p>
          <h2 className="mt-2 text-2xl font-bold">நோயாளி · Kiosk</h2>
          <p className="mt-2 text-sm text-white/90">
            One-button Tamil voice intake with read-back and token number.
          </p>
        </Link>

        <Link
          href="/nurse"
          className="group rounded-2xl border-2 border-ink bg-white p-6 text-ink transition hover:translate-y-[-2px] hover:bg-lavender/35 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-cobalt"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-cobalt">
            Staff
          </p>
          <h2 className="mt-2 text-2xl font-bold">Nurse Queue</h2>
          <p className="mt-2 text-sm text-ink/80">
            Live OPD queue with pinned red-flag alerts, beep control, and dismiss.
          </p>
        </Link>

        <Link
          href="/nurse"
          className="group rounded-2xl border-2 border-ink bg-white p-6 text-ink transition hover:translate-y-[-2px] hover:bg-lavender/35 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-cobalt"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-cobalt">
            Clinician
          </p>
          <h2 className="mt-2 text-2xl font-bold">Doctor Card</h2>
          <p className="mt-2 text-sm text-ink/80">
            Open any patient from the queue for the 10-second summary, audio, and Tamil advice.
          </p>
        </Link>
      </section>
    </main>
  );
}

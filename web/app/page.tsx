import Link from "next/link";
import { KeyBanner } from "@/components/KeyBanner";
import { fetchBannerState, internalApiUrl } from "@/lib/serverHealth";

export const dynamic = "force-dynamic";

interface ScreenCard {
  href: string;
  eyebrow: string;
  title: string;
  body: string;
  primary: boolean;
}

const SCREENS: readonly ScreenCard[] = [
  { href: "/kiosk", eyebrow: "Patient", title: "நோயாளி · Kiosk", body: "One-button Tamil voice intake with read-back and token number.", primary: true },
  { href: "/nurse", eyebrow: "Staff", title: "Nurse Queue", body: "Live OPD queue with pinned red-flag alerts, beep control, and dismiss.", primary: false },
  { href: "/nurse", eyebrow: "Clinician", title: "Doctor Card", body: "Open any patient from the queue for the 10-second summary, audio, and Tamil advice.", primary: false },
];

const CARD_BASE = "group rounded-2xl border-2 border-ink p-6 transition hover:translate-y-[-2px] focus-visible:outline-none focus-visible:ring-4";
const CARD_PRIMARY = `${CARD_BASE} bg-cobalt text-white focus-visible:ring-amberpulse`;
const CARD_PLAIN = `${CARD_BASE} bg-white text-ink hover:bg-lavender/35 focus-visible:ring-cobalt`;

function ScreenLink({ card }: { card: ScreenCard }) {
  return (
    <Link href={card.href} className={card.primary ? CARD_PRIMARY : CARD_PLAIN}>
      <p className={`text-xs font-semibold uppercase tracking-wider ${card.primary ? "text-white/80" : "text-cobalt"}`}>
        {card.eyebrow}
      </p>
      <h2 className="mt-2 text-2xl font-bold">{card.title}</h2>
      <p className={`mt-2 text-sm ${card.primary ? "text-white/90" : "text-ink/80"}`}>{card.body}</p>
    </Link>
  );
}

export default async function HomePage() {
  const banner = await fetchBannerState(internalApiUrl());
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center gap-8 px-6 py-12">
      <header className="space-y-3">
        <span className="inline-block rounded-full border border-ink bg-lavender px-3 py-1 text-xs font-semibold uppercase tracking-wider text-ink">
          Tamil Nadu OPD Prototype
        </span>
        <h1 className="text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">குரல் OPD · Kural OPD</h1>
        <p className="max-w-2xl text-lg text-ink/85">
          Voice-first Tamil and Tanglish outpatient intake. Patients speak in their own words, red flags alert
          the nurse immediately, and doctors get a structured English card with original audio and a Tamil
          advice voice note.
        </p>
      </header>
      <KeyBanner state={banner} />
      <section aria-label="Workspace screens" className="grid gap-4 sm:grid-cols-3">
        {SCREENS.map((card) => (
          <ScreenLink key={card.eyebrow} card={card} />
        ))}
      </section>
    </main>
  );
}

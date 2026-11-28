import Link from "next/link";
import { KeyBanner } from "@/components/KeyBanner";

export default function KioskPlaceholderPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-8 px-6 py-12 text-center">
      <KeyBanner />
      <h1 className="text-4xl font-extrabold text-ink sm:text-5xl">குரல் OPD</h1>
      <p className="text-2xl leading-relaxed text-ink">
        வணக்கம், நான் குரல். குரல் பதிவு திரை கட்டம் 2-இல் இணைக்கப்படும்.
      </p>
      <p className="text-base text-ink/80">
        Patient voice kiosk placeholder (Phase 0). Tap-to-talk recording is built in Phase 2.
      </p>
      <Link
        href="/"
        className="rounded-full border-2 border-ink bg-white px-6 py-3 text-base font-semibold text-ink hover:bg-lavender focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-cobalt"
      >
        Back to Home
      </Link>
    </main>
  );
}

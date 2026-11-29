"use client";

import Link from "next/link";
import { KeyBanner } from "@/components/KeyBanner";
import type { BannerState } from "@/lib/serverHealth";

interface BootErrorScreenProps {
  message: string;
  onRetry: () => void;
}

export function BootErrorScreen({ message, onRetry }: BootErrorScreenProps) {
  return (
    <main className="kiosk-status-shell">
      <header className="kiosk-status-header">
        <Link href="/" className="kiosk-status-brand" aria-label="Kural home">
          <span className="kiosk-status-mark" aria-hidden="true"><i /><i /></span>
          <span><strong>Kural</strong><small>VOICE FOR CARE</small></span>
        </Link>
        <span className="kiosk-status-tag">PATIENT CHECK-IN</span>
      </header>
      <section className="kiosk-status-card" aria-labelledby="kiosk-error-title">
        <div className="kiosk-status-orbit" aria-hidden="true"><span /></div>
        <p className="kiosk-status-eyebrow">VOICE CONNECTION</p>
        <h1 id="kiosk-error-title">{message}</h1>
        <p className="kiosk-status-help">Please try again in a moment, or return to the welcome page.</p>
        <button type="button" onClick={onRetry} className="kiosk-status-retry">
          மீண்டும் முயற்சி · Try again <span aria-hidden="true">↗</span>
        </button>
        <Link href="/" className="kiosk-status-home">Back to Kural home</Link>
      </section>
      <p className="kiosk-status-footnote">A calmer first step into care.</p>
    </main>
  );
}

interface StartingScreenProps {
  banner: BannerState;
}

export function StartingScreen({ banner }: StartingScreenProps) {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-4 px-6 text-center">
      <KeyBanner state={banner} />
      <span aria-hidden="true" className="h-14 w-14 animate-spin rounded-full border-4 border-cobalt border-t-transparent motion-reduce:animate-none" />
      <p className="text-[28px] font-bold text-ink">குரல் தயாராகுது... · Starting Kural</p>
    </main>
  );
}

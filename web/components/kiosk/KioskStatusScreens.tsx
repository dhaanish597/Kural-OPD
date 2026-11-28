"use client";

import { KeyBanner } from "@/components/KeyBanner";
import type { BannerState } from "@/lib/serverHealth";

interface BootErrorScreenProps {
  message: string;
  onRetry: () => void;
}

export function BootErrorScreen({ message, onRetry }: BootErrorScreenProps) {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-6 px-6 text-center">
      <p className="text-[28px] font-bold text-ink">{message}</p>
      <button type="button" onClick={onRetry} className="rounded-full border-4 border-ink bg-cobalt px-8 py-4 text-xl font-bold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amberpulse focus-visible:ring-offset-2">
        மீண்டும் முயற்சி · Try again
      </button>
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

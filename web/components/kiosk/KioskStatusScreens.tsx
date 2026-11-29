"use client";

import Link from "next/link";
import { VoiceRing } from "@/components/kiosk/VoiceRing";
import { KeyBanner } from "@/components/KeyBanner";
import { Bilingual } from "@/components/ui/Bilingual";
import { stageButton } from "@/components/ui/buttons";
import { StageShell } from "@/components/ui/StageShell";
import type { BannerState } from "@/lib/serverHealth";

interface BootErrorScreenProps {
  message: string;
  onRetry: () => void;
}

export function BootErrorScreen({ message, onRetry }: BootErrorScreenProps) {
  return (
    <StageShell testId="boot-error-screen">
      <h1 className="max-w-2xl text-balance text-[32px] font-bold leading-snug sm:text-[40px]">{message}</h1>
      <p className="max-w-xl text-xl text-haze">
        Kural could not start a conversation. Check the connection, then try again. If it keeps failing,
        ask a staff member for help.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <button type="button" onClick={onRetry} className={stageButton("primary")}>
          <Bilingual ta="மீண்டும் முயற்சி" en="Try again" />
        </button>
        <Link href="/" prefetch={false} className={stageButton("quiet")}>
          Back to Kural home
        </Link>
      </div>
    </StageShell>
  );
}

interface StartingScreenProps {
  banner: BannerState;
}

export function StartingScreen({ banner }: StartingScreenProps) {
  return (
    <StageShell>
      <KeyBanner state={banner} />
      <div role="status" className="flex flex-col items-center gap-6">
        <div className="relative h-48 w-48">
          <VoiceRing state="thinking" history={[]} />
        </div>
        <p className="text-[30px] font-bold">
          <Bilingual ta="குரல் தயாராகுது..." en="Starting Kural" enClassName="text-xl font-semibold text-haze" />
        </p>
      </div>
    </StageShell>
  );
}

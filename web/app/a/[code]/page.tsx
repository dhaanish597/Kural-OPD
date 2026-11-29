"use client";

import { useParams } from "next/navigation";
import { VoiceRing } from "@/components/kiosk/VoiceRing";
import { Bilingual } from "@/components/ui/Bilingual";
import { stageButton } from "@/components/ui/buttons";
import { StageShell } from "@/components/ui/StageShell";
import type { PublicAdvice } from "@/lib/staffApi";
import { useAdvicePlayer, usePublicAdvice } from "@/lib/usePublicAdvice";

function NotFoundScreen() {
  return (
    <StageShell>
      <h1 className="text-[30px] font-bold leading-snug">
        <Bilingual ta="இந்த ஆலோசனை இணைப்பு கிடைக்கல." en="Advice link not found." enClassName="mt-2 text-2xl font-bold text-haze" />
      </h1>
      <p className="max-w-md text-lg text-haze">Check the link on your slip, or ask the clinic to send the advice again.</p>
    </StageShell>
  );
}

function LoadingScreen() {
  return (
    <StageShell>
      <div role="status" className="flex flex-col items-center gap-6">
        <div className="relative h-40 w-40">
          <VoiceRing state="thinking" history={[]} />
        </div>
        <p className="text-[28px] font-bold">
          <Bilingual ta="தயாராகுது..." en="Loading advice" enClassName="text-xl font-semibold text-haze" />
        </p>
      </div>
    </StageShell>
  );
}

function PlayIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7 fill-current">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
    </svg>
  );
}

function AdviceNote({ advice }: { advice: PublicAdvice }) {
  const player = useAdvicePlayer(advice.audio_id);
  return (
    <StageShell testId="public-advice-page">
      <p className="text-[28px] font-bold">
        <Bilingual ta="டாக்டர் ஆலோசனை" en="Advice from your doctor" enClassName="text-lg font-semibold text-haze" />
      </p>

      {advice.audio_id ? (
        <button type="button" data-testid="play-advice-btn" onClick={player.play} className={stageButton("primary")}>
          <PlayIcon />
          {player.playing ? (
            <Bilingual ta="மீண்டும் கேளுங்க" en="Replay" />
          ) : (
            <Bilingual ta="கேளுங்க" en="Play voice note" />
          )}
        </button>
      ) : null}

      <div className="w-full max-w-2xl rounded-[2rem] bg-cream px-5 py-7 text-left text-pine sm:p-10">
        <p lang="ta" className="break-words font-tamil-serif text-[28px] font-semibold leading-[1.6] sm:text-[34px]">
          {advice.advice_ta}
        </p>
      </div>
    </StageShell>
  );
}

export default function PublicAdvicePage() {
  const params = useParams<{ code: string }>();
  const { advice, notFound } = usePublicAdvice(params?.code || "");

  if (notFound) return <NotFoundScreen />;
  if (!advice) return <LoadingScreen />;
  return <AdviceNote advice={advice} />;
}

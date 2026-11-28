"use client";

import { useParams } from "next/navigation";
import type { PublicAdvice } from "@/lib/staffApi";
import { useAdvicePlayer, usePublicAdvice } from "@/lib/usePublicAdvice";

function NotFoundScreen() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
      <p className="text-[28px] font-bold text-ink">
        இந்த ஆலோசனை இணைப்பு கிடைக்கல. · Advice link not found.
      </p>
    </main>
  );
}

function LoadingScreen() {
  return (
    <main role="status" className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
      <p className="text-[28px] font-bold text-ink">தயாராகுது... · Loading advice</p>
    </main>
  );
}

function AdviceNote({ advice }: { advice: PublicAdvice }) {
  const player = useAdvicePlayer(advice.audio_id);
  return (
    <main
      data-testid="public-advice-page"
      className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-8 px-6 py-12 text-center"
    >
      <p className="rounded-full border-2 border-ink bg-lavender px-4 py-1 text-base font-extrabold text-ink">
        குரல் OPD · டாக்டர் ஆலோசனை
      </p>

      <div className="w-full rounded-3xl border-4 border-ink bg-white p-6 shadow-[0_8px_0_#1A1A1A] sm:p-8">
        <p lang="ta" className="break-words text-[30px] font-bold leading-[1.45] text-ink sm:text-[34px]">
          {advice.advice_ta}
        </p>
      </div>

      {advice.audio_id ? (
        <button
          type="button"
          data-testid="play-advice-btn"
          onClick={player.play}
          className="rounded-full border-4 border-ink bg-cobalt px-10 py-5 text-2xl font-extrabold text-white shadow-[0_8px_0_#1A1A1A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amberpulse focus-visible:ring-offset-4 focus-visible:ring-offset-paper active:translate-y-1"
        >
          {player.playing ? "மீண்டும் கேளுங்க · Replay" : "கேளுங்க · Play Voice Note"}
        </button>
      ) : null}
    </main>
  );
}

export default function PublicAdvicePage() {
  const params = useParams<{ code: string }>();
  const { advice, notFound } = usePublicAdvice(params?.code || "");

  if (notFound) return <NotFoundScreen />;
  if (!advice) return <LoadingScreen />;
  return <AdviceNote advice={advice} />;
}

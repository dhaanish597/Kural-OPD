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
      className="mx-auto flex min-h-screen max-w-2xl flex-col px-6 pb-12 pt-7 sm:pt-10"
    >
      <p className="border-b border-[#c9c9c5] pb-5 text-base font-bold text-[#0041CA]">
        குரல் OPD · டாக்டர் ஆலோசனை
      </p>

      <div aria-hidden="true" className="mb-8 mt-12 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] text-[#704000]"><span className="h-px w-12 bg-[#FFA946]" /> Voice note</div>


      {advice.audio_id ? (
        <button
          type="button"
          data-testid="play-advice-btn"
          onClick={player.play}
          className="mb-8 flex min-h-16 w-full items-center justify-center gap-3 rounded-full bg-[#0041CA] px-6 py-5 text-xl font-bold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amberpulse focus-visible:ring-offset-4 focus-visible:ring-offset-paper active:translate-y-1 sm:w-fit"
        >
          <span aria-hidden="true" className="text-xl">▶</span>
          {player.playing ? "மீண்டும் கேளுங்க · Replay" : "கேளுங்க · Play Voice Note"}
        </button>
      ) : null}

      <div className="w-full border-l-4 border-[#FFA946] bg-[#ffffff] p-6 sm:p-10">
        <p lang="ta" className="break-words text-[30px] font-bold leading-[1.6] text-[#1A1A1A] sm:text-[34px]">
          {advice.advice_ta}
        </p>
      </div>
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

"use client";

import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { fetchPublicAdvice, PublicAdvice } from "@/lib/staffApi";

export default function PublicAdvicePage() {
  const params = useParams<{ code: string }>();
  const code = params?.code || "";
  const [advice, setAdvice] = useState<PublicAdvice | null>(null);
  const [error, setError] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!code) return;
    fetchPublicAdvice(code)
      .then(setAdvice)
      .catch(() => setError(true));
  }, [code]);

  const handlePlay = () => {
    if (!advice?.audio_id) return;
    if (!audioRef.current) {
      const el = new Audio(`/api/audio/${advice.audio_id}`);
      el.onended = () => setPlaying(false);
      el.onerror = () => setPlaying(false);
      audioRef.current = el;
    }
    audioRef.current.currentTime = 0;
    setPlaying(true);
    audioRef.current.play().catch(() => setPlaying(false));
  };

  if (error) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
        <p className="text-[28px] font-bold text-ink">
          இந்த ஆலோசனை இணைப்பு கிடைக்கல. · Advice link not found.
        </p>
      </main>
    );
  }

  if (!advice) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
        <p className="text-[28px] font-bold text-ink">தயாராகுது... · Loading advice</p>
      </main>
    );
  }

  return (
    <main
      data-testid="public-advice-page"
      className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-8 px-6 py-12 text-center"
    >
      <p className="rounded-full border-2 border-ink bg-lavender px-4 py-1 text-base font-extrabold text-ink">
        குரல் OPD · டாக்டர் ஆலோசனை
      </p>

      <div className="w-full rounded-3xl border-4 border-ink bg-white p-8 shadow-[0_8px_0_#1A1A1A]">
        <p lang="ta" className="text-[30px] font-bold leading-[1.45] text-ink sm:text-[34px]">
          {advice.advice_ta}
        </p>
      </div>

      {advice.audio_id ? (
        <button
          type="button"
          data-testid="play-advice-btn"
          onClick={handlePlay}
          className="rounded-full border-4 border-ink bg-cobalt px-10 py-5 text-2xl font-extrabold text-white shadow-[0_8px_0_#1A1A1A] active:translate-y-1"
        >
          {playing ? "மீண்டும் கேளுங்க · Replay" : "கேளுங்க · Play Voice Note"}
        </button>
      ) : null}
    </main>
  );
}

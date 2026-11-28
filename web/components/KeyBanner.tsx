"use client";

import { useEffect, useState } from "react";

interface HealthPayload {
  status: string;
  db: boolean;
  providers: {
    stt: boolean;
    tts: boolean;
    llm: string | null;
  };
}

export function KeyBanner() {
  const [missing, setMissing] = useState<string[] | null>(null);
  const [apiDown, setApiDown] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/health", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("health failed");
        return res.json() as Promise<HealthPayload>;
      })
      .then((data) => {
        if (!active) return;
        const list: string[] = [];
        if (!data.providers.stt) list.push("STT");
        if (!data.providers.tts) list.push("TTS");
        if (!data.providers.llm) list.push("LLM");
        setMissing(list);
      })
      .catch(() => {
        if (active) setApiDown(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!apiDown && (!missing || missing.length === 0)) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full rounded-xl border-2 border-ink bg-amberpulse/40 px-5 py-4 text-ink"
    >
      <p className="text-lg font-bold">
        குரல் சாவிகள் அமைக்கப்படவில்லை · Voice keys not set
      </p>
      <p className="mt-1 text-sm text-ink/90">
        {apiDown
          ? "Backend health check is not reachable yet. Start the API service or check API_INTERNAL_URL."
          : `Missing provider keys (${missing?.join(", ")}). Add keys to .env to enable live Tamil speech and extraction.`}
      </p>
    </div>
  );
}

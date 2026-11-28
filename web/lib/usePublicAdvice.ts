"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchPublicAdvice, PublicAdvice } from "@/lib/staffApi";

export interface PublicAdviceState {
  advice: PublicAdvice | null;
  notFound: boolean;
}

/** Loads the patient's advice note for a share code. */
export function usePublicAdvice(code: string): PublicAdviceState {
  const [advice, setAdvice] = useState<PublicAdvice | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!code) return;
    let active = true;
    fetchPublicAdvice(code)
      .then((data) => {
        if (active) setAdvice(data);
      })
      .catch(() => {
        if (active) setNotFound(true);
      });
    return () => {
      active = false;
    };
  }, [code]);

  return { advice, notFound };
}

export interface AdvicePlayer {
  playing: boolean;
  play: () => void;
}

/** Plays the advice voice note from the start on every tap. */
export function useAdvicePlayer(audioId: string | null): AdvicePlayer {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const play = useCallback(() => {
    if (!audioId) return;
    if (!audioRef.current) {
      const el = new Audio(`/api/audio/${audioId}`);
      el.onended = () => setPlaying(false);
      el.onerror = () => setPlaying(false);
      audioRef.current = el;
    }
    audioRef.current.currentTime = 0;
    setPlaying(true);
    audioRef.current.play().catch(() => setPlaying(false));
  }, [audioId]);

  useEffect(() => () => audioRef.current?.pause(), []);

  return { playing, play };
}

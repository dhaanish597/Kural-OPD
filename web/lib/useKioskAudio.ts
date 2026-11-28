"use client";

import { MutableRefObject, useCallback, useRef, useState } from "react";
import type { SessionReply } from "@/lib/api";

export interface KioskAudio {
  speaking: boolean;
  needsAudioTap: boolean;
  dismissAudioTap: () => void;
  stopAudio: () => void;
  playReplyAudio: (data: SessionReply) => void;
  unlockAudio: () => void;
}

interface ClipCallbacks {
  isCurrent: () => boolean;
  onDone: () => void;
  onBlocked: () => void;
}

/** Plays a clip; callbacks only fire while it is still the current clip. */
function startClip(audio: HTMLAudioElement, cb: ClipCallbacks): void {
  const onDone = () => {
    if (cb.isCurrent()) cb.onDone();
  };
  audio.onended = onDone;
  audio.onerror = onDone;
  audio.play().catch(() => {
    if (cb.isCurrent()) cb.onBlocked();
  });
}

function replyAudioUrl(data: SessionReply): string | null {
  if (!data.reply.audio_b64) return null;
  return `data:${data.reply.audio_mime};base64,${data.reply.audio_b64}`;
}

interface ReplyPlayback {
  audioRef: MutableRefObject<HTMLAudioElement | null>;
  speaking: boolean;
  setSpeaking: (value: boolean) => void;
  needsAudioTap: boolean;
  setNeedsAudioTap: (value: boolean) => void;
  stopAudio: () => void;
  playReplyAudio: (data: SessionReply) => void;
}

function useReplyPlayback(): ReplyPlayback {
  const [speaking, setSpeaking] = useState(false);
  const [needsAudioTap, setNeedsAudioTap] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setSpeaking(false);
  }, []);

  const playReplyAudio = useCallback(
    (data: SessionReply) => {
      stopAudio();
      setNeedsAudioTap(false);
      const url = replyAudioUrl(data);
      if (!url) return;
      const audio = new Audio(url);
      audioRef.current = audio;
      setSpeaking(true);
      startClip(audio, {
        isCurrent: () => audioRef.current === audio,
        onDone: () => {
          audioRef.current = null;
          setSpeaking(false);
        },
        onBlocked: () => {
          setSpeaking(false);
          setNeedsAudioTap(true);
        },
      });
    },
    [stopAudio],
  );

  return { audioRef, speaking, setSpeaking, needsAudioTap, setNeedsAudioTap, stopAudio, playReplyAudio };
}

/** Plays Kural's spoken replies and tracks the autoplay-blocked state. */
export function useKioskAudio(): KioskAudio {
  const playback = useReplyPlayback();
  const { audioRef, setSpeaking, setNeedsAudioTap } = playback;

  const unlockAudio = useCallback(() => {
    if (!audioRef.current) return;
    setNeedsAudioTap(false);
    setSpeaking(true);
    audioRef.current.play().catch(() => setSpeaking(false));
  }, [audioRef, setNeedsAudioTap, setSpeaking]);

  const dismissAudioTap = useCallback(() => setNeedsAudioTap(false), [setNeedsAudioTap]);

  return {
    speaking: playback.speaking,
    needsAudioTap: playback.needsAudioTap,
    dismissAudioTap,
    stopAudio: playback.stopAudio,
    playReplyAudio: playback.playReplyAudio,
    unlockAudio,
  };
}

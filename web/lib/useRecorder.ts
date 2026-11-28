"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type RecorderState = "idle" | "requesting" | "denied" | "recording" | "sending";

export interface UseRecorderOptions {
  silenceMs?: number;
  maxMs?: number;
  rmsThreshold?: number;
  minSpeechMs?: number;
  onBlob: (blob: Blob) => void;
}

export interface UseRecorderResult {
  state: RecorderState;
  level: number;
  start: () => Promise<void>;
  stop: () => void;
  setSending: (sending: boolean) => void;
}

const MIME_CANDIDATES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
  "audio/ogg",
];

export function pickSupportedMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return undefined;
  }
  return MIME_CANDIDATES.find((mime) => MediaRecorder.isTypeSupported(mime));
}

function computeRms(analyser: AnalyserNode): number {
  const buf = new Float32Array(analyser.fftSize);
  analyser.getFloatTimeDomainData(buf);
  let sum = 0;
  for (let i = 0; i < buf.length; i += 1) {
    sum += buf[i] * buf[i];
  }
  return Math.sqrt(sum / buf.length);
}

export function useRecorder(opts: UseRecorderOptions): UseRecorderResult {
  const {
    silenceMs = 1500,
    maxMs = 90000,
    rmsThreshold = 0.015,
    minSpeechMs = 400,
    onBlob,
  } = opts;

  const [state, setState] = useState<RecorderState>("idle");
  const [level, setLevel] = useState(0);

  const onBlobRef = useRef(onBlob);
  onBlobRef.current = onBlob;

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const maxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const cleanupMedia = useCallback(() => {
    if (pollTimerRef.current !== null) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (maxTimerRef.current !== null) {
      clearTimeout(maxTimerRef.current);
      maxTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    setLevel(0);
  }, []);

  const stop = useCallback(() => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.stop();
    } else {
      cleanupMedia();
    }
  }, [cleanupMedia]);

  const setSending = useCallback((sending: boolean) => {
    setState((prev) => {
      if (prev === "denied") return prev;
      return sending ? "sending" : "idle";
    });
  }, []);

  const start = useCallback(async () => {
    if (recorderRef.current && recorderRef.current.state === "recording") {
      return;
    }
    setState("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = pickSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const finalMime = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: finalMime });
        chunksRef.current = [];
        recorderRef.current = null;
        cleanupMedia();
        setState("sending");
        onBlobRef.current(blob);
      };

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);

        let speechMs = 0;
        let lowMs = 0;
        const stepMs = 50;
        pollTimerRef.current = setInterval(() => {
          const rms = computeRms(analyser);
          setLevel(Math.min(1, rms * 6));
          if (rms >= rmsThreshold) {
            speechMs += stepMs;
            lowMs = 0;
          } else if (speechMs >= minSpeechMs) {
            lowMs += stepMs;
            if (lowMs >= silenceMs) {
              stop();
            }
          }
        }, stepMs);
      }

      maxTimerRef.current = setTimeout(() => {
        stop();
      }, maxMs);

      recorder.start();
      setState("recording");
    } catch {
      cleanupMedia();
      setState("denied");
    }
  }, [cleanupMedia, maxMs, minSpeechMs, rmsThreshold, silenceMs, stop]);

  useEffect(() => {
    return () => {
      cleanupMedia();
    };
  }, [cleanupMedia]);

  return { state, level, start, stop, setSending };
}

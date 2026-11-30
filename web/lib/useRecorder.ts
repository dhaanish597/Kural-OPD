"use client";

import { MutableRefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRecorder, LevelMonitor, startLevelMonitor } from "@/lib/mediaCapture";

export { pickSupportedMimeType } from "@/lib/mediaCapture";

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

/** Stable handles to the live media objects. */
interface MediaRefs {
  setLevel: (level: number) => void;
  recorderRef: MutableRefObject<MediaRecorder | null>;
  streamRef: MutableRefObject<MediaStream | null>;
  monitorRef: MutableRefObject<LevelMonitor | null>;
  maxTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  cleanupMedia: () => void;
  stop: () => void;
}

interface CaptureOptions {
  silenceMs: number;
  maxMs: number;
  rmsThreshold: number;
  minSpeechMs: number;
}

/** Owns the live media objects and releases all of them on cleanup and unmount. */
function useMediaRefs(): { level: number; media: MediaRefs } {
  const [level, setLevel] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const monitorRef = useRef<LevelMonitor | null>(null);
  const maxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cleanupMedia = useCallback(() => {
    monitorRef.current?.stop();
    monitorRef.current = null;
    if (maxTimerRef.current !== null) {
      clearTimeout(maxTimerRef.current);
      maxTimerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setLevel(0);
  }, []);

  const stop = useCallback(() => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
    else cleanupMedia();
  }, [cleanupMedia]);

  useEffect(() => cleanupMedia, [cleanupMedia]);

  const media = useMemo(
    () => ({ setLevel, recorderRef, streamRef, monitorRef, maxTimerRef, cleanupMedia, stop }),
    [cleanupMedia, stop],
  );
  return { level, media };
}

/** Wires a granted mic stream to a recorder, the silence detector and the max-length timer. */
function beginCapture(
  stream: MediaStream,
  media: MediaRefs,
  opts: CaptureOptions,
  onRecorded: (blob: Blob) => void,
): void {
  media.streamRef.current = stream;
  const recorder = createRecorder(stream, onRecorded);
  media.recorderRef.current = recorder;
  media.monitorRef.current = startLevelMonitor(stream, {
    silenceMs: opts.silenceMs,
    rmsThreshold: opts.rmsThreshold,
    minSpeechMs: opts.minSpeechMs,
    onLevel: media.setLevel,
    onSilence: media.stop,
  });
  media.maxTimerRef.current = setTimeout(media.stop, opts.maxMs);
  recorder.start();
}

/**
 * Speech needed before silence can end a turn. One-word answers like "சரி" or "இல்ல" give only
 * 300 to 350 ms above the threshold (measured on the phone test), so 400 ms left them recording
 * until maxMs. 150 ms still ignores a click or tap noise.
 */
export const MIN_SPEECH_MS = 150;

export function useRecorder(opts: UseRecorderOptions): UseRecorderResult {
  const { silenceMs = 1500, maxMs = 90000, rmsThreshold = 0.015, minSpeechMs = MIN_SPEECH_MS } = opts;
  const [state, setState] = useState<RecorderState>("idle");
  const onBlobRef = useRef(opts.onBlob);
  onBlobRef.current = opts.onBlob;
  const { level, media } = useMediaRefs();

  const setSending = useCallback((sending: boolean) => {
    setState((prev) => (prev === "denied" ? prev : sending ? "sending" : "idle"));
  }, []);

  const handleRecorded = useCallback(
    (blob: Blob) => {
      media.recorderRef.current = null;
      media.cleanupMedia();
      setState("sending");
      onBlobRef.current(blob);
    },
    [media],
  );

  const start = useCallback(async () => {
    if (media.recorderRef.current?.state === "recording") return;
    setState("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      beginCapture(stream, media, { silenceMs, maxMs, rmsThreshold, minSpeechMs }, handleRecorded);
      setState("recording");
    } catch {
      // getUserMedia rejected or the recorder failed to start: show the permission-denied state.
      media.cleanupMedia();
      setState("denied");
    }
  }, [handleRecorded, maxMs, media, minSpeechMs, rmsThreshold, silenceMs]);

  return { state, level, start, stop: media.stop, setSending };
}

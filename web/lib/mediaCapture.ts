const MIME_CANDIDATES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
  "audio/ogg",
];

const POLL_STEP_MS = 50;
const ANALYSER_FFT_SIZE = 256;
const LEVEL_GAIN = 6;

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

/** Creates a MediaRecorder for the stream that hands the whole recording to onDone when stopped. */
export function createRecorder(stream: MediaStream, onDone: (blob: Blob) => void): MediaRecorder {
  const mimeType = pickSupportedMimeType();
  const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  let chunks: Blob[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks = [...chunks, event.data];
    }
  };
  recorder.onstop = () => {
    const finalMime = recorder.mimeType || mimeType || "audio/webm";
    const blob = new Blob(chunks, { type: finalMime });
    chunks = [];
    onDone(blob);
  };
  return recorder;
}

export interface LevelMonitorOptions {
  silenceMs: number;
  rmsThreshold: number;
  minSpeechMs: number;
  onLevel: (level: number) => void;
  onSilence: () => void;
}

export interface LevelMonitor {
  stop: () => void;
}

function getAudioContextCtor(): typeof AudioContext | undefined {
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  );
}

/** Polls the mic level and calls onSilence after silenceMs of quiet that follows real speech. */
export function startLevelMonitor(
  stream: MediaStream,
  opts: LevelMonitorOptions,
): LevelMonitor | null {
  const AudioCtx = getAudioContextCtor();
  if (!AudioCtx) return null;
  const ctx = new AudioCtx();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = ANALYSER_FFT_SIZE;
  ctx.createMediaStreamSource(stream).connect(analyser);

  let speechMs = 0;
  let lowMs = 0;
  const timer = setInterval(() => {
    const rms = computeRms(analyser);
    opts.onLevel(Math.min(1, rms * LEVEL_GAIN));
    if (rms >= opts.rmsThreshold) {
      speechMs += POLL_STEP_MS;
      lowMs = 0;
    } else if (speechMs >= opts.minSpeechMs) {
      lowMs += POLL_STEP_MS;
      if (lowMs >= opts.silenceMs) opts.onSilence();
    }
  }, POLL_STEP_MS);

  return {
    stop: () => {
      clearInterval(timer);
      void ctx.close();
    },
  };
}

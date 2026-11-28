"use client";

let sharedCtx: AudioContext | null = null;
let soundEnabled = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctor();
  }
  return sharedCtx;
}

export function isAlertSoundEnabled(): boolean {
  return soundEnabled;
}

export async function enableAlertSound(): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) {
    soundEnabled = true;
    return true;
  }
  if (ctx.state === "suspended") {
    await ctx.resume();
  }
  soundEnabled = true;
  return true;
}

export function disableAlertSound(): void {
  soundEnabled = false;
}

/** Play 3 short 880 Hz pulses when staff have enabled alert sound. */
export function playAlertBeep(): boolean {
  if (!soundEnabled) return false;
  const ctx = getAudioContext();
  if (!ctx) return false;
  if (ctx.state === "suspended") {
    void ctx.resume();
  }
  const now = ctx.currentTime;
  for (let i = 0; i < 3; i += 1) {
    const start = now + i * 0.22;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, start);
    gain.gain.setValueAtTime(0.25, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.15);
  }
  return true;
}

"use client";

import { useEffect, useState } from "react";

/** How many recent mic-level samples the kiosk's voice ring shows. */
export const RING_SAMPLES = 48;

function clampLevel(level: number): number {
  if (!Number.isFinite(level)) return 0;
  return Math.min(1, Math.max(0, level));
}

/** Returns a new window with `level` appended, keeping only the newest `size` samples. */
export function pushLevel(history: readonly number[], level: number, size: number = RING_SAMPLES): number[] {
  const next = [...history, clampLevel(level)];
  return next.length > size ? next.slice(next.length - size) : next;
}

/**
 * Collects the real mic levels reported while recording, so the ring traces the patient's own voice.
 * It empties as soon as recording stops; it never invents movement.
 */
export function useLevelHistory(level: number, active: boolean): readonly number[] {
  const [history, setHistory] = useState<number[]>([]);
  useEffect(() => {
    if (!active) {
      setHistory((current) => (current.length === 0 ? current : []));
      return;
    }
    setHistory((current) => pushLevel(current, level));
  }, [level, active]);
  return history;
}

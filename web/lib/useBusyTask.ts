"use client";

import { useCallback, useState } from "react";
import { ApiError } from "@/lib/api";

export interface BusyTask {
  busy: boolean;
  error: string | null;
  /** Runs task with busy on, shows the API message or fallback on failure. Never rejects. */
  run: (task: () => Promise<void>, fallback: string) => Promise<void>;
}

export function useBusyTask(): BusyTask {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (task: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : fallback);
    } finally {
      setBusy(false);
    }
  }, []);

  return { busy, error, run };
}

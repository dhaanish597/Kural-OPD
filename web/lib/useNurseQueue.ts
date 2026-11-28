"use client";

import { MutableRefObject, useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api";
import { playAlertBeep } from "@/lib/beep";
import { dismissRedFlagAlert, fetchQueue, QueueItem } from "@/lib/staffApi";

const POLL_MS = 3000;
const LOAD_ERROR = "Could not load queue. Retrying automatically.";
const DISMISS_ERROR = "Could not dismiss the alert. Try again.";

export interface NurseQueue {
  items: QueueItem[];
  needsPin: boolean;
  error: string | null;
  dismiss: (id: string) => Promise<void>;
}

export function isActiveAlert(item: QueueItem): boolean {
  return item.red_flag && !item.alert_dismissed;
}

/** Ids of active red-flag alerts that have not beeped yet. */
export function newAlertIds(items: readonly QueueItem[], seen: ReadonlySet<string>): string[] {
  return items.filter((item) => isActiveAlert(item) && !seen.has(item.id)).map((item) => item.id);
}

function beepForNewAlerts(items: readonly QueueItem[], seenRef: MutableRefObject<ReadonlySet<string>>): void {
  const fresh = newAlertIds(items, seenRef.current);
  if (fresh.length === 0) return;
  seenRef.current = new Set([...seenRef.current, ...fresh]);
  playAlertBeep();
}

/** Polls the queue every 3 s and beeps once for each new red-flag alert. */
export function useNurseQueue(pin: string): NurseQueue {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [needsPin, setNeedsPin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seenAlertsRef = useRef<ReadonlySet<string>>(new Set());

  const loadQueue = useCallback(async () => {
    try {
      const data = await fetchQueue(pin);
      setItems(data);
      setNeedsPin(false);
      setError(null);
      beepForNewAlerts(data, seenAlertsRef);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setNeedsPin(true);
      else setError(LOAD_ERROR);
    }
  }, [pin]);

  useEffect(() => {
    void loadQueue();
    const timer = setInterval(() => void loadQueue(), POLL_MS);
    return () => clearInterval(timer);
  }, [loadQueue]);

  const dismiss = useCallback(
    async (id: string) => {
      try {
        await dismissRedFlagAlert(id, pin);
      } catch {
        setError(DISMISS_ERROR);
        return;
      }
      void loadQueue();
    },
    [loadQueue, pin],
  );

  return { items, needsPin, error, dismiss };
}

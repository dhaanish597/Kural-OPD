"use client";

import { useCallback, useMemo, useRef } from "react";

export interface TimeoutHandle {
  schedule: (fn: () => void, ms: number) => void;
  clear: () => void;
}

/** One cancellable setTimeout slot. The returned object is stable across renders. */
export function useTimeoutRef(): TimeoutHandle {
  const ref = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = useCallback(() => {
    if (ref.current !== null) {
      clearTimeout(ref.current);
      ref.current = null;
    }
  }, []);

  const schedule = useCallback(
    (fn: () => void, ms: number) => {
      clear();
      ref.current = setTimeout(fn, ms);
    },
    [clear],
  );

  return useMemo(() => ({ schedule, clear }), [schedule, clear]);
}

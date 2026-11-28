"use client";

import { useCallback, useMemo, useState } from "react";
import { useTimeoutRef } from "@/lib/useTimeoutRef";

export type SlowNotice = "none" | "wait" | "retry";

export interface SlowNoticeControls {
  slowNotice: SlowNotice;
  start: () => void;
  clear: () => void;
}

const SLOW_NOTICE_MS = 3000;
const RETRY_NOTICE_MS = 25000;

/** Shows "one moment" after 3 s and "try again" after 25 s while a turn is in flight. */
export function useSlowNotice(): SlowNoticeControls {
  const [slowNotice, setSlowNotice] = useState<SlowNotice>("none");
  const waitTimer = useTimeoutRef();
  const retryTimer = useTimeoutRef();

  const clear = useCallback(() => {
    waitTimer.clear();
    retryTimer.clear();
    setSlowNotice("none");
  }, [retryTimer, waitTimer]);

  const start = useCallback(() => {
    waitTimer.schedule(() => setSlowNotice("wait"), SLOW_NOTICE_MS);
    retryTimer.schedule(() => setSlowNotice("retry"), RETRY_NOTICE_MS);
  }, [retryTimer, waitTimer]);

  return useMemo(() => ({ slowNotice, start, clear }), [slowNotice, start, clear]);
}

import type { QueueItem } from "@/lib/staffApi";

export interface QueueGroups {
  /** Intakes that are finished and need staff attention, in server order. */
  ready: QueueItem[];
  /** Patients still talking to the kiosk; shown quieter so they never bury waiting patients. */
  atKiosk: QueueItem[];
}

/** Splits the nurse queue into patients ready for the care team and those still at the kiosk. */
export function groupQueue(rows: readonly QueueItem[]): QueueGroups {
  return {
    ready: rows.filter((row) => row.status !== "IN_PROGRESS"),
    atKiosk: rows.filter((row) => row.status === "IN_PROGRESS"),
  };
}

import { describe, expect, it } from "vitest";
import { groupQueue } from "@/lib/queueGroups";
import type { QueueItem } from "@/lib/staffApi";

function item(id: string, status: string): QueueItem {
  return {
    id,
    status,
    token_no: null,
    name: null,
    age: null,
    red_flag: false,
    alert_dismissed: false,
    chief_complaint_en: null,
    created_at: "2026-11-29T12:00:00Z",
  };
}

describe("groupQueue", () => {
  it("puts patients still speaking at the kiosk in their own group", () => {
    const rows = [item("a", "IN_PROGRESS"), item("b", "AWAITING_DOCTOR"), item("c", "IN_PROGRESS"), item("d", "SEEN")];
    const { ready, atKiosk } = groupQueue(rows);
    expect(ready.map((r) => r.id)).toEqual(["b", "d"]);
    expect(atKiosk.map((r) => r.id)).toEqual(["a", "c"]);
  });

  it("keeps the server order inside each group and does not change the input", () => {
    const rows = [item("x", "SEEN"), item("y", "AWAITING_DOCTOR")];
    const copy = [...rows];
    expect(groupQueue(rows).ready).toEqual(rows);
    expect(rows).toEqual(copy);
  });

  it("returns empty groups for an empty queue", () => {
    expect(groupQueue([])).toEqual({ ready: [], atKiosk: [] });
  });
});

import { describe, expect, it } from "vitest";
import { newTurnId, turnFor } from "@/lib/turnId";

describe("turnFor", () => {
  it("gives a new recording a fresh id", () => {
    const turn = turnFor(null, new Blob(["a"]), () => "id-1");
    expect(turn.id).toBe("id-1");
  });

  it("keeps the id when the same recording is re-sent (Try again)", () => {
    const blob = new Blob(["a"]);
    const first = turnFor(null, blob, () => "id-1");
    expect(turnFor(first, blob, () => "id-2").id).toBe("id-1");
  });

  it("gives the next recording a different id", () => {
    const first = turnFor(null, new Blob(["a"]), () => "id-1");
    expect(turnFor(first, new Blob(["a"]), () => "id-2").id).toBe("id-2");
  });
});

describe("newTurnId", () => {
  it("is short enough for the server limit and differs between calls", () => {
    const a = newTurnId();
    expect(a.length).toBeLessThanOrEqual(64);
    expect(newTurnId()).not.toBe(a);
  });
});

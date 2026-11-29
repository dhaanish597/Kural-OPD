import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { pushLevel, RING_SAMPLES, useLevelHistory } from "@/lib/levelHistory";

describe("useLevelHistory", () => {
  it("records levels only while active and clears when recording stops", () => {
    const { result, rerender } = renderHook(({ level, active }) => useLevelHistory(level, active), {
      initialProps: { level: 0.2, active: false },
    });
    expect(result.current).toEqual([]);

    rerender({ level: 0.4, active: true });
    rerender({ level: 0.7, active: true });
    expect(result.current).toEqual([0.4, 0.7]);

    rerender({ level: 0.7, active: false });
    expect(result.current).toEqual([]);
  });
});

describe("pushLevel", () => {
  it("appends the newest level at the end without changing the input", () => {
    const before = [0.1, 0.2];
    const after = pushLevel(before, 0.5);
    expect(after).toEqual([0.1, 0.2, 0.5]);
    expect(before).toEqual([0.1, 0.2]);
  });

  it("keeps only the most recent samples once full", () => {
    const full = Array.from({ length: RING_SAMPLES }, (_, i) => i / RING_SAMPLES);
    const after = pushLevel(full, 1);
    expect(after).toHaveLength(RING_SAMPLES);
    expect(after[after.length - 1]).toBe(1);
    expect(after[0]).toBe(full[1]);
  });

  it("respects a custom window size", () => {
    expect(pushLevel([0.1, 0.2, 0.3], 0.4, 3)).toEqual([0.2, 0.3, 0.4]);
  });

  it("clamps out-of-range and non-finite levels into 0..1", () => {
    expect(pushLevel([], 3)).toEqual([1]);
    expect(pushLevel([], -1)).toEqual([0]);
    expect(pushLevel([], Number.NaN)).toEqual([0]);
  });
});

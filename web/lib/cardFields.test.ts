import { describe, expect, it } from "vitest";
import { listField, otherUnclearSlots, scalarField } from "@/lib/cardFields";

describe("scalarField", () => {
  it("marks a slot listed in unclear as unclear even without a value", () => {
    expect(scalarField(null, "duration", ["duration"])).toEqual({ kind: "unclear" });
  });

  it("says not recorded when the value is absent and the slot is not unclear", () => {
    expect(scalarField(null, "severity", [])).toEqual({ kind: "missing" });
    expect(scalarField("", "severity", [])).toEqual({ kind: "missing" });
  });

  it("returns the value when present", () => {
    expect(scalarField("moderate", "severity", ["duration"])).toEqual({
      kind: "value",
      text: "moderate",
    });
  });
});

describe("listField", () => {
  it("marks a slot listed in unclear as unclear", () => {
    expect(listField([], "allergies", ["allergies"])).toEqual({ kind: "unclear" });
  });

  it("says none reported for an answered empty list", () => {
    expect(listField([], "allergies", [])).toEqual({ kind: "none" });
  });

  it("joins the values with commas", () => {
    expect(listField(["penicillin", "sulfa"], "allergies", [])).toEqual({
      kind: "value",
      text: "penicillin, sulfa",
    });
  });
});

describe("otherUnclearSlots", () => {
  it("keeps only unclear slots that have no field of their own on the card", () => {
    expect(otherUnclearSlots(["duration", "sex", "allergies", "pregnancy"])).toEqual([
      "sex",
      "pregnancy",
    ]);
  });

  it("returns an empty list when nothing is unclear", () => {
    expect(otherUnclearSlots([])).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { categoryLabel, humanizeCode, roleLabel, statusLabel, statusTone } from "@/lib/labels";

describe("statusLabel", () => {
  it.each([
    ["AWAITING_DOCTOR", "Awaiting doctor"],
    ["RED_FLAG", "Red flag"],
    ["IN_PROGRESS", "In progress"],
    ["INCOMPLETE", "Incomplete"],
    ["SEEN", "Seen"],
    ["ADVICE_SENT", "Advice sent"],
  ])("maps %s to %s", (status, label) => {
    expect(statusLabel(status)).toBe(label);
  });

  it("falls back to sentence case with spaces for unknown codes", () => {
    expect(statusLabel("SENT_TO_LAB")).toBe("Sent to lab");
  });

  it("returns an empty string for an empty status", () => {
    expect(statusLabel("")).toBe("");
  });
});

describe("categoryLabel", () => {
  it.each([
    ["chest_pain", "Chest pain"],
    ["breathlessness", "Breathlessness"],
    ["stroke", "Stroke signs"],
    ["severe_bleeding", "Severe bleeding"],
    ["fainting", "Fainting"],
    ["self_harm", "Self harm"],
    ["pregnancy_bleeding", "Bleeding in pregnancy"],
  ])("maps %s to %s", (category, label) => {
    expect(categoryLabel(category)).toBe(label);
  });

  it("falls back to sentence case with spaces for unknown categories", () => {
    expect(categoryLabel("high_fever_child")).toBe("High fever child");
  });
});

describe("humanizeCode", () => {
  it("replaces underscores, collapses repeats and trims", () => {
    expect(humanizeCode("__ASSOCIATED__symptoms_")).toBe("Associated symptoms");
  });

  it("keeps a single word in sentence case", () => {
    expect(humanizeCode("ALLERGIES")).toBe("Allergies");
  });
});

describe("statusTone", () => {
  it.each([
    ["RED_FLAG", "urgent"],
    ["AWAITING_DOCTOR", "waiting"],
    ["IN_PROGRESS", "active"],
    ["INCOMPLETE", "attention"],
    ["SEEN", "done"],
    ["ADVICE_SENT", "done"],
  ] as const)("maps %s to %s", (status, tone) => {
    expect(statusTone(status)).toBe(tone);
  });

  it("treats unknown statuses as active rather than hiding them", () => {
    expect(statusTone("SENT_TO_LAB")).toBe("active");
  });
});

describe("roleLabel", () => {
  it("names the speaker of each transcript turn", () => {
    expect(roleLabel("patient")).toBe("Patient");
    expect(roleLabel("kural")).toBe("Kural");
  });

  it("falls back to sentence case for other roles", () => {
    expect(roleLabel("nurse_note")).toBe("Nurse note");
  });
});

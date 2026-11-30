import { describe, expect, it } from "vitest";
import { sendGate } from "@/lib/adviceGate";
import type { AdviceDraft } from "@/lib/staffApi";

const DRAFT: AdviceDraft = {
  advice_en: "Paracetamol 650 thrice daily",
  advice_ta: "Paracetamol 650 தினமும் 3 வேளை",
  back_translation_en: "Take Paracetamol 650 three times daily",
  safety_issues: [],
  can_send: true,
};

describe("sendGate", () => {
  it("allows sending a fresh, checked draft", () => {
    expect(sendGate(DRAFT, DRAFT.advice_en, DRAFT.advice_ta)).toEqual({ canSend: true, reason: null, tamilEdited: false });
  });

  it("blocks when there is no draft", () => {
    expect(sendGate(null, "x", "y").canSend).toBe(false);
  });

  it("blocks when the English changed after drafting", () => {
    const gate = sendGate(DRAFT, "Paracetamol 500 thrice daily", DRAFT.advice_ta);
    expect(gate.canSend).toBe(false);
    expect(gate.reason).toMatch(/Draft again/);
  });

  it("blocks when the draft has no back-translation", () => {
    expect(sendGate({ ...DRAFT, back_translation_en: "  " }, DRAFT.advice_en, DRAFT.advice_ta).canSend).toBe(false);
  });

  it("blocks when the server flagged safety issues", () => {
    expect(sendGate({ ...DRAFT, can_send: false }, DRAFT.advice_en, DRAFT.advice_ta).canSend).toBe(false);
  });

  it("allows sending once the doctor edits a flagged draft, since the server re-checks on send", () => {
    const flagged = { ...DRAFT, advice_ta: "பராசெடமோல் 650 தினமும் 3 வேளை", can_send: false };
    expect(sendGate(flagged, DRAFT.advice_en, flagged.advice_ta).canSend).toBe(false);
    expect(sendGate(flagged, DRAFT.advice_en, DRAFT.advice_ta)).toEqual({
      canSend: true,
      reason: null,
      tamilEdited: true,
    });
  });

  it("allows an edited Tamil text but marks it as edited", () => {
    const gate = sendGate(DRAFT, DRAFT.advice_en, `${DRAFT.advice_ta}.`);
    expect(gate).toEqual({ canSend: true, reason: null, tamilEdited: true });
  });

  it("blocks empty Tamil", () => {
    expect(sendGate(DRAFT, DRAFT.advice_en, "   ").canSend).toBe(false);
  });
});

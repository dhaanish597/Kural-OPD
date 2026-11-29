import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NurseQueuePage from "@/app/nurse/page";
import { AdvicePanel } from "@/components/AdvicePanel";

describe("Phase 4 Staff UI", () => {
  beforeEach(() => {
    vi.stubGlobal("AudioContext", undefined);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("NurseQueuePage shows the red flag sound toggle, pins red-flag row, and dismisses", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            id: "rf-1",
            token_no: null,
            name: "Lakshmi",
            age: 58,
            status: "RED_FLAG",
            red_flag: true,
            alert_dismissed: false,
            chief_complaint_en: "chest pain",
            created_at: new Date().toISOString(),
          },
        ],
      })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ ok: true }) })
      .mockResolvedValueOnce({ ok: true, json: async () => [] });

    vi.stubGlobal("fetch", fetchMock);

    render(<NurseQueuePage />);
    await act(async () => {
      await Promise.resolve();
    });

    const toggle = screen.getByTestId("sound-toggle");
    expect(toggle.textContent).toContain("Turn on red flag sound");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    await act(async () => {
      fireEvent.click(toggle);
      await Promise.resolve();
    });
    expect(toggle.textContent).toContain("Red flag sound is on");
    expect(toggle.getAttribute("aria-pressed")).toBe("true");

    expect(screen.getByTestId("red-flag-row-rf-1")).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
      await Promise.resolve();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/encounters/rf-1/dismiss-alert",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("AdvicePanel blocks Send when safety_issues exist and renders QR when sent", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          advice_en: "Paracetamol 650 for 3 days",
          advice_ta: "மாத்திரை 3 நாளுக்கு சாப்பிடுங்க.",
          back_translation_en: "Take tablet for 3 days.",
          safety_issues: ["Missing numbers in Tamil advice: 650"],
          can_send: false,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          advice_en: "Paracetamol 650 for 3 days",
          advice_ta: "Paracetamol 650 மாத்திரை 3 நாளுக்கு சாப்பிடுங்க.",
          back_translation_en: "Take Paracetamol 650 tablet for 3 days.",
          safety_issues: [],
          can_send: true,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          advice_code: "AbCdEf123456",
          url: "http://localhost:3000/a/AbCdEf123456",
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <AdvicePanel
        encounterId="enc-1"
        pin=""
        initialEn="Paracetamol 650 for 3 days"
        initialTa={null}
        initialCode={null}
      />,
    );

    // 1. Draft with missing dose -> Send button disabled + safety blocker shown
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Draft Tamil/ }));
      await Promise.resolve();
    });
    expect(screen.getByTestId("safety-blocker")).toBeTruthy();
    expect((screen.getByTestId("send-advice-btn") as HTMLButtonElement).disabled).toBe(true);

    // 2. Clean draft -> back-translation visible, Send enabled -> QR box shown
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Draft Tamil/ }));
      await Promise.resolve();
    });
    expect(screen.getByTestId("back-translation")).toBeTruthy();
    expect((screen.getByTestId("send-advice-btn") as HTMLButtonElement).disabled).toBe(false);

    await act(async () => {
      fireEvent.click(screen.getByTestId("send-advice-btn"));
      await Promise.resolve();
    });
    expect(screen.getByTestId("advice-sent-box")).toBeTruthy();
    expect(screen.getByRole("link", { name: /AbCdEf123456/ })).toBeTruthy();
  });
});

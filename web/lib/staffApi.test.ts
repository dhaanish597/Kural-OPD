import { afterEach, describe, expect, it, vi } from "vitest";
import {
  dismissRedFlagAlert,
  draftAdviceAudio,
  draftAdviceText,
  fetchEncounterCard,
  fetchPublicAdvice,
  fetchQueue,
  sendAdvice,
} from "./staffApi";

describe("staffApi", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends X-Staff-Pin header on queue, dismiss, card, draft, and send calls", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await fetchQueue("1234");
    await dismissRedFlagAlert("e1", "1234");
    await fetchEncounterCard("e1", "1234");
    await draftAdviceText("e1", "Paracetamol 650", "1234");
    await draftAdviceAudio("e1", new Blob(["x"], { type: "audio/mp4" }), "1234");
    await sendAdvice("e1", "Paracetamol 650", "1234");
    await fetchPublicAdvice("code123");

    expect(fetchMock).toHaveBeenCalledTimes(7);
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ "X-Staff-Pin": "1234" });
    expect(fetchMock.mock.calls[6][0]).toBe("/api/advice/code123");
  });

  it("throws ApiError with detail message on HTTP error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 422,
        statusText: "Unprocessable Entity",
        json: async () => ({ detail: "Missing numbers: 650" }),
      }),
    );

    await expect(sendAdvice("e1", "bad")).rejects.toThrow("Missing numbers: 650");
  });
});

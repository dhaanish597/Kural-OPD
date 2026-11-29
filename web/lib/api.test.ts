import { afterEach, describe, expect, it, vi } from "vitest";
import { sendTimeout, sendTurn, startSession } from "./api";

const SAMPLE_REPLY = {
  session_id: "sess-1",
  reply: {
    text: "வணக்கம், நான் குரல்.",
    lang: "ta",
    audio_b64: null,
    audio_mime: "audio/wav",
  },
  heard_text: null,
  state: {
    phase: "CONSENT",
    current_slot: null,
    follow_ups_asked: 0,
    max_follow_ups: 8,
    token_no: null,
    red_flag: false,
    done: false,
  },
  providers_missing: [],
};

describe("api client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts a web session via POST /api/sessions", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => SAMPLE_REPLY,
    });
    vi.stubGlobal("fetch", fetchMock);

    const reply = await startSession("web");
    expect(reply.session_id).toBe("sess-1");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/sessions",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("uploads audio blob as FormData field 'audio' with mp4 filename for Safari", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => SAMPLE_REPLY,
    });
    vi.stubGlobal("fetch", fetchMock);

    const blob = new Blob(["mp4-data"], { type: "audio/mp4" });
    await sendTurn("sess-1", blob);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/sessions/sess-1/turns");
    expect(init.method).toBe("POST");
    expect(init.body).toBeInstanceOf(FormData);
    const file = (init.body as FormData).get("audio") as File;
    expect(file).toBeTruthy();
    expect(file.name).toBe("clip.mp4");
    expect((init.body as FormData).get("turn_id")).toBeNull();
  });

  it("sends the turn id so the server can recognise a retry", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => SAMPLE_REPLY });
    vi.stubGlobal("fetch", fetchMock);
    await sendTurn("sess-1", new Blob(["x"], { type: "audio/webm" }), undefined, "turn-7");
    const [, init] = fetchMock.mock.calls[0];
    expect((init.body as FormData).get("turn_id")).toBe("turn-7");
  });

  it("posts timeout stage via POST /api/sessions/{id}/timeout", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => SAMPLE_REPLY,
    });
    vi.stubGlobal("fetch", fetchMock);

    await sendTimeout("sess-1", "replay");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/sessions/sess-1/timeout",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ stage: "replay" }),
      }),
    );
  });
});

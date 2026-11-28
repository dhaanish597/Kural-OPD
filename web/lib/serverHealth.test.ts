import { describe, expect, it, vi } from "vitest";
import { bannerFromHealth, fetchBannerState } from "@/lib/serverHealth";

const ALL_OK = { status: "ok", db: true, providers: { stt: true, tts: true, llm: "gemini" } };
const NO_KEYS = { status: "ok", db: true, providers: { stt: false, tts: false, llm: null } };

describe("bannerFromHealth", () => {
  it("returns ok when every provider is configured", () => {
    expect(bannerFromHealth(ALL_OK)).toEqual({ kind: "ok" });
  });

  it("lists every missing provider when no keys are set", () => {
    expect(bannerFromHealth(NO_KEYS)).toEqual({ kind: "missing", missing: ["STT", "TTS", "LLM"] });
  });

  it("treats a malformed payload as api down instead of throwing", () => {
    expect(bannerFromHealth({ status: "ok" })).toEqual({ kind: "down" });
    expect(bannerFromHealth(null)).toEqual({ kind: "down" });
  });
});

describe("fetchBannerState", () => {
  it("calls the internal health URL without a trailing slash duplicate", async () => {
    const fetchFn = vi.fn().mockResolvedValue(new Response(JSON.stringify(NO_KEYS), { status: 200 }));
    const state = await fetchBannerState("http://api:8000/", fetchFn);
    expect(fetchFn.mock.calls[0][0]).toBe("http://api:8000/api/health");
    expect(state).toEqual({ kind: "missing", missing: ["STT", "TTS", "LLM"] });
  });

  it("returns down when the api responds with an error status", async () => {
    const fetchFn = vi.fn().mockResolvedValue(new Response("nope", { status: 503 }));
    expect(await fetchBannerState("http://api:8000", fetchFn)).toEqual({ kind: "down" });
  });

  it("returns down when the request fails or times out", async () => {
    const fetchFn = vi.fn().mockRejectedValue(new Error("ECONNREFUSED"));
    expect(await fetchBannerState("http://api:8000", fetchFn)).toEqual({ kind: "down" });
  });
});

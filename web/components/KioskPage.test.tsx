import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KioskClient } from "@/components/KioskClient";
import type { BannerState } from "@/lib/serverHealth";

const OK_BANNER: BannerState = { kind: "ok" };

function makeReply(overrides: Record<string, unknown> = {}) {
  return {
    session_id: "test-sess-1",
    reply: {
      text: "வணக்கம், நான் குரல். சரியா?",
      lang: "ta",
      audio_b64: null,
      audio_mime: "audio/wav",
      ...((overrides.reply as Record<string, unknown>) || {}),
    },
    heard_text: overrides.heard_text ?? null,
    state: {
      phase: "CONSENT",
      current_slot: null,
      follow_ups_asked: 0,
      max_follow_ups: 8,
      token_no: null,
      red_flag: false,
      done: false,
      ...((overrides.state as Record<string, unknown>) || {}),
    },
    providers_missing: overrides.providers_missing ?? [],
  };
}

class MockMediaRecorder {
  static isTypeSupported = () => true;
  state: "inactive" | "recording" = "inactive";
  mimeType = "audio/webm";
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  start() {
    this.state = "recording";
  }
  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["wav"], { type: this.mimeType }) });
    this.onstop?.();
  }
}

describe("KioskPage UI states", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("MediaRecorder", MockMediaRecorder);
    vi.stubGlobal("AudioContext", undefined);
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: vi.fn(() =>
          Promise.resolve({ getTracks: () => [{ stop: vi.fn() }] } as unknown as MediaStream),
        ),
      },
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("renders missing-key banner and disables mic when providers_missing is non-empty", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => makeReply({ providers_missing: ["stt", "tts", "llm"] }),
      }),
    );

    render(<KioskClient banner={OK_BANNER} />);
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByTestId("missing-keys-banner")).toBeTruthy();
    expect((screen.getByTestId("mic-button") as HTMLButtonElement).disabled).toBe(true);
  });

  it("shows the server-provided key banner while the session is still starting", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));

    render(<KioskClient banner={{ kind: "missing", missing: ["STT", "TTS", "LLM"] }} />);

    expect(screen.getByText(/Voice keys not set/)).toBeTruthy();
    expect(screen.getByText(/Starting Kural/)).toBeTruthy();
  });

  it("shows bilingual mic-denied guidance and Try again button when permission is denied", async () => {
    vi.mocked(navigator.mediaDevices.getUserMedia).mockRejectedValueOnce(
      new DOMException("denied", "NotAllowedError"),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: async () => makeReply() }),
    );

    render(<KioskClient banner={OK_BANNER} />);
    await act(async () => {
      await Promise.resolve();
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("mic-button"));
      await Promise.resolve();
    });

    expect(screen.getByTestId("mic-denied-banner")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Try again/ })).toBeTruthy();
  });

  it("triggers 6s replay and 15s final handoff timeouts", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => makeReply() })
      .mockResolvedValueOnce({
        ok: true,
        json: async () =>
          makeReply({ reply: { text: "இது எத்தனை நாளா இருக்கு?" }, state: { phase: "INTAKE" } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () =>
          makeReply({
            reply: { text: "பரவாயில்லை. நர்ஸ் உங்களுக்கு உதவுவாங்க." },
            state: { phase: "HANDOFF", done: true },
          }),
      });
    vi.stubGlobal("fetch", fetchMock);

    render(<KioskClient banner={OK_BANNER} />);
    await act(async () => {
      await Promise.resolve();
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(6100);
    });
    expect(screen.getByText("இது எத்தனை நாளா இருக்கு?")).toBeTruthy();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(15100);
    });
    expect(screen.getByTestId("handoff-screen")).toBeTruthy();
  });

  it("shows 3s slow notice and 25s retry notice on slow network turn", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => makeReply() })
      .mockImplementationOnce(() => new Promise(() => {}));
    vi.stubGlobal("fetch", fetchMock);

    render(<KioskClient banner={OK_BANNER} />);
    await act(async () => {
      await Promise.resolve();
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("mic-button"));
      await Promise.resolve();
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("mic-button"));
      await Promise.resolve();
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3100);
    });
    expect(screen.getByTestId("slow-notice")).toBeTruthy();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(22000);
    });
    expect(screen.getByTestId("retry-notice")).toBeTruthy();
  });

  it("transitions to red-flag emergency screen on escalation", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => makeReply() })
      .mockResolvedValueOnce({
        ok: true,
        json: async () =>
          makeReply({
            heard_text: "நெஞ்சு வலிக்குது",
            reply: { text: "இது அவசரமா இருக்கலாம்." },
            state: { phase: "ESCALATED", red_flag: true, done: true },
          }),
      });
    vi.stubGlobal("fetch", fetchMock);

    render(<KioskClient banner={OK_BANNER} />);
    await act(async () => {
      await Promise.resolve();
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("mic-button"));
      await Promise.resolve();
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("mic-button"));
      await Promise.resolve();
    });

    expect(screen.getByTestId("red-flag-screen")).toBeTruthy();
  });

  it("transitions to done token screen when intake finishes", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => makeReply() })
      .mockResolvedValueOnce({
        ok: true,
        json: async () =>
          makeReply({
            heard_text: "சரி",
            reply: { text: "உங்க டோக்கன் நம்பர் 1." },
            state: { phase: "DONE", token_no: 1, done: true },
          }),
      });
    vi.stubGlobal("fetch", fetchMock);

    render(<KioskClient banner={OK_BANNER} />);
    await act(async () => {
      await Promise.resolve();
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("mic-button"));
      await Promise.resolve();
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId("mic-button"));
      await Promise.resolve();
    });

    expect(screen.getByTestId("done-screen")).toBeTruthy();
    expect(screen.getByText("1")).toBeTruthy();
  });
});

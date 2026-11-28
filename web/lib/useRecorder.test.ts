import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pickSupportedMimeType, useRecorder } from "./useRecorder";

class MockMediaRecorder {
  static isTypeSupported = vi.fn((mime: string) => mime === "audio/mp4");
  state: "inactive" | "recording" = "inactive";
  mimeType: string;
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;

  constructor(_stream: MediaStream, opts?: { mimeType?: string }) {
    this.mimeType = opts?.mimeType || "audio/mp4";
  }

  start() {
    this.state = "recording";
  }

  stop() {
    if (this.state === "inactive") return;
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["audio-bytes"], { type: this.mimeType }) });
    this.onstop?.();
  }
}

let mockRmsValue = 0.0;

class MockAudioContext {
  createMediaStreamSource() {
    return { connect: vi.fn() };
  }
  createAnalyser() {
    return {
      fftSize: 256,
      getFloatTimeDomainData: (arr: Float32Array) => {
        arr.fill(mockRmsValue);
      },
    };
  }
  close = vi.fn(() => Promise.resolve());
}

describe("useRecorder", () => {
  const stopTrack = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    mockRmsValue = 0.0;
    stopTrack.mockReset();
    MockMediaRecorder.isTypeSupported.mockImplementation((m) => m === "audio/mp4");
    vi.stubGlobal("MediaRecorder", MockMediaRecorder);
    vi.stubGlobal("AudioContext", MockAudioContext);
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: vi.fn(() =>
          Promise.resolve({
            getTracks: () => [{ stop: stopTrack }],
          } as unknown as MediaStream),
        ),
      },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("picks Safari audio/mp4 when webm is unsupported", () => {
    expect(pickSupportedMimeType()).toBe("audio/mp4");
  });

  it("goes to denied when getUserMedia rejects (Review Focus 1)", async () => {
    vi.mocked(navigator.mediaDevices.getUserMedia).mockRejectedValueOnce(
      new DOMException("denied", "NotAllowedError"),
    );
    const onBlob = vi.fn();
    const { result } = renderHook(() => useRecorder({ onBlob }));

    await act(async () => {
      await result.current.start();
    });

    expect(result.current.state).toBe("denied");
    expect(onBlob).not.toHaveBeenCalled();
  });

  it("auto-stops after maxMs and emits blob", async () => {
    const onBlob = vi.fn();
    const { result } = renderHook(() =>
      useRecorder({ silenceMs: 1500, maxMs: 90000, onBlob }),
    );

    await act(async () => {
      await result.current.start();
    });
    expect(result.current.state).toBe("recording");

    act(() => {
      vi.advanceTimersByTime(90000);
    });

    expect(onBlob).toHaveBeenCalledTimes(1);
    expect(onBlob.mock.calls[0][0].type).toBe("audio/mp4");
    expect(stopTrack).toHaveBeenCalledTimes(1);
  });

  it("auto-stops after silenceMs of low level following >=400ms of speech", async () => {
    const onBlob = vi.fn();
    const { result } = renderHook(() =>
      useRecorder({ silenceMs: 1500, maxMs: 90000, onBlob }),
    );

    await act(async () => {
      await result.current.start();
    });

    // 500 ms of speech above 0.015 threshold
    mockRmsValue = 0.08;
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(onBlob).not.toHaveBeenCalled();

    // 1600 ms of silence below 0.015 threshold
    mockRmsValue = 0.002;
    act(() => {
      vi.advanceTimersByTime(1600);
    });

    expect(onBlob).toHaveBeenCalledTimes(1);
    expect(stopTrack).toHaveBeenCalledTimes(1);
  });
});

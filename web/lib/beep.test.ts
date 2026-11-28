import { afterEach, describe, expect, it, vi } from "vitest";
import {
  disableAlertSound,
  enableAlertSound,
  isAlertSoundEnabled,
  playAlertBeep,
} from "./beep";

describe("beep utility", () => {
  afterEach(() => {
    disableAlertSound();
    vi.unstubAllGlobals();
  });

  it("does not play before sound is enabled, then plays 3 pulses once enabled", async () => {
    const startMock = vi.fn();
    const stopMock = vi.fn();
    class FakeAudioCtx {
      state = "suspended";
      currentTime = 0;
      destination = {};
      resume = vi.fn(async () => {
        this.state = "running";
      });
      createOscillator = () => ({
        type: "sine",
        frequency: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
        start: startMock,
        stop: stopMock,
      });
      createGain = () => ({
        gain: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
      });
    }
    vi.stubGlobal("AudioContext", FakeAudioCtx);

    expect(isAlertSoundEnabled()).toBe(false);
    expect(playAlertBeep()).toBe(false);

    await enableAlertSound();
    expect(isAlertSoundEnabled()).toBe(true);
    expect(playAlertBeep()).toBe(true);
    expect(startMock).toHaveBeenCalledTimes(3);
    expect(stopMock).toHaveBeenCalledTimes(3);
  });
});

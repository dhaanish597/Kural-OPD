import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SessionReply } from "@/lib/api";
import { useKioskAudio } from "@/lib/useKioskAudio";

class FakeAudio {
  static instances: FakeAudio[] = [];
  static playResult: () => Promise<void> = () => Promise.resolve();
  src: string;
  currentTime = 5;
  paused = true;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(src: string) {
    this.src = src;
    FakeAudio.instances = [...FakeAudio.instances, this];
  }
  play() {
    this.paused = false;
    return FakeAudio.playResult();
  }
  pause() {
    this.paused = true;
  }
}

function reply(audio: string | null): SessionReply {
  return {
    session_id: "s1",
    reply: { text: "hi", lang: "ta", audio_b64: audio, audio_mime: "audio/wav" },
    heard_text: null,
    state: {
      phase: "INTAKE", current_slot: null, follow_ups_asked: 0, max_follow_ups: 8,
      token_no: null, red_flag: false, done: false,
    },
    providers_missing: [],
  } as SessionReply;
}

describe("useKioskAudio", () => {
  afterEach(() => {
    FakeAudio.instances = [];
    FakeAudio.playResult = () => Promise.resolve();
    vi.unstubAllGlobals();
  });

  it("speaks a reply and stops speaking when the clip ends", async () => {
    vi.stubGlobal("Audio", FakeAudio);
    const { result } = renderHook(() => useKioskAudio());
    await act(async () => result.current.playReplyAudio(reply("QUJD")));
    expect(result.current.speaking).toBe(true);
    expect(FakeAudio.instances[0].src).toBe("data:audio/wav;base64,QUJD");

    act(() => FakeAudio.instances[0].onended?.());
    expect(result.current.speaking).toBe(false);
  });

  it("asks for a tap when autoplay is blocked, then plays on unlock", async () => {
    vi.stubGlobal("Audio", FakeAudio);
    FakeAudio.playResult = () => Promise.reject(new Error("NotAllowedError"));
    const { result } = renderHook(() => useKioskAudio());
    await act(async () => result.current.playReplyAudio(reply("QUJD")));
    expect(result.current.needsAudioTap).toBe(true);
    expect(result.current.speaking).toBe(false);

    FakeAudio.playResult = () => Promise.resolve();
    await act(async () => result.current.unlockAudio());
    expect(result.current.needsAudioTap).toBe(false);
    expect(result.current.speaking).toBe(true);
  });

  it("stopAudio pauses and rewinds the current clip", async () => {
    vi.stubGlobal("Audio", FakeAudio);
    const { result } = renderHook(() => useKioskAudio());
    await act(async () => result.current.playReplyAudio(reply("QUJD")));
    act(() => result.current.stopAudio());
    expect(FakeAudio.instances[0].paused).toBe(true);
    expect(FakeAudio.instances[0].currentTime).toBe(0);
    expect(result.current.speaking).toBe(false);
  });

  it("does nothing audible for a reply without audio", async () => {
    vi.stubGlobal("Audio", FakeAudio);
    const { result } = renderHook(() => useKioskAudio());
    await act(async () => result.current.playReplyAudio(reply(null)));
    expect(FakeAudio.instances).toHaveLength(0);
    expect(result.current.speaking).toBe(false);
  });
});

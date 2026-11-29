import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentWorkflow } from "@/components/VoiceStory";
import { LiquidVoiceReveal } from "@/components/VoiceReveal";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("voice story", () => {
  it("explains patient confirmation and the clinician handoff accessibly", () => {
    vi.stubGlobal("requestAnimationFrame", vi.fn(() => 1));
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    render(<><LiquidVoiceReveal /><AgentWorkflow /></>);

    expect(screen.getByRole("heading", { name: "Listen for what matters." })).toBeTruthy();
    expect(screen.getByRole("group", { name: /Illustration of Tamil patient speech becoming details/i })).toBeTruthy();
    expect(screen.getByRole("group", { name: /illustrative explanation of Kural's voice intake workflow/i })).toBeTruthy();
    expect(screen.getByText(/Confirmed by patient before handoff/)).toBeTruthy();
    expect(screen.getByText(/clinicians make care decisions/i)).toBeTruthy();
  });

  it("supports arrow-key navigation for the liquid reveal", () => {
    vi.stubGlobal("requestAnimationFrame", vi.fn(() => 1));
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    render(<LiquidVoiceReveal />);

    const reveal = screen.getByRole("group", { name: /Illustration of Tamil patient speech becoming details/i });
    const event = new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true });
    fireEvent(reveal, event);

    expect(event.defaultPrevented).toBe(true);
    expect(reveal.classList.contains("has-reveal")).toBe(true);
  });
});

import { expect, Page, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const SHOTS_DIR = path.resolve(__dirname, "../test-results/screenshots");

function ensureShotsDir() {
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
}

async function shotBothViewports(page: Page, name: string) {
  ensureShotsDir();
  for (const [label, width, height] of [
    ["375", 375, 812],
    ["1440", 1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.screenshot({ path: path.join(SHOTS_DIR, `${name}-${label}.png`), fullPage: true });
  }
}

function makeReply(overrides: Record<string, unknown> = {}) {
  return {
    session_id: "e2e-session-1",
    reply: {
      text: "வணக்கம், நான் குரல். டாக்டருக்கு உங்க உடம்பு பத்தி சொல்ல உதவுவேன். இது பதிவு ஆகும், டாக்டர் மட்டும் கேப்பாங்க. சரியா?",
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

test.describe("Kural OPD Kiosk E2E", () => {
  test("1. Full intake with fake mic audio capture (idle, recording, thinking, done)", async ({ page }) => {
    let turnCount = 0;
    await page.route("**/api/sessions", async (route) => {
      await route.fulfill({ json: makeReply() });
    });
    await page.route("**/api/sessions/*/turns", async (route) => {
      turnCount += 1;
      // Delay turn 1 slightly so we can observe & screenshot the 'thinking' state
      if (turnCount === 1) {
        await new Promise((r) => setTimeout(r, 400));
        await route.fulfill({
          json: makeReply({
            heard_text: "ஆமா சரி",
            reply: { text: "என்ன பிரச்சனைன்னு உங்க வார்த்தையிலேயே சொல்லுங்க." },
            state: { phase: "INTAKE", current_slot: "chief_complaint", follow_ups_asked: 2 },
          }),
        });
      } else if (turnCount === 2) {
        await route.fulfill({
          json: makeReply({
            heard_text: "2 நாளா fever இருக்கு",
            reply: { text: "முருகன் ஐயா, உங்களுக்கு 2 நாளா காய்ச்சல் இருக்கு, சரியா?" },
            state: { phase: "READBACK", current_slot: null, follow_ups_asked: 4 },
          }),
        });
      } else {
        await route.fulfill({
          json: makeReply({
            heard_text: "சரி",
            reply: { text: "உங்க டோக்கன் நம்பர் 1. உட்காருங்க, டாக்டர் கூப்பிடுவாங்க." },
            state: { phase: "DONE", token_no: 1, done: true },
          }),
        });
      }
    });

    await page.goto("/kiosk");
    const mic = page.getByTestId("mic-button");
    await expect(mic).toHaveAttribute("data-state", "idle");
    await shotBothViewports(page, "01-idle");

    // Tap to start recording with Chromium fake Tamil WAV capture
    await mic.click();
    await expect(mic).toHaveAttribute("data-state", "recording");
    await shotBothViewports(page, "02-recording");

    // Tap again to stop and upload -> thinking state -> INTAKE
    await mic.click();
    await expect(mic).toHaveAttribute("data-state", "thinking");
    await shotBothViewports(page, "03-thinking");
    await expect(page.getByText("என்ன பிரச்சனைன்னு உங்க வார்த்தையிலேயே சொல்லுங்க.")).toBeVisible();

    // Turn 2 -> READBACK
    await mic.click();
    await expect(mic).toHaveAttribute("data-state", "recording");
    await mic.click();
    await expect(page.getByText(/சரியா\?/)).toBeVisible();

    // Turn 3 -> DONE token 1
    await mic.click();
    await expect(mic).toHaveAttribute("data-state", "recording");
    await mic.click();
    await expect(page.getByTestId("done-screen")).toBeVisible();
    await expect(page.getByText("உங்க டோக்கன் நம்பர் 1.")).toBeVisible();
    await shotBothViewports(page, "04-done-token");
  });

  test("2. Voice correction updates a single field and finishes", async ({ page }) => {
    let stepIdx = 0;
    await page.route("**/api/sessions", async (route) => {
      await route.fulfill({
        json: makeReply({
          reply: { text: "முருகன் ஐயா, அலர்ஜி இல்ல, சரியா?" },
          state: { phase: "READBACK", follow_ups_asked: 6 },
        }),
      });
    });
    await page.route("**/api/sessions/*/turns", async (route) => {
      stepIdx += 1;
      if (stepIdx === 1) {
        await route.fulfill({
          json: makeReply({
            heard_text: "இல்ல",
            reply: { text: "எது தப்பு? சரியானதை சொல்லுங்க." },
            state: { phase: "CORRECTION" },
          }),
        });
      } else {
        await route.fulfill({
          json: makeReply({
            heard_text: "இல்ல, allergy இருக்கு, penicillin",
            reply: { text: "allergies: ['penicillin']. சரியா?" },
            state: { phase: "READBACK" },
          }),
        });
      }
    });

    await page.goto("/kiosk");
    const mic = page.getByTestId("mic-button");
    await mic.click();
    await mic.click();
    await expect(page.getByText("எது தப்பு? சரியானதை சொல்லுங்க.")).toBeVisible();

    await mic.click();
    await mic.click();
    await expect(page.getByText(/penicillin/)).toBeVisible();
  });

  test("3. Red flag escalation shows full-bleed emergency screen", async ({ page }) => {
    await page.route("**/api/sessions", async (route) => {
      await route.fulfill({ json: makeReply() });
    });
    await page.route("**/api/sessions/*/turns", async (route) => {
      await route.fulfill({
        json: makeReply({
          heard_text: "அம்மா நெஞ்சு வலிக்குது",
          reply: {
            text: "இது அவசரமா இருக்கலாம். உடனே எமர்ஜென்சி டெஸ்க்குக்கு போங்க. நர்ஸ்கிட்ட சொல்லிட்டேன்.",
          },
          state: { phase: "ESCALATED", red_flag: true, done: true },
        }),
      });
    });

    await page.goto("/kiosk");
    const mic = page.getByTestId("mic-button");
    await mic.click();
    await mic.click();
    await expect(page.getByTestId("red-flag-screen")).toBeVisible();
    await shotBothViewports(page, "05-red-flag");
  });

  test("4. Mic permission denied shows bilingual guidance and Try again button", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "mediaDevices", {
        configurable: true,
        value: {
          getUserMedia: () => Promise.reject(new DOMException("denied", "NotAllowedError")),
        },
      });
    });
    await page.route("**/api/sessions", async (route) => {
      await route.fulfill({ json: makeReply() });
    });

    await page.goto("/kiosk");
    await page.getByTestId("mic-button").click();
    await expect(page.getByTestId("mic-denied-banner")).toBeVisible();
    await expect(page.getByRole("button", { name: /Try again/ })).toBeVisible();
    await shotBothViewports(page, "06-mic-denied");
  });

  test("5. Silence timeout triggers replay at 6s and handoff at 15s", async ({ page }) => {
    await page.clock.install();
    const stages: string[] = [];
    await page.route("**/api/sessions", async (route) => {
      await route.fulfill({ json: makeReply() });
    });
    await page.route("**/api/sessions/*/timeout", async (route) => {
      const body = route.request().postDataJSON() as { stage: string };
      stages.push(body.stage);
      if (body.stage === "replay") {
        await route.fulfill({
          json: makeReply({ reply: { text: "இது எத்தனை நாளா இருக்கு?" }, state: { phase: "INTAKE" } }),
        });
      } else {
        await route.fulfill({
          json: makeReply({
            reply: { text: "பரவாயில்லை. நர்ஸ் உங்களுக்கு உதவுவாங்க." },
            state: { phase: "HANDOFF", done: true },
          }),
        });
      }
    });

    await page.goto("/kiosk");
    await expect(page.getByTestId("mic-button")).toBeVisible();

    await page.clock.runFor(6100);
    await expect(page.getByText("இது எத்தனை நாளா இருக்கு?")).toBeVisible();

    await page.clock.runFor(15100);
    await expect(page.getByTestId("handoff-screen")).toBeVisible();
    expect(stages).toEqual(["replay", "final"]);
    await shotBothViewports(page, "07-timeout-handoff");
  });
});

import { expect, test } from "@playwright/test";
import { shotBothViewports } from "./shots";

// Runs against a real stack with seeded synthetic data (scripts/seed_demo.py, SEED_DEMO=1):
//   E2E_BASE_URL=http://localhost:3000 npx playwright test e2e/full-loop.spec.ts
// The advice draft and send step calls the LLM and TTS, so it only runs with E2E_LIVE=1.
test.skip(!process.env.E2E_BASE_URL, "needs a running stack: set E2E_BASE_URL");

test.describe("Staff loop on a real stack", () => {
  test("landing presents three role entries and the missing-keys banner", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Care begins with your voice");
    const roles = page.getByRole("navigation", { name: "Choose your role" });
    for (const name of ["Patient / Kiosk", "Nurse", "Doctor"]) {
      await expect(roles.getByRole("link", { name, exact: true })).toBeInViewport();
    }
    await expect(page.getByTestId("key-banner")).toBeVisible();
    await shotBothViewports(page, "10-landing");
    await page.setViewportSize({ width: 1440, height: 900 });
    await roles.getByRole("link", { name: "Nurse", exact: true }).click();
    await expect(page).toHaveURL(/\/nurse$/);
    await page.goto("/");
    await roles.getByRole("link", { name: "Patient / Kiosk", exact: true }).click();
    await expect(page).toHaveURL(/\/kiosk$/);
  });

  test("Doctor entry opens the queue, pins the red flag and opens the selected doctor card", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation", { name: "Choose your role" }).getByRole("link", { name: "Doctor", exact: true }).click();
    await expect(page).toHaveURL(/\/nurse$/);
    const redFlag = page.getByText(/Demo Red Flag/).first();
    await expect(redFlag).toBeVisible();
    await expect(page.getByText(/Demo Patient 1/).first()).toBeVisible();
    await shotBothViewports(page, "11-nurse-queue");

    await page.getByRole("link", { name: /Demo Patient 1/ }).first().click();
    await expect(page).toHaveURL(/\/doctor\//);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Demo Patient 1");
    await expect(page.getByText(/fever and cough/i).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Tamil Advice Voice Note" })).toBeVisible();
    await shotBothViewports(page, "12-doctor-card");
  });

  test("red-flag doctor card shows the alert strip", async ({ page }) => {
    await page.goto("/nurse");
    await page.getByRole("link", { name: /Demo Red Flag/ }).first().click();
    await expect(page.getByTestId("doctor-red-flag-strip")).toBeVisible();
    await shotBothViewports(page, "13-doctor-red-flag");
  });

  test("advice draft, send and patient page", async ({ page }) => {
    test.skip(!process.env.E2E_LIVE, "calls paid LLM and TTS: set E2E_LIVE=1");
    await page.goto("/nurse");
    await page.getByRole("link", { name: /Demo Patient 1/ }).first().click();
    await page.getByRole("textbox").first().fill("Paracetamol 650 thrice daily after food for 3 days");
    await page.getByRole("button", { name: /Draft|Translate/i }).first().click();
    await expect(page.getByTestId("back-translation")).toBeVisible({ timeout: 30_000 });
    await page.getByTestId("send-advice-btn").click();
    const sent = page.getByTestId("advice-sent-box");
    await expect(sent).toBeVisible({ timeout: 30_000 });
    const href = await sent.getByRole("link").first().getAttribute("href");
    expect(href).toMatch(/\/a\//);
    await page.goto(href ?? "/");
    await expect(page.getByTestId("public-advice-page")).toBeVisible();
    await shotBothViewports(page, "14-patient-advice");
  });
});

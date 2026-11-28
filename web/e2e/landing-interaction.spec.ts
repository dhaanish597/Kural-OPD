import { expect, test } from "@playwright/test";

test("the illustrated journey responds to pointer and section selection", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const scene = page.getByTestId("ascii-scene");
  await expect(scene).toBeVisible();
  const before = await scene.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await scene.hover();
  await expect(scene).toHaveAttribute("data-interaction", "active");
  const after = await scene.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  expect(after).not.toBe(before);
  const initialScroll = await scene.getAttribute("data-scroll");
  await page.locator("#journey").scrollIntoViewIfNeeded();
  await expect(scene).not.toHaveAttribute("data-scroll", initialScroll ?? "0");
  await page.getByRole("button", { name: /share/i }).click();
  await expect(page.getByText(/doctor.reviewed advice/i).first()).toBeVisible();
});

test("landing remains usable with reduced motion and a narrow viewport", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect(page.getByRole("link", { name: /start voice intake/i }).first()).toHaveAttribute("href", "/kiosk");
  await expect(page.getByTestId("ascii-scene")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

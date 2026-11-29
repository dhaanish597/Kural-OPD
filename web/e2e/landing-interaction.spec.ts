import { expect, test, type Page } from "@playwright/test";

const entries = [
  ["Patient / Kiosk", "/kiosk"], ["Nurse", "/nurse"], ["Doctor", "/nurse"],
] as const;

for (const [width, height] of [[375, 667], [1440, 900], [1366, 650], [844, 390], [568, 320]]) {
  test(`all role entry points fit the first viewport at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const hero = page.getByRole("region", { name: /care begins/i });
    for (const [name, href] of entries) {
      const entry = hero.getByRole("link", { name, exact: true });
      await expect(entry).toHaveAttribute("href", href);
      await expect(entry).toBeInViewport({ ratio: 1 });
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test("the lens reveals the illustrated source and opens by keyboard", async ({ page }) => {
  await page.goto("/");
  const scene = page.getByTestId("ascii-scene");
  const box = await scene.boundingBox();
  if (!box) throw new Error("Hero canvas is missing");
  const spot = { x: Math.round(box.width * .75), y: Math.round(box.height * .65) };
  const alpha = () => scene.evaluate((canvas: HTMLCanvasElement, { x, y }) => {
    const ctx = canvas.getContext("2d");
    const ratio = canvas.width / canvas.clientWidth;
    return ctx?.getImageData(x * ratio, y * ratio, 1, 1).data[3] ?? 0;
  }, spot);
  expect(await alpha()).toBeLessThan(230);
  await scene.hover({ position: spot });
  await expect(scene).toHaveAttribute("data-reveal", "ready");
  await expect.poll(alpha).toBeGreaterThan(245);
  const toggle = page.getByRole("button", { name: /reveal the voice layer/i });
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#voice-layer-example")).toBeVisible();
});

async function scrub(page: Page, stage: number, beat: number) {
  await page.getByTestId("journey-track").evaluate((track, { stage, beat }) => {
    const pinned = track.querySelector<HTMLElement>('[data-testid="journey-pinned"]');
    if (!pinned) throw new Error("Journey's sticky panel is missing");
    const top = track.getBoundingClientRect().top + scrollY - Number.parseFloat(getComputedStyle(pinned).top);
    const travel = track.getBoundingClientRect().height - pinned.offsetHeight;
    scrollTo({ top: top + travel * ((stage * 3 + beat + .5) / 18), behavior: "instant" });
  }, { stage, beat });
  const journey = page.locator("#journey");
  await expect(journey).toHaveAttribute("data-stage", String(stage));
  await expect(journey).toHaveAttribute("data-beat", String(beat));
}

test("six-stage scroll scrubs forward and back with independent work cursors", async ({ page }) => {
  await page.goto("/");
  for (const stage of [0, 1, 2, 3, 4, 5, 4]) await scrub(page, stage, 1);
  await scrub(page, 2, 1);
  const cursors = [page.getByTestId("journey-cursor-extract"), page.getByTestId("journey-cursor-safety")];
  const transform = (cursor: typeof cursors[number]) => cursor.evaluate((node) => (node as HTMLElement).style.transform);
  for (const cursor of cursors) await expect(cursor).toHaveAttribute("data-active", "true");
  const before = await Promise.all(cursors.map(transform));
  expect(before[0]).not.toBe(before[1]);
  await scrub(page, 2, 2);
  for (const [index, cursor] of cursors.entries()) await expect.poll(() => transform(cursor)).not.toBe(before[index]);
  await scrub(page, 0, 0);
});

test("reduced motion shows a readable workflow and the voice layer remains available", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect(page.getByTestId("journey-pinned")).toBeHidden();
  await expect(page.getByText("Patient confirmation", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Care speaks her language." }).first()).toBeVisible();
  await page.getByRole("button", { name: /reveal the voice layer/i }).click();
  await expect(page.locator("#voice-layer-example")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("decorative motion can be paused and the landing makes no microphone requests", async ({ page, context }) => {
  await context.clearPermissions();
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => {
      document.documentElement.dataset.microphoneRequested = "true";
      return Promise.reject(new DOMException("Blocked in landing test", "NotAllowedError"));
    };
  });
  await page.goto("/");
  const motion = page.getByRole("button", { name: /pause decorative motion/i });
  await motion.click();
  await expect(motion).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("ascii-clouds")).toHaveCSS("animation-play-state", "paused");
  await expect(page.getByTestId("journey-pinned")).toBeHidden();
  await expect(page.locator("html")).not.toHaveAttribute("data-microphone-requested", "true");
  await motion.click();
  await expect(page.getByTestId("journey-pinned")).toBeVisible();
});

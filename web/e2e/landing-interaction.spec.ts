import { expect, test, type Page } from "@playwright/test";

const entries = [
  ["Patient / Kiosk", "/kiosk"], ["Nurse", "/nurse"], ["Doctor", "/nurse"],
] as const;

for (const [width, height] of [[320, 568], [375, 667], [1440, 900], [1366, 650], [844, 390], [568, 320]]) {
  test(`all role entry points fit the first viewport at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const hero = page.getByRole("region", { name: /care begins/i });
    for (const [name, href] of entries) {
      const entry = hero.getByRole("link", { name, exact: true });
      await expect(entry).toHaveAttribute("href", href);
      await expect(entry).toBeInViewport({ ratio: 1 });
      const box = await entry.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(height > 560 ? 72 : 54);
    }
    await expect(page.getByRole("button", { name: /pause decorative motion/i })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test("the hero lens reveals the illustration without text or a reveal button", async ({ page }) => {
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
  await expect(page.getByRole("button", { name: /reveal the voice layer/i })).toHaveCount(0);
  await expect(page.getByText(/example transcript|follow one patient/i)).toHaveCount(0);
  await expect(page.getByText("சொல்லுங்க.", { exact: true })).toHaveCount(0);
});

test("the care-team portraits have a separate liquid reveal", async ({ page }) => {
  await page.goto("/");
  const canvas = page.getByTestId("care-art-reveal");
  await canvas.hover({ position: { x: 120, y: 150 } });
  await expect(canvas).toHaveAttribute("data-reveal", "ready");
  await page.getByRole("group", { name: "Choose a workflow preview" }).getByRole("button", { name: "Doctor" }).click();
  await expect(page.getByRole("link", { name: /choose an encounter/i })).toHaveAttribute("href", "/nurse");
});

test("the background ribbon runs from top-left to bottom-right with alternating sweeps", async ({ page }) => {
  await page.goto("/");
  const ribbon = page.getByTestId("voice-thread");
  const path = ribbon.locator("path[data-ribbon-route]");
  await expect(path).toBeAttached();
  const shape = await path.evaluate((element: SVGPathElement) => {
    const { width, height } = element.ownerSVGElement!.viewBox.baseVal;
    const length = element.getTotalLength();
    const points = Array.from({ length: 25 }, (_, i) => element.getPointAtLength(length * i / 24));
    return {
      start: [points[0].x / width, points[0].y / height],
      end: [points[24].x / width, points[24].y / height],
      reverses: points.some((point, index) => index > 0 && points[index - 1].x - point.x > width * .12),
    };
  });
  expect(shape.start[0]).toBeLessThan(.15);
  expect(shape.start[1]).toBeLessThan(.03);
  expect(shape.end[0]).toBeGreaterThan(.9);
  expect(shape.end[1]).toBeGreaterThan(.95);
  expect(shape.reverses).toBe(true);
  await expect(ribbon.locator("textPath").first()).toContainText("In my own words");
  await expect(ribbon.locator("path[data-ribbon-bars]")).toHaveAttribute("d", /M.+[lL]/);
  await expect(ribbon).toHaveCSS("pointer-events", "none");
});

test("the opening lettering clears the journey heading on tablets", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 780 });
  await page.goto("/");
  const ribbon = page.getByTestId("voice-thread");
  await expect(ribbon).toHaveAttribute("data-ribbon-ready", "true");
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const words = await ribbon.locator("text").boundingBox();
  const heading = await page.getByRole("heading", { name: "Follow the voice." }).boundingBox();
  expect(words && heading && words.y + words.height).toBeLessThan(heading?.y ?? 0);
});

test("the ribbon glint follows the page and switches off when motion is paused", async ({ page }) => {
  await page.goto("/");
  const pulse = page.getByTestId("voice-thread").locator("path[data-ribbon-pulse]");
  await expect(pulse).toBeAttached();
  const position = () => pulse.evaluate((el) => Number.parseFloat(getComputedStyle(el).strokeDashoffset));
  const start = await position();
  await page.locator("#care-team").evaluate((node) => node.scrollIntoView({ behavior: "instant" }));
  await expect.poll(position).toBeLessThan(start - 25);
  await page.getByRole("button", { name: /pause decorative motion/i }).click();
  await expect(pulse).toBeHidden();
  await expect(page.getByTestId("voice-thread")).toBeVisible();
});

test.describe("touch artwork", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 667 } });

  test("a tap on artwork reveals the source without an overlay control", async ({ page }) => {
    await page.goto("/");
    const canvas = page.getByTestId("ascii-scene");
    await canvas.tap({ position: { x: 90, y: 85 } });
    await expect(canvas).toHaveAttribute("data-reveal", "ready");
  });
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

test("reduced motion shows a readable workflow with static artwork", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect(page.getByTestId("journey-pinned")).toBeHidden();
  await expect(page.getByText("Patient confirmation", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Care speaks her language." }).first()).toBeVisible();
  await expect(page.getByTestId("ascii-scene")).toHaveAttribute("data-reveal", "idle");
  const ribbon = page.getByTestId("voice-thread");
  await expect(ribbon).toBeVisible();
  await expect(ribbon.locator("path[data-ribbon-pulse]")).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("very narrow screens keep the full advice step readable", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 667 });
  await page.goto("/");
  await expect(page.getByTestId("journey-pinned")).toBeHidden();
  await expect(page.getByRole("heading", { name: "Care speaks her language." }).first()).toBeVisible();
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

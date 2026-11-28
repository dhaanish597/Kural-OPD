import type { Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const SHOTS_DIR = path.resolve(__dirname, "../test-results/screenshots");

const VIEWPORTS = [
  ["375", 375, 812],
  ["1440", 1440, 900],
] as const;

/** Full-page screenshots at phone and desktop widths, named <name>-375.png and <name>-1440.png. */
export async function shotBothViewports(page: Page, name: string): Promise<void> {
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  for (const [label, width, height] of VIEWPORTS) {
    await page.setViewportSize({ width, height });
    await page.screenshot({ path: path.join(SHOTS_DIR, `${name}-${label}.png`), fullPage: true });
  }
}

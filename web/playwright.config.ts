import { defineConfig, devices } from "@playwright/test";

// Mocked UI specs (kiosk.spec.ts) start their own production server on PORT.
// full-loop.spec.ts runs against a real stack: set E2E_BASE_URL (for example http://localhost:3000).
const PORT = 3199;
const realStack = Boolean(process.env.E2E_BASE_URL);

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./test-results/artifacts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? `http://127.0.0.1:${PORT}`,
    trace: "retain-on-failure",
    permissions: ["microphone"],
    launchOptions: {
      args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
    },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: realStack
    ? undefined
    : {
        command: `npx next start -H 127.0.0.1 -p ${PORT}`,
        url: `http://127.0.0.1:${PORT}`,
        reuseExistingServer: false,
        timeout: 60_000,
        // Closed port: the server-side health check fails fast and the banner shows "API down".
        env: { API_INTERNAL_URL: "http://127.0.0.1:9" },
      },
});

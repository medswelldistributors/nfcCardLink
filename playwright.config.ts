import { defineConfig } from "@playwright/test";

// Smoke scenarios (brief Phase 13). Uses the installed Google Chrome.
//   BASE_URL=http://localhost:3398 npx playwright test                 (S1–S9, nginx container with live data)
//   BASE_URL=http://localhost:3397 npx playwright test tests/smoke/s10  (emulator build)
//   BASE_URL=http://localhost:3301 npx playwright test tests/smoke/s11  (next dev:emulator)
export default defineConfig({
  testDir: "tests/smoke",
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  use: {
    channel: "chrome",
    baseURL: process.env.BASE_URL ?? "http://localhost:3398",
  },
});

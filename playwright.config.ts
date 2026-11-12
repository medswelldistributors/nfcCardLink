import { defineConfig } from "@playwright/test";

// Smoke scenarios (brief Phase 13). Uses the installed Google Chrome. Each project has its own target, so
// `npm run test:smoke` runs every scenario against the right server, and S10/S11 never touch live data:
//   container       S1–S9  docker compose up -d                          http://localhost:3398 (live data, read-only)
//   emulator-build  S10    npm run build:emulator + compose "preview"    http://localhost:3397
//   emulator-dev    S11    npm run dev:emulator                          http://localhost:3301
// One target only: npm run test:smoke -- --project=container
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
  projects: [
    { name: "container", testMatch: /\/s[1-9]-[^/]*\.spec\.ts$/ },
    { name: "emulator-build", testMatch: /\/s10-[^/]*\.spec\.ts$/, use: { baseURL: "http://localhost:3397" } },
    { name: "emulator-dev", testMatch: /\/s11-[^/]*\.spec\.ts$/, use: { baseURL: "http://localhost:3301" } },
  ],
});

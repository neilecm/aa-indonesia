import { defineConfig } from "@playwright/test";

const useWebkit = process.env.PLAYWRIGHT_BROWSER === "webkit";

export default defineConfig({
  testDir: "./tests",
  testMatch: /.*\.spec\.ts/,
  workers: 1,
  timeout: 180_000,
  use: {
    baseURL: process.env.E2E_BASE_URL || "http://localhost:3000",
    headless: true,
    ...(useWebkit
      ? { browserName: "webkit" as const }
      : {
          browserName: "chromium" as const,
          launchOptions: {
            executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
          },
        }),
  },
});

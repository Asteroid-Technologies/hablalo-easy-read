import { defineConfig, devices } from "@playwright/test";
import baseConfig from "./playwright.config.js";

export default defineConfig({
  ...baseConfig,
  testMatch: "**/live.spec.ts",
  projects: [
    {
      name: "live",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
  ],
});

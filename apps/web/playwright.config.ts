/// <reference types="node" />
import { env } from "node:process";
import { defineConfig, devices, type Project } from "@playwright/test";

const PORT = 4327;
const BASE_URL = `http://127.0.0.1:${String(PORT)}`;
const IS_CI = Boolean(env.CI);
const SMOKE = /@smoke/;

const MOBILE_VIEWPORT = { width: 390, height: 844 };
const DESKTOP_VIEWPORT = { width: 1280, height: 800 };
const SINGLE_VIEWPORT_SPECS = ["**/overflow.spec.ts", "**/live.spec.ts"];

const chromiumProjects: Project[] = [
  {
    name: "chromium-390",
    testIgnore: SINGLE_VIEWPORT_SPECS,
    use: {
      ...devices["Desktop Chrome"],
      viewport: MOBILE_VIEWPORT,
      isMobile: true,
      hasTouch: true,
    },
  },
  {
    name: "chromium-1280",
    testIgnore: "**/live.spec.ts",
    use: { ...devices["Desktop Chrome"], viewport: DESKTOP_VIEWPORT },
  },
];

function smokeProjects(browser: "firefox" | "webkit"): Project[] {
  const device = browser === "firefox" ? devices["Desktop Firefox"] : devices["Desktop Safari"];
  return [
    {
      name: `${browser}-390`,
      grep: SMOKE,
      testIgnore: SINGLE_VIEWPORT_SPECS,
      use: { ...device, viewport: MOBILE_VIEWPORT },
    },
    {
      name: `${browser}-1280`,
      grep: SMOKE,
      testIgnore: SINGLE_VIEWPORT_SPECS,
      use: { ...device, viewport: DESKTOP_VIEWPORT },
    },
  ];
}

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.ts",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: IS_CI,
  retries: IS_CI ? 1 : 0,
  ...(IS_CI ? { workers: 2 } : {}),
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [["list"], ["html", { open: "never", outputFolder: "./playwright-report" }]],
  use: {
    baseURL: BASE_URL,
    locale: "es-AR",
    timezoneId: "America/Argentina/Buenos_Aires",
    serviceWorkers: "block",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [...chromiumProjects, ...smokeProjects("firefox"), ...smokeProjects("webkit")],
  webServer: {
    command: `pnpm exec vite build && pnpm exec vite preview --host 127.0.0.1 --port ${String(PORT)} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: !IS_CI,
    timeout: 120_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});

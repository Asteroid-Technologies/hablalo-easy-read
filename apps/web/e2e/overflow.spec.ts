import type { Page } from "@playwright/test";
import { expect, test, type StoredPrefs } from "./fixtures";
import { expectResultLines, openHome, openPanel, panel, waitForFonts } from "./support/app";
import { example, msg, type Lang } from "./support/i18n";
import { horizontalOverflow } from "./support/layout";

const SIZES = [
  [320, 640],
  [375, 667],
  [390, 844],
  [560, 800],
  [561, 800],
  [760, 800],
  [761, 800],
  [1280, 800],
  [1920, 1080],
  [844, 390],
] as const;

const PREF_SETS: readonly { readonly name: string; readonly prefs: StoredPrefs }[] = [
  { name: "normal", prefs: {} },
  { name: "fs-1", prefs: { fs: 1 } },
  { name: "fs-2", prefs: { fs: 2 } },
  { name: "dys", prefs: { dys: true } },
  { name: "fs-2+dys", prefs: { fs: 2, dys: true } },
  { name: "fs-2+dark", prefs: { fs: 2, dark: true } },
  { name: "fs-2+dys+hc", prefs: { fs: 2, dys: true, hc: true } },
  { name: "fs-2+dys+pt", prefs: { fs: 2, dys: true, lang: "pt" } },
];

async function expectNoOverflow(page: Page, state: string): Promise<void> {
  await waitForFonts(page);
  expect(await horizontalOverflow(page), state).toEqual([]);
}

async function walkStates(page: Page, lang: Lang): Promise<void> {
  const button = (key: "add" | "how" | "tryThis" | "cards") =>
    page.getByRole("button", { name: msg(lang, key), exact: true });

  await openHome(page);
  await expectNoOverflow(page, "home");

  await button("add").click();
  await expect(page.getByRole("menu")).toBeVisible();
  await expectNoOverflow(page, "menu");
  await page.keyboard.press("Escape");

  await openPanel(page, lang);
  await expectNoOverflow(page, "home + panel");
  await page.keyboard.press("Escape");
  await expect(panel(page)).toBeHidden();

  await button("how").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectNoOverflow(page, "modal");
  await button("tryThis").click();
  await expectResultLines(page, lang, example(lang, 0).easy);
  await expectNoOverflow(page, "results");

  await openPanel(page, lang);
  await expectNoOverflow(page, "results + panel");
  await page.keyboard.press("Escape");

  await page
    .locator(".tools")
    .getByRole("button", { name: msg(lang, "cards") })
    .click();
  await expect(page.locator(".cards")).toBeVisible();
  await expectNoOverflow(page, "cards");
}

test.describe("E19 no horizontal overflow", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "The matrix runs in Chromium only.");

  for (const [width, height] of SIZES) {
    for (const set of PREF_SETS) {
      test.describe(`${String(width)}x${String(height)} ${set.name}`, () => {
        test.use({ viewport: { width, height }, prefs: set.prefs });

        test("home, menu, panel, dialog, results and cards fit", async ({ page }) => {
          await walkStates(page, set.prefs.lang ?? "es");
        });
      });
    }
  }
});

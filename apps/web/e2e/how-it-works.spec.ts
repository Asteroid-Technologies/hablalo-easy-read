import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { expectResultLines, openHome, statusLine } from "./support/app";
import { example, LANGS, lineTexts, msg, type Lang } from "./support/i18n";

const howLink = (page: Page, lang: Lang = "es") =>
  page.getByRole("button", { name: msg(lang, "how"), exact: true });
const dialog = (page: Page, lang: Lang = "es") =>
  page.getByRole("dialog", { name: msg(lang, "how") });
const closeButton = (page: Page) =>
  dialog(page).getByRole("button", { name: msg("es", "close"), exact: true });
const tryButton = (page: Page) =>
  dialog(page).getByRole("button", { name: msg("es", "tryThis"), exact: true });

async function openDialog(page: Page): Promise<void> {
  await howLink(page).click();
  await expect(dialog(page)).toBeVisible();
}

test.describe("E15 how it works", () => {
  test("shows the school example with its own icons and no network @smoke", async ({
    page,
    simplify,
    arasaac,
  }) => {
    const school = example("es", 0);
    await openHome(page);
    await openDialog(page);
    await expect(dialog(page).locator("blockquote")).toHaveText(`“${school.text}”`);
    await expect(dialog(page).locator("ol li > span")).toHaveText(lineTexts(school.easy));
    await expect(dialog(page).locator(".picto svg")).toHaveCount(3);
    await expect(closeButton(page)).toBeFocused();
    for (const selector of ["header", "main", "footer"]) {
      await expect(page.locator(selector)).toHaveAttribute("inert", "");
    }
    await page.keyboard.press("Tab");
    await expect(tryButton(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(closeButton(page)).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(tryButton(page)).toBeFocused();
    expect(arasaac.searches).toEqual([]);
    expect(simplify.calls).toEqual([]);
  });

  test("closes with Escape, the X and the backdrop, and returns the focus", async ({ page }) => {
    await openHome(page);
    await openDialog(page);
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toBeHidden();
    await expect(howLink(page)).toBeFocused();

    await openDialog(page);
    await closeButton(page).click();
    await expect(dialog(page)).toBeHidden();
    await expect(howLink(page)).toBeFocused();

    await openDialog(page);
    await dialog(page).locator("blockquote").click();
    await expect(dialog(page)).toBeVisible();
    await dialog(page).click({ position: { x: 5, y: 5 } });
    await expect(dialog(page)).toBeHidden();
    await expect(howLink(page)).toBeFocused();
    for (const selector of ["header", "main", "footer"]) {
      await expect(page.locator(selector)).not.toHaveAttribute("inert", "");
    }
  });

  test("Try this text runs the example without the API", async ({ page, simplify }) => {
    await openHome(page);
    await openDialog(page);
    await tryButton(page).click();
    await expect(dialog(page)).toBeHidden();
    await expectResultLines(page, "es", example("es", 0).easy);
    await expect(statusLine(page)).toBeFocused();
    expect(simplify.calls).toEqual([]);
  });

  for (const lang of LANGS.filter((candidate) => candidate !== "es")) {
    test.describe(`in ${lang}`, () => {
      test.use({ prefs: { lang } });

      test("shows the example and the dialog name of that language", async ({ page }) => {
        await openHome(page);
        await howLink(page, lang).click();
        await expect(dialog(page, lang)).toBeVisible();
        await expect(dialog(page, lang).locator("ol li > span")).toHaveText(
          lineTexts(example(lang, 0).easy),
        );
      });
    });
  }
});

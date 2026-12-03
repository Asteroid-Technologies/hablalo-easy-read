import { expect, test } from "./fixtures";
import { isNarrow, openHome, panelButton, queryBox, toast } from "./support/app";
import { ATTRIBUTION, BROWSER_LOCALE, LANGS, msg, pageTitle } from "./support/i18n";

test.describe("E1 first load", () => {
  for (const lang of LANGS) {
    test.describe(`browser locale ${BROWSER_LOCALE[lang]}`, () => {
      test.use({ locale: BROWSER_LOCALE[lang] });

      test(`shows the page in ${lang} @smoke`, async ({ page }) => {
        await openHome(page);
        await expect(page.locator("html")).toHaveAttribute("lang", lang);
        await expect(page).toHaveTitle(pageTitle(lang));
        await expect(queryBox(page)).toBeFocused();
        const button = panelButton(page, lang);
        await expect(button).toBeVisible();
        const labelBox = await button.locator("span").boundingBox();
        if (isNarrow(page)) expect(labelBox?.width).toBeLessThanOrEqual(1);
        else expect(labelBox?.width).toBeGreaterThan(1);
        const footer = page.locator("footer");
        await expect(footer).toContainText(ATTRIBUTION[lang]);
        await expect(footer).toContainText(msg(lang, "code"));
      });
    });
  }

  test.describe("saved language", () => {
    test.use({ locale: "en-US", prefs: { lang: "pt" } });

    test("wins over the browser language", async ({ page }) => {
      await openHome(page);
      await expect(page.locator("html")).toHaveAttribute("lang", "pt");
      await expect(page).toHaveTitle(pageTitle("pt"));
    });
  });
});

test.describe("E2 search box", () => {
  test("an empty submit shows a toast and keeps the focus in the box", async ({
    page,
    simplify,
  }) => {
    await openHome(page);
    await page.getByRole("button", { name: msg("es", "go"), exact: true }).click();
    await expect(toast(page)).toHaveText(msg("es", "empty"));
    await expect(queryBox(page)).toBeFocused();
    expect(simplify.calls).toHaveLength(0);
  });

  test("Shift+Enter adds a line and Enter submits", async ({ page, simplify }) => {
    simplify.respondWith([{ text: "Hoy hay sol.", keywords: ["sol"] }]);
    await openHome(page);
    const box = queryBox(page);
    await box.pressSequentially("Primera línea");
    await box.press("Shift+Enter");
    await box.pressSequentially("Segunda línea");
    await expect(box).toHaveValue("Primera línea\nSegunda línea");
    expect(simplify.calls).toHaveLength(0);
    await box.press("Enter");
    await expect(page.locator("p.status")).toBeVisible();
    await expect.poll(() => simplify.calls.length).toBe(1);
    expect(simplify.calls[0]?.body).toMatchObject({ text: "Primera línea\nSegunda línea" });
  });

  test("the box grows up to its maximum height", async ({ page }) => {
    await openHome(page);
    const box = queryBox(page);
    const initial = await box.evaluate((element) => element.clientHeight);
    await box.fill(Array.from({ length: 4 }, (_, index) => `Línea ${String(index)}`).join("\n"));
    const grown = await box.evaluate((element) => element.clientHeight);
    expect(grown).toBeGreaterThan(initial);
    await box.fill(Array.from({ length: 40 }, (_, index) => `Línea ${String(index)}`).join("\n"));
    const capped = await box.evaluate((element) => ({
      height: element.getBoundingClientRect().height,
      max: Number.parseFloat(getComputedStyle(element).maxHeight),
      scrolls: element.scrollHeight > element.clientHeight,
    }));
    expect(capped.scrolls).toBe(true);
    expect(capped.height).toBeLessThanOrEqual(capped.max + 1);
    expect(capped.height).toBeGreaterThan(grown);
  });
});

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
  bodyClasses,
  htmlClasses,
  openHome,
  openPanel,
  panel,
  panelButton,
  queryBox,
  runExample,
} from "./support/app";
import { msg, type MessageKey } from "./support/i18n";

const sizeButton = (page: Page, key: MessageKey) =>
  panel(page).getByRole("button", { name: msg("es", key), exact: true });
const prefSwitch = (page: Page, key: MessageKey) =>
  panel(page).getByRole("switch", { name: msg("es", key), exact: true });
const rateSlider = (page: Page) => panel(page).getByRole("slider", { name: msg("es", "speed") });

async function storedPrefs(page: Page): Promise<Record<string, unknown>> {
  return page.evaluate(
    () => JSON.parse(localStorage.getItem("her-prefs") ?? "{}") as Record<string, unknown>,
  );
}

async function colorScheme(page: Page): Promise<string> {
  return page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
}

test.describe("E14 accessibility panel", () => {
  test("opens with five rows and closes with Escape, a click outside, Tab and the button @smoke", async ({
    page,
  }) => {
    await openHome(page);
    const button = panelButton(page);
    await openPanel(page);
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(panel(page).locator(".row")).toHaveCount(5);
    expect(await panel(page).evaluate((element) => element.contains(document.activeElement))).toBe(
      true,
    );

    await page.keyboard.press("Escape");
    await expect(panel(page)).toBeHidden();
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute("aria-expanded", "false");

    await openPanel(page);
    await page.locator("footer").click();
    await expect(panel(page)).toBeHidden();

    await openPanel(page);
    await button.click();
    await expect(panel(page)).toBeHidden();

    await openPanel(page);
    await rateSlider(page).focus();
    await page.keyboard.press("Tab");
    await expect(panel(page)).toBeHidden();
  });

  test("changes and saves every preference @smoke", async ({ page }) => {
    await openHome(page);
    await openPanel(page);

    await sizeButton(page, "sizeXLarge").click();
    expect(await htmlClasses(page)).toContain("fs-2");
    await expect(sizeButton(page, "sizeXLarge")).toHaveAttribute("aria-pressed", "true");
    await expect(sizeButton(page, "sizeNormal")).toHaveAttribute("aria-pressed", "false");
    await sizeButton(page, "sizeLarge").click();
    expect(await htmlClasses(page)).toContain("fs-1");
    expect(await htmlClasses(page)).not.toContain("fs-2");

    for (const [key, className] of [
      ["contrast", "hc"],
      ["dark", "dark"],
      ["dys", "dys"],
    ] as const) {
      await prefSwitch(page, key).click();
      await expect(prefSwitch(page, key)).toHaveAttribute("aria-checked", "true");
      expect(await bodyClasses(page)).toContain(className);
    }
    expect(await colorScheme(page)).toBe("dark");

    await rateSlider(page).fill("1.2");
    expect(await storedPrefs(page)).toMatchObject({
      fs: 1,
      hc: true,
      dark: true,
      dys: true,
      rate: 1.2,
    });

    await page.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        const target = window as unknown as { classesAtLoad: string[] };
        target.classesAtLoad = [...document.documentElement.classList, ...document.body.classList];
      });
    });
    await page.reload();
    const atLoad = await page.evaluate(
      () => (window as unknown as { classesAtLoad: string[] }).classesAtLoad,
    );
    expect(atLoad).toEqual(expect.arrayContaining(["fs-1", "hc", "dark", "dys"]));
    await openPanel(page);
    await expect(prefSwitch(page, "contrast")).toHaveAttribute("aria-checked", "true");
    await expect(rateSlider(page)).toHaveValue("1.2");

    await prefSwitch(page, "contrast").click();
    await prefSwitch(page, "dark").click();
    expect(await colorScheme(page)).not.toBe("dark");
  });

  test("works on the results page too", async ({ page }) => {
    await openHome(page);
    await runExample(page, "es", 0);
    await openPanel(page);
    await page.keyboard.press("Escape");
    await expect(panel(page)).toBeHidden();
    await expect(panelButton(page)).toBeFocused();
    await expect(queryBox(page)).toBeVisible();
  });

  test.describe("with the largest text", () => {
    test.use({ prefs: { fs: 2 } });

    test("the panel opens below the button", async ({ page }) => {
      await openHome(page);
      await openPanel(page);
      const buttonBox = await panelButton(page).boundingBox();
      const panelBox = await panel(page).boundingBox();
      expect(panelBox?.y).toBeGreaterThanOrEqual((buttonBox?.y ?? 0) + (buttonBox?.height ?? 0));
    });

    test("the last row can be reached with the panel scroll in landscape", async ({ page }) => {
      await page.setViewportSize({ width: 844, height: 390 });
      await openHome(page);
      await openPanel(page);
      await rateSlider(page).scrollIntoViewIfNeeded();
      await expect(rateSlider(page)).toBeInViewport();
      const scrolls = await panel(page).evaluate(
        (element) => element.scrollHeight > element.clientHeight,
      );
      expect(scrolls).toBe(true);
    });
  });
});

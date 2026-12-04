import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { openHome, queryBox, runExample, waitForFonts } from "./support/app";
import { BRAND_NAME, EXAMPLES, msg, type Lang } from "./support/i18n";
import { horizontalOverflow, outsideViewport } from "./support/layout";

const EXAMPLE_INDEX = 1;
const chosen = EXAMPLES.es[EXAMPLE_INDEX];
const lineCount = chosen?.easy.length ?? 0;

const tool = (page: Page, key: "cards" | "print") =>
  page.locator(".tools").getByRole("button", { name: msg("es", key), exact: true });
const cardsDialog = (page: Page) => page.getByRole("dialog", { name: msg("es", "cards") });
const counter = (page: Page) => cardsDialog(page).locator(".counter");

async function showResults(page: Page): Promise<void> {
  await openHome(page);
  await runExample(page, "es", EXAMPLE_INDEX);
}

test.describe("E11 cards", () => {
  test("open full screen, move with the arrows and close with Escape", async ({ page }) => {
    await showResults(page);
    await tool(page, "cards").click();
    await expect(cardsDialog(page)).toBeVisible();
    await expect(counter(page)).toHaveText(`1 / ${String(lineCount)}`);
    const next = cardsDialog(page).getByRole("button", { name: msg("es", "next"), exact: true });
    await expect(next).toBeFocused();
    await expect(cardsDialog(page).locator(".card p")).toHaveText(chosen?.easy[0]?.text ?? "");

    await page.keyboard.press("ArrowRight");
    await expect(counter(page)).toHaveText(`2 / ${String(lineCount)}`);
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect(counter(page)).toHaveText(`1 / ${String(lineCount)}`);

    for (let press = 0; press < 5; press += 1) {
      await page.keyboard.press("Tab");
      expect(
        await cardsDialog(page).evaluate((dialog) => dialog.contains(document.activeElement)),
      ).toBe(true);
    }

    await page.keyboard.press("Escape");
    await expect(cardsDialog(page)).toBeHidden();
    await expect(tool(page, "cards")).toBeFocused();
  });

  for (const size of [
    { width: 390, height: 844 },
    { width: 320, height: 640 },
    { width: 844, height: 390 },
  ]) {
    test(`nothing is cut at ${String(size.width)}x${String(size.height)}`, async ({ page }) => {
      await page.setViewportSize(size);
      await showResults(page);
      await tool(page, "cards").click();
      await expect(cardsDialog(page)).toBeVisible();
      await page.locator(".cards .picto img").first().waitFor();
      expect(await outsideViewport(page, ".cards")).toEqual([]);
    });
  }
});

test.describe("E12 print", () => {
  test("calls window.print and only shows the lines when printing", async ({ page }) => {
    await showResults(page);
    await page.evaluate(() => {
      const target = window as unknown as { printCalls: number };
      target.printCalls = 0;
      window.print = () => {
        target.printCalls += 1;
      };
    });
    await tool(page, "print").click();
    expect(
      await page.evaluate(() => (window as unknown as { printCalls: number }).printCalls),
    ).toBe(1);

    await page.emulateMedia({ media: "print" });
    await expect(page.locator("main ol.easy")).toBeVisible();
    for (const selector of [
      ".topbar",
      ".results-head",
      ".tools",
      "footer",
      "p.status",
      "p.note",
      "details.orig",
    ]) {
      await expect(page.locator(selector)).toBeHidden();
    }
    await page.emulateMedia({ media: "screen" });
  });
});

const STACKED_HEAD_MAX_WIDTH = 760;
const SIDE_COLUMN_PX = 190;
const EDGE_TOLERANCE_PX = 1;

const backButton = (page: Page, lang: Lang = "es") =>
  page.locator(".results-head").getByRole("button", { name: msg(lang, "nav.back"), exact: true });

async function box(page: Page, selector: string) {
  const found = await page.locator(selector).boundingBox();
  if (!found) throw new Error(`Missing ${selector}.`);
  return found;
}

async function expectHeadLayout(page: Page): Promise<void> {
  const back = await box(page, ".results-head .volver");
  const head = await box(page, ".results-head");
  const logo = await box(page, ".results-head .logo-small");
  const search = await box(page, ".results-head form.search");
  const main = await box(page, ".results-head-main");
  const results = await box(page, ".results");
  const viewportWidth = page.viewportSize()?.width ?? 0;
  expect(Math.abs(main.x - results.x)).toBeLessThanOrEqual(EDGE_TOLERANCE_PX);
  expect(Math.abs(main.width - results.width)).toBeLessThanOrEqual(EDGE_TOLERANCE_PX);
  if (viewportWidth > STACKED_HEAD_MAX_WIDTH) {
    const mainCenter = main.x + main.width / 2;
    expect(Math.abs(mainCenter - viewportWidth / 2)).toBeLessThanOrEqual(EDGE_TOLERANCE_PX);
    expect(back.x).toBeGreaterThanOrEqual(head.x);
    expect(back.x + back.width).toBeLessThanOrEqual(head.x + SIDE_COLUMN_PX);
    expect(back.x - head.x).toBeLessThan(SIDE_COLUMN_PX / 4);
    const headContentCenter = main.y + main.height / 2;
    expect(Math.abs(back.y + back.height / 2 - headContentCenter)).toBeLessThanOrEqual(2);
  } else {
    expect(back.y + back.height).toBeLessThanOrEqual(logo.y + EDGE_TOLERANCE_PX);
    expect(back.x).toBeGreaterThanOrEqual(main.x);
    expect(back.x - main.x).toBeLessThanOrEqual(24);
    expect(Math.abs(logo.x + logo.width / 2 - viewportWidth / 2)).toBeLessThanOrEqual(2);
    expect(logo.y + logo.height).toBeLessThanOrEqual(search.y + EDGE_TOLERANCE_PX);
    expect(search.width).toBeGreaterThanOrEqual(main.width - 2 * 16 - EDGE_TOLERANCE_PX);
  }
}

async function expectHome(page: Page): Promise<void> {
  await expect(page.locator("section.home")).toBeVisible();
  await expect(queryBox(page)).toHaveValue(chosen?.text ?? "");
  await expect(queryBox(page)).toBeFocused();
}

test.describe("E13 back home", () => {
  test("the small logo goes home with the text kept and the focus in the box", async ({ page }) => {
    await showResults(page);
    await expectHeadLayout(page);

    await page.getByRole("link", { name: `${BRAND_NAME} · ${msg("es", "home")}` }).click();
    await expectHome(page);
  });

  test("the Volver button goes home with the mouse", async ({ page }) => {
    await showResults(page);
    const back = backButton(page);
    await expect(back).toBeVisible();
    await expect(back).toHaveAttribute("type", "button");
    const size = await back.boundingBox();
    expect(size?.height ?? 0).toBeGreaterThanOrEqual(48);
    expect(size?.width ?? 0).toBeGreaterThanOrEqual(24);

    await back.click();
    await expectHome(page);
  });

  test("Tab reaches Volver and Enter goes home", async ({ page }) => {
    await showResults(page);
    await page.locator("body").focus();
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
    });
    const back = backButton(page);
    for (let press = 0; press < 30; press += 1) {
      await page.keyboard.press("Tab");
      if (await back.evaluate((element) => element === document.activeElement)) break;
    }
    await expect(back).toBeFocused();
    await page.keyboard.press("Enter");
    await expectHome(page);
  });

  test("Space on Volver goes home", async ({ page }) => {
    await showResults(page);
    await backButton(page).focus();
    await page.keyboard.press("Space");
    await expectHome(page);
  });
});

test.describe("E13 Voltar with the largest text and easier font", () => {
  test.use({ prefs: { fs: 2, dys: true, lang: "pt" } });

  test("stays on one line inside its column", async ({ page }) => {
    await openHome(page);
    await runExample(page, "pt", EXAMPLE_INDEX);
    await waitForFonts(page);
    const back = backButton(page, "pt");
    const size = await back.boundingBox();
    if (!size) throw new Error("Missing Voltar.");
    const head = await box(page, ".results-head");
    const label = await back.evaluate((element) => {
      const text = [...element.childNodes].find((node) => node.nodeType === Node.TEXT_NODE);
      const range = document.createRange();
      if (text) range.selectNodeContents(text);
      return {
        textLines: text ? range.getClientRects().length : 0,
        overflow: element.scrollWidth > element.clientWidth,
      };
    });
    expect(label.textLines).toBe(1);
    expect(label.overflow).toBe(false);
    const wide = (page.viewportSize()?.width ?? 0) > STACKED_HEAD_MAX_WIDTH;
    const limit = wide ? SIDE_COLUMN_PX : head.width;
    expect(size.x + size.width - head.x).toBeLessThanOrEqual(limit);
    expect(await horizontalOverflow(page)).toEqual([]);
  });
});

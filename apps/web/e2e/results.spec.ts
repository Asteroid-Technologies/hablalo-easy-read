import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
  cardsView,
  openHome,
  queryBox,
  resultTexts,
  runExample,
  showList,
  viewButton,
  waitForFonts,
} from "./support/app";
import { BRAND_NAME, EXAMPLES, msg, type Lang } from "./support/i18n";
import { horizontalOverflow } from "./support/layout";

const EXAMPLE_INDEX = 1;
const chosen = EXAMPLES.es[EXAMPLE_INDEX];
const lineCount = chosen?.easy.length ?? 0;

const tool = (page: Page, key: "print") =>
  page.locator(".tools").getByRole("button", { name: msg("es", key), exact: true });
const counter = (page: Page) => cardsView(page).locator('.counter [aria-hidden="true"]');
const cardText = (page: Page) => cardsView(page).locator(".card p");
const navButton = (page: Page, key: "prev" | "next") =>
  cardsView(page).getByRole("button", { name: msg("es", key), exact: true });

async function showResults(page: Page): Promise<void> {
  await openHome(page);
  await runExample(page, "es", EXAMPLE_INDEX);
}

test.describe("E11 cards", () => {
  test("show the first card inside the page by default and move with the buttons and arrows", async ({
    page,
    speech,
  }) => {
    await showResults(page);
    await expect(cardsView(page)).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator("main ol.easy")).toBeHidden();
    await expect(viewButton(page, "cards")).toHaveAttribute("aria-pressed", "true");
    await expect(viewButton(page, "list")).toHaveAttribute("aria-pressed", "false");
    await expect(counter(page)).toHaveText(`1 / ${String(lineCount)}`);
    await expect(cardText(page)).toHaveText(chosen?.easy[0]?.text ?? "");
    expect(await cardsView(page).evaluate((view) => getComputedStyle(view).position)).toBe(
      "static",
    );
    for (const selector of ["header", "main", "footer"]) {
      await expect(page.locator(selector)).not.toHaveAttribute("inert", "");
    }
    expect((await speech.spoken()).filter((utterance) => utterance.text !== "")).toEqual([]);

    await navButton(page, "next").click();
    await expect(counter(page)).toHaveText(`1 / ${String(lineCount)}`);
    await expect.poll(() => speech.current()).toBe(chosen?.easy[0]?.text);
    await navButton(page, "next").click();
    await expect(counter(page)).toHaveText(`2 / ${String(lineCount)}`);
    await expect.poll(() => speech.current()).toBe(chosen?.easy[1]?.text);
    await page.keyboard.press("ArrowRight");
    await expect(counter(page)).toHaveText(`3 / ${String(lineCount)}`);
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect(counter(page)).toHaveText(`1 / ${String(lineCount)}`);

    await queryBox(page).focus();
    await page.keyboard.press("ArrowRight");
    await expect(counter(page)).toHaveText(`1 / ${String(lineCount)}`);
  });

  test("Tab reaches Anterior and Siguiente after the level", async ({ page }) => {
    await showResults(page);
    await page
      .getByRole("button", { name: msg("es", "verySimple"), exact: true })
      .evaluate((button) => {
        (button as HTMLElement).focus();
      });
    await page.keyboard.press("Tab");
    await expect(navButton(page, "prev")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(navButton(page, "next")).toBeFocused();
  });

  test("the view switch shows the list and goes back to the same card", async ({ page }) => {
    await showResults(page);
    await navButton(page, "next").click();
    await navButton(page, "next").click();
    await expect(counter(page)).toHaveText(`2 / ${String(lineCount)}`);
    await showList(page);
    await expect(viewButton(page, "list")).toBeFocused();
    await expect(cardsView(page)).toHaveCount(0);
    await expect(resultTexts(page)).toHaveText((chosen?.easy ?? []).map((line) => line.text));

    await viewButton(page, "cards").click();
    await expect(viewButton(page, "cards")).toBeFocused();
    await expect(page.locator("main ol.easy")).toBeHidden();
    await expect(counter(page)).toHaveText(`2 / ${String(lineCount)}`);
  });

  for (const size of [
    { width: 390, height: 844 },
    { width: 320, height: 640 },
    { width: 844, height: 390 },
    { width: 1280, height: 800 },
  ]) {
    test(`fits the results column at ${String(size.width)}x${String(size.height)}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await showResults(page);
      await cardsView(page).locator(".picto img").first().waitFor();
      expect(await horizontalOverflow(page)).toEqual([]);
      const column = await box(page, ".results");
      const card = await box(page, ".card");
      const nav = await box(page, ".cards-nav");
      expect(card.x).toBeGreaterThanOrEqual(column.x - EDGE_TOLERANCE_PX);
      expect(card.x + card.width).toBeLessThanOrEqual(column.x + column.width + EDGE_TOLERANCE_PX);
      expect(card.width).toBeLessThanOrEqual(560 + EDGE_TOLERANCE_PX);
      expect(nav.x + nav.width).toBeLessThanOrEqual(column.x + column.width + EDGE_TOLERANCE_PX);
      for (const key of ["prev", "next"] as const) {
        const button = await navButton(page, key).boundingBox();
        expect(button?.height ?? 0).toBeGreaterThanOrEqual(44);
      }
    });
  }
});

test.describe("E12 print", () => {
  test("calls window.print and only shows the cards when printing", async ({ page }) => {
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
    await expect(page.locator(".cards-print")).toBeVisible();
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

  test("prints every sentence as a card, one per page, from the cards view", async ({ page }) => {
    await showResults(page);
    await expect(cardsView(page)).toBeVisible();
    const printCards = page.locator(".cards-print .print-card");
    await expect(page.locator(".cards-print")).toBeHidden();
    await page.emulateMedia({ media: "print" });
    await expect(printCards).toHaveCount(lineCount);
    await expect(printCards.locator("p")).toHaveText((chosen?.easy ?? []).map((line) => line.text));
    for (const card of await printCards.all()) {
      await expect(card).toBeVisible();
      await expect(card.locator(".picto").first()).toBeVisible();
    }
    const breaks = await printCards.evaluateAll((cards) =>
      cards.map((card) => getComputedStyle(card).breakAfter),
    );
    expect(breaks).toEqual([...Array<string>(lineCount - 1).fill("page"), "auto"]);
    await expect(page.locator(".cards-print button")).toHaveCount(0);
    await expect(page.locator("main ol.easy")).toBeHidden();
    await expect(cardsView(page)).toBeHidden();
    await expect(page.getByRole("group", { name: msg("es", "view"), exact: true })).toBeHidden();
    await page.emulateMedia({ media: "screen" });
    await expect(page.locator(".cards-print")).toBeHidden();
    await expect(page.locator("main ol.easy")).toBeHidden();
  });

  test("prints the list and no cards from the list view", async ({ page }) => {
    await showResults(page);
    await showList(page);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("main ol.easy > li")).toHaveCount(lineCount);
    await expect(page.locator("main ol.easy")).toBeVisible();
    await expect(page.locator(".cards-print")).toHaveCount(0);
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
  await expect(queryBox(page)).toHaveValue("");
  await expect(queryBox(page)).toBeFocused();
  await expect(clearButton(page)).toHaveCount(0);
}

const clearButton = (page: Page, lang: Lang = "es") =>
  page.locator(".box").getByRole("button", { name: msg(lang, "clear"), exact: true });

test.describe("E13 back home", () => {
  test("the small logo goes home with an empty box and the focus in it", async ({ page }) => {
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

test.describe("E14 clear button", () => {
  test("on the home page it empties the box and keeps the focus there", async ({ page }) => {
    await openHome(page);
    await expect(clearButton(page)).toHaveCount(0);
    const oneLine = await queryBox(page).evaluate((element) => element.clientHeight);
    await queryBox(page).fill("Primera línea\nSegunda línea\nTercera línea");
    await expect(clearButton(page)).toBeVisible();
    await expect(clearButton(page)).toHaveAttribute("title", msg("es", "clear"));
    const size = await clearButton(page).boundingBox();
    expect(size?.width ?? 0).toBeGreaterThanOrEqual(40);
    expect(size?.height ?? 0).toBeGreaterThanOrEqual(40);
    const boxArea = await box(page, ".box");
    const mic = await box(page, ".box .icon-btn.mic");
    expect(mic.x + mic.width).toBeLessThanOrEqual(boxArea.x + boxArea.width + EDGE_TOLERANCE_PX);

    await clearButton(page).focus();
    await page.keyboard.press("Enter");
    await expect(queryBox(page)).toHaveValue("");
    await expect(queryBox(page)).toBeFocused();
    await expect(clearButton(page)).toHaveCount(0);
    expect(await queryBox(page).evaluate((element) => element.clientHeight)).toBe(oneLine);
  });

  test("on the results page it keeps the results", async ({ page }) => {
    await showResults(page);
    await clearButton(page).click();
    await expect(queryBox(page)).toHaveValue("");
    await expect(queryBox(page)).toBeFocused();
    await expect(cardsView(page)).toBeVisible();
    await expect(counter(page)).toHaveText(`1 / ${String(lineCount)}`);
    await expect(resultTexts(page)).toHaveText((chosen?.easy ?? []).map((line) => line.text));
  });
});

test.describe("E14 send from the results page", () => {
  const sendButton = (page: Page) =>
    page.locator(".box").getByRole("button", { name: msg("es", "go"), exact: true });

  test("runs a new search with the text in the box", async ({ page, simplify }) => {
    simplify.respondWith([{ text: "Hay una reunión.", keywords: ["reunión"] }]);
    await showResults(page);
    await expect(sendButton(page)).toHaveAttribute("title", msg("es", "go"));
    await queryBox(page).fill("Mañana hay una reunión de familias en el salón.");
    await sendButton(page).click();
    await expect.poll(() => simplify.calls.length).toBe(1);
    expect(simplify.calls[0]?.body).toMatchObject({
      text: "Mañana hay una reunión de familias en el salón.",
    });
    await expect(cardsView(page).locator(".card p")).toHaveText("Hay una reunión.");
  });

  for (const size of [
    { width: 390, height: 844 },
    { width: 320, height: 640 },
  ]) {
    test(`keeps the microphone and the send button inside the box at ${String(size.width)}px`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await showResults(page);
      await waitForFonts(page);
      const boxArea = await box(page, ".box");
      for (const selector of [".box .icon-btn.mic", ".box .icon-btn.send"]) {
        const control = await box(page, selector);
        expect(control.x).toBeGreaterThanOrEqual(boxArea.x - EDGE_TOLERANCE_PX);
        expect(control.x + control.width).toBeLessThanOrEqual(
          boxArea.x + boxArea.width + EDGE_TOLERANCE_PX,
        );
        expect(control.width).toBeGreaterThanOrEqual(40);
      }
      expect(await horizontalOverflow(page)).toEqual([]);
    });
  }
});

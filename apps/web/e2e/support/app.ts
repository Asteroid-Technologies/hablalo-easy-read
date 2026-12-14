import { expect, type Locator, type Page } from "@playwright/test";
import type { TestFile } from "./files";
import { example, linesLabel, msg, type Lang, type Line } from "./i18n";

export const queryBox = (page: Page): Locator => page.locator("textarea#q");
export const toast = (page: Page): Locator => page.locator(".toast");
export const statusLine = (page: Page): Locator => page.locator("p.status");
export const loader = (page: Page): Locator => page.locator("main section.erl");
export const loaderStatus = (page: Page): Locator => loader(page).locator("[role=status]");
export const resultItems = (page: Page): Locator => page.locator("main ol.easy > li");
export const resultTexts = (page: Page): Locator => page.locator("main ol.easy > li > span");
export const panel = (page: Page): Locator => page.locator("#panel");
export const cardsView = (page: Page): Locator => page.locator("main section.cards-view");
export const viewButton = (page: Page, key: "cards" | "list", lang: Lang = "es"): Locator =>
  page
    .getByRole("group", { name: msg(lang, "view"), exact: true })
    .getByRole("button", { name: msg(lang, key), exact: true });
export const panelButton = (page: Page, lang: Lang = "es"): Locator =>
  page.getByRole("button", { name: msg(lang, "a11y"), exact: true });

export async function openHome(page: Page): Promise<void> {
  await page.goto("/");
  await expect(queryBox(page)).toBeVisible();
  await waitForFonts(page);
}

export async function pauseClock(page: Page): Promise<void> {
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 1000);
}

export async function waitForFonts(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

export async function waitForPictograms(page: Page, scope: Locator = page.locator("body")) {
  await expect
    .poll(() =>
      scope.evaluate((root) => {
        const pictos = [...root.querySelectorAll(".picto")];
        const pending = pictos.filter((picto) => {
          if (picto.querySelector("svg")) return false;
          const image = picto.querySelector("img");
          return image === null || !image.complete || image.naturalWidth === 0;
        });
        return pending.length;
      }),
    )
    .toBe(0);
}

export async function expectResultLines(page: Page, lang: Lang, lines: readonly Line[]) {
  await expect(statusLine(page)).toHaveText(linesLabel(lang, lines.length));
  await expect(resultTexts(page)).toHaveText(lines.map((line) => line.text));
}

export async function runExample(page: Page, lang: Lang, index: number): Promise<void> {
  const chosen = example(lang, index);
  await page.getByRole("button", { name: chosen.label, exact: true }).click();
  await expectResultLines(page, lang, chosen.easy);
}

export async function showList(page: Page, lang: Lang = "es"): Promise<void> {
  await viewButton(page, "list", lang).click();
  await expect(viewButton(page, "list", lang)).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("main ol.easy")).toBeVisible();
}

export async function submitText(page: Page, text: string): Promise<void> {
  await queryBox(page).fill(text);
  await queryBox(page).press("Enter");
}

export async function openPanel(page: Page, lang: Lang = "es"): Promise<void> {
  await panelButton(page, lang).click();
  await expect(panel(page)).toBeVisible();
}

export async function bodyClasses(page: Page): Promise<string[]> {
  return page.evaluate(() => [...document.body.classList]);
}

export async function htmlClasses(page: Page): Promise<string[]> {
  return page.evaluate(() => [...document.documentElement.classList]);
}

export function isNarrow(page: Page): boolean {
  return (page.viewportSize()?.width ?? 0) <= 560;
}

export async function uploadFile(page: Page, file: TestFile, lang: Lang = "es"): Promise<void> {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: msg(lang, "add"), exact: true }).click();
  await page.getByRole("menuitem", { name: msg(lang, "upload"), exact: true }).click();
  await (await chooser).setFiles(file);
}

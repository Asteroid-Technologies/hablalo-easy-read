import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { openHome, queryBox, statusLine, toast, uploadFile } from "./support/app";
import { pdfFile, textFile, unsupportedFile } from "./support/files";
import { msg, type Line } from "./support/i18n";

const AI_LINES: readonly Line[] = [{ text: "Hay una reunión.", keywords: ["reunión"] }];
const PDF_CHUNK = /\/assets\/(pdfText|pdf\.worker)[^/]*\.m?js$/;

const plusButton = (page: Page) =>
  page.getByRole("button", { name: msg("es", "add"), exact: true });
const menu = (page: Page) => page.getByRole("menu", { name: msg("es", "add") });
const uploadItem = (page: Page) =>
  page.getByRole("menuitem", { name: msg("es", "upload"), exact: true });

test.describe("E8 add menu", () => {
  test("opens, moves with the arrows and closes with Escape or a click outside", async ({
    page,
  }) => {
    await openHome(page);
    await plusButton(page).click();
    await expect(menu(page)).toBeVisible();
    await expect(plusButton(page)).toHaveAttribute("aria-expanded", "true");
    await expect(uploadItem(page)).toBeFocused();
    const photo = page.getByRole("menuitem", { name: msg("es", "photo"), exact: true });
    await expect(photo).toHaveAttribute("aria-disabled", "true");

    await page.keyboard.press("ArrowDown");
    await expect(photo).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(uploadItem(page)).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(photo).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(menu(page)).toBeHidden();
    await expect(plusButton(page)).toBeFocused();

    await plusButton(page).click();
    await expect(menu(page)).toBeVisible();
    await page.locator(".tagline").click();
    await expect(menu(page)).toBeHidden();
  });
});

test.describe("E8 files", () => {
  test("a TXT file is simplified", async ({ page, simplify, network }) => {
    simplify.respondWith(AI_LINES);
    await openHome(page);
    const text = "Mañana hay una reunión de familias en el salón.";
    await uploadFile(page, textFile("aviso.txt", text));
    await expect(statusLine(page)).toHaveText(/1/);
    await expect(queryBox(page)).toHaveValue(text);
    expect(simplify.calls[0]?.body).toMatchObject({ text });
    expect(network.requestsMatching(PDF_CHUNK)).toEqual([]);
  });

  test("PDF.js is only downloaded when a PDF is chosen", async ({ page, simplify, network }) => {
    simplify.respondWith(AI_LINES);
    await openHome(page);
    expect(network.requestsMatching(PDF_CHUNK)).toEqual([]);
    await uploadFile(page, pdfFile("aviso.pdf", ["Aviso de prueba para las familias"]));
    await expect.poll(() => simplify.calls.length).toBe(1);
    await expect(statusLine(page)).toHaveText(/1/);
    expect(network.requestsMatching(PDF_CHUNK).length).toBeGreaterThanOrEqual(1);
    expect(simplify.calls[0]?.body).toMatchObject({ text: "Aviso de prueba para las familias" });
  });

  test("a PDF with 21 pages is read up to page 20", async ({ page, simplify }) => {
    simplify.respondWith(AI_LINES);
    await openHome(page);
    const pages = Array.from({ length: 21 }, (_, index) => `Pagina ${String(index + 1)} fin`);
    await uploadFile(page, pdfFile("largo.pdf", pages));
    await expect.poll(() => simplify.calls.length).toBe(1);
    const body = simplify.calls[0]?.body as { text: string };
    expect(body.text).toContain("Pagina 1 fin");
    expect(body.text).toContain("Pagina 20 fin");
    expect(body.text).not.toContain("Pagina 21 fin");
  });

  test("an unsupported file shows an error and does not call the API", async ({
    page,
    simplify,
  }) => {
    simplify.respondWith(AI_LINES);
    await openHome(page);
    await uploadFile(page, unsupportedFile());
    await expect(toast(page)).toHaveText(msg("es", "fileErr"));
    await expect(plusButton(page)).toBeFocused();
    expect(simplify.calls).toHaveLength(0);
  });
});

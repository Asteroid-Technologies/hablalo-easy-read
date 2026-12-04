import { expect, test } from "./fixtures";
import { openHome, pauseClock, statusLine, toast, uploadFile } from "./support/app";
import { pdfFile } from "./support/files";
import { msg } from "./support/i18n";

const TOAST_MS = 2600;
const PDF_TEXT_CHUNK = /\/assets\/pdfText-[^/]+\.js$/;

test.describe("E16 toast", () => {
  test("shows at the bottom center and hides after 2.6 seconds", async ({ page }) => {
    await page.clock.install();
    await openHome(page);
    await pauseClock(page);
    await page.getByRole("button", { name: msg("es", "go"), exact: true }).click();
    await expect(toast(page)).toHaveText(msg("es", "empty"));
    await expect(toast(page)).toHaveClass(/show/);

    const box = await toast(page).boundingBox();
    const viewport = page.viewportSize();
    if (box === null || viewport === null) throw new Error("The toast has no box.");
    expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThanOrEqual(1);
    expect(viewport.height - (box.y + box.height)).toBeLessThan(40);

    await page.clock.runFor(TOAST_MS - 100);
    await expect(toast(page)).toHaveText(msg("es", "empty"));
    await page.clock.runFor(200);
    await expect(toast(page)).toBeEmpty();
    await expect(toast(page)).not.toHaveClass(/show/);
  });

  test("the reading message stays until the file is read", async ({ page, simplify }) => {
    simplify.respondWith([{ text: "Hay una reunión.", keywords: [] }]);
    let releaseChunk: () => void = () => undefined;
    const chunkGate = new Promise<void>((resolve) => {
      releaseChunk = resolve;
    });
    await page.route(PDF_TEXT_CHUNK, async (route) => {
      await chunkGate;
      await route.fallback();
    });
    await page.clock.install();
    await openHome(page);
    await pauseClock(page);

    await uploadFile(page, pdfFile("aviso.pdf", ["Aviso de prueba para las familias"]));
    await expect(toast(page)).toHaveText(msg("es", "reading"));
    await page.clock.runFor(TOAST_MS * 3);
    await expect(toast(page)).toHaveText(msg("es", "reading"));

    releaseChunk();
    await expect(statusLine(page)).toHaveText(/1/);
    await expect(toast(page)).toBeEmpty();
  });
});

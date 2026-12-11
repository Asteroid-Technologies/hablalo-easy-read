import { expect, test } from "./fixtures";
import {
  expectResultLines,
  openHome,
  queryBox,
  resultItems,
  runExample,
  statusLine,
  submitText,
  toast,
  waitForPictograms,
} from "./support/app";
import { msg, type Line } from "./support/i18n";
import type { SimplifyMock } from "./support/network";

const FREE_TEXT =
  "El club del barrio abre el sábado a las diez. Hay juegos para chicos y una merienda.";

const AI_LINES: readonly Line[] = [
  { text: "El club abre el sábado.", keywords: ["club", "sábado"] },
  { text: "Abre a las diez.", keywords: ["reloj"] },
  { text: "Hay juegos y merienda.", keywords: ["jugar"] },
];

test.describe("E5 simplify with the AI", () => {
  test("sends the text in a JSON body and shows the AI lines @smoke", async ({
    page,
    simplify,
  }) => {
    const held = simplify.holdThenRespond(AI_LINES);
    await openHome(page);
    await submitText(page, FREE_TEXT);
    await expect(statusLine(page)).toHaveText(msg("es", "stepWrite"));
    await expect(page.locator("main section.cards-view")).toHaveCount(0);
    held.release();
    await expectResultLines(page, "es", AI_LINES);
    await waitForPictograms(page, page.locator("main ol.easy"));
    await expect(page.locator("main ol.easy .picto img")).toHaveCount(4);

    expect(simplify.calls).toHaveLength(1);
    const call = simplify.calls[0];
    expect(call?.method).toBe("POST");
    expect(call?.body).toEqual({ text: FREE_TEXT, lang: "es", level: "easy" });
    const url = new URL(call?.url ?? "");
    expect(url.pathname).toBe("/api/simplify");
    expect(url.search).toBe("");
    await expect(toast(page)).toBeEmpty();
  });
});

test.describe("E5 loading steps", () => {
  test("shows the pictogram step on the first card until ARASAAC answers", async ({
    page,
    simplify,
  }) => {
    simplify.respondWith(AI_LINES);
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(/^https:\/\/api\.arasaac\.org\//, async (route) => {
      await gate;
      await route.fallback();
    });
    await openHome(page);
    await submitText(page, FREE_TEXT);
    await expect(statusLine(page)).toHaveText(msg("es", "stepPictos"));
    await expect(page.locator("main section.cards-view .card p")).toHaveText(
      AI_LINES[0]?.text ?? "",
    );
    release();
    await expectResultLines(page, "es", AI_LINES);
  });
});

test.describe("E5 pictograms", () => {
  test("a keyword without an ARASAAC pictogram shows the initial of the keyword", async ({
    page,
    simplify,
    arasaac,
  }) => {
    arasaac.markMissing("reloj");
    simplify.respondWith(AI_LINES);
    await openHome(page);
    await submitText(page, FREE_TEXT);
    await expectResultLines(page, "es", AI_LINES);
    await expect(resultItems(page).nth(1).locator(".picto")).toHaveText("R");
    await expect(resultItems(page).nth(0).locator(".picto img")).toHaveCount(2);
    await expect
      .poll(() => arasaac.searches.filter((keyword) => keyword === "reloj").length)
      .toBe(2);
  });
});

const FAILURES: readonly { name: string; arrange: (mock: SimplifyMock) => void }[] = [
  {
    name: "500 ai_error",
    arrange: (mock) => {
      mock.failWith(500, "ai_error");
    },
  },
  {
    name: "429 quota_exceeded",
    arrange: (mock) => {
      mock.failWith(429, "quota_exceeded");
    },
  },
  {
    name: "a network error",
    arrange: (mock) => {
      mock.abortRequests();
    },
  },
];

test.describe("E6 the demo never breaks", () => {
  for (const failure of FAILURES) {
    test(`shows the basic version and a warning after ${failure.name} @smoke`, async ({
      page,
      simplify,
    }) => {
      failure.arrange(simplify);
      await openHome(page);
      await submitText(page, FREE_TEXT);
      await expect(toast(page)).toHaveText(msg("es", "aiDown"));
      await expect(statusLine(page)).toHaveText(/\d+/);
      expect(await resultItems(page).count()).toBeGreaterThanOrEqual(1);
      expect(simplify.calls).toHaveLength(1);
    });
  }

  test("a manual example shows its lines without a warning when the API is down @smoke", async ({
    page,
    simplify,
  }) => {
    simplify.failWith(500, "ai_error");
    await openHome(page);
    await runExample(page, "es", 0);
    await expect(toast(page)).toBeEmpty();
    expect(simplify.calls).toHaveLength(0);
    await expect(queryBox(page)).not.toBeEmpty();
  });
});

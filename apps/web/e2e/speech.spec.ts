import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
  cardsView,
  isNarrow,
  openHome,
  queryBox,
  resultItems,
  runExample,
  statusLine,
  toast,
} from "./support/app";
import { EXAMPLES, linesLabel, msg, type Line } from "./support/i18n";
import { DEFAULT_VOICES } from "./support/speech";

const AI_LINES: readonly Line[] = [
  { text: "Mañana hay feria.", keywords: ["feria"] },
  { text: "Empieza a las nueve.", keywords: ["reloj"] },
  { text: "Trae una bolsa.", keywords: ["bolsa"] },
];

const micButton = (page: Page) => page.getByRole("button", { name: msg("es", "mic"), exact: true });
const tool = (page: Page, key: "listen" | "stop" | "cards" | "print") =>
  page.locator(".tools").getByRole("button", { name: msg("es", key), exact: true });

test.describe("E9 dictation", () => {
  test("marks the microphone while listening and writes the transcript", async ({
    page,
    speech,
  }) => {
    await openHome(page);
    await micButton(page).click();
    await expect(micButton(page)).toHaveAttribute("aria-pressed", "true");
    await expect(toast(page)).toHaveText(msg("es", "listening"));
    expect(await speech.isListening()).toBe(true);
    await speech.say("hola mundo");
    await expect(queryBox(page)).toHaveValue("hola mundo");
    await expect(micButton(page)).toHaveAttribute("aria-pressed", "false");
  });

  for (const [lang, voiceLang] of [
    ["es", "es-AR"],
    ["pt", "pt-BR"],
    ["en", "en-US"],
  ] as const) {
    test.describe(`in ${lang}`, () => {
      test.use({ prefs: { lang } });

      test(`listens in ${voiceLang}`, async ({ page, speech }) => {
        await openHome(page);
        await page.getByRole("button", { name: msg(lang, "mic"), exact: true }).click();
        await expect.poll(() => speech.dictationLangs()).toEqual([voiceLang]);
      });
    });
  }

  test("the camera is disabled and hidden on narrow screens", async ({ page }) => {
    await openHome(page);
    const camera = page.locator(".box .icon-btn.cam");
    await expect(camera).toBeDisabled();
    if (isNarrow(page)) await expect(camera).toBeHidden();
    else await expect(camera).toBeVisible();
  });

  test.describe("without speech recognition", () => {
    test.use({ speechSetup: { synthesis: true, recognition: false, voices: DEFAULT_VOICES } });

    test("shows the noMic message", async ({ page }) => {
      await openHome(page);
      await micButton(page).click();
      await expect(toast(page)).toHaveText(msg("es", "noMic"));
      await expect(micButton(page)).toHaveAttribute("aria-pressed", "false");
    });
  });
});

test.describe("E10 listen and read it to me", () => {
  test.use({ prefs: { rate: 1.2 } });

  test("reads every line in order and Stop does not move the other tools", async ({
    page,
    simplify,
    speech,
  }) => {
    simplify.respondWith(AI_LINES);
    await openHome(page);
    await queryBox(page).fill("Mañana hay una feria en la plaza desde las nueve.");
    await page.getByRole("button", { name: msg("es", "read"), exact: true }).click();
    await expect(statusLine(page)).toHaveText(linesLabel("es", AI_LINES.length));

    for (const [index, line] of AI_LINES.entries()) {
      await expect(resultItems(page).nth(index)).toHaveClass(/speaking/);
      await expect.poll(() => speech.current()).toBe(line.text);
      await expect(tool(page, "stop")).toBeVisible();
      if (index < AI_LINES.length - 1) await speech.endCurrent();
    }
    const cardsWhileStop = await tool(page, "cards").boundingBox();
    const printWhileStop = await tool(page, "print").boundingBox();

    await tool(page, "stop").click();
    await expect(tool(page, "listen")).toBeVisible();
    await expect(tool(page, "stop")).toHaveCount(0);
    await expect(page.locator("main ol.easy li.speaking")).toHaveCount(0);
    expect(cardsWhileStop).not.toBeNull();
    expect(await tool(page, "cards").boundingBox()).toEqual(cardsWhileStop);
    expect(await tool(page, "print").boundingBox()).toEqual(printWhileStop);

    const spoken = (await speech.spoken()).filter((utterance) => utterance.text !== "");
    expect(spoken.map((utterance) => utterance.text)).toEqual(AI_LINES.map((line) => line.text));
    for (const utterance of spoken) {
      expect(utterance.rate).toBe(1.2);
      expect(utterance.lang).toBe("es-AR");
    }
  });

  test("in the cards view the card follows the reading and stays on the last one", async ({
    page,
    speech,
  }) => {
    const chosen = EXAMPLES.es[1]?.easy ?? [];
    await openHome(page);
    await runExample(page, "es", 1);
    const card = cardsView(page).locator(".card");
    await expect(card.locator("p")).toHaveText(chosen[0]?.text ?? "");
    await tool(page, "listen").click();
    await expect(card).toHaveClass(/speaking/);
    await speech.endCurrent();
    await expect(card.locator("p")).toHaveText(chosen[1]?.text ?? "");
    await expect.poll(() => speech.current()).toBe(chosen[1]?.text);
    await tool(page, "stop").click();
    await expect(card).not.toHaveClass(/speaking/);
    await expect(card.locator("p")).toHaveText(chosen[1]?.text ?? "");
  });

  test("Listen reads a result again", async ({ page, speech }) => {
    const chosen = EXAMPLES.es[0];
    await openHome(page);
    await runExample(page, "es", 0);
    await tool(page, "listen").click();
    await expect(resultItems(page).first()).toHaveClass(/speaking/);
    await expect.poll(() => speech.current()).toBe(chosen?.easy[0]?.text);
  });

  test.describe("without a voice for the language", () => {
    test.use({ speechSetup: { synthesis: true, recognition: true, voices: [] } });

    test("still reads with the browser voice and shows no message", async ({ page, speech }) => {
      await openHome(page);
      await runExample(page, "es", 0);
      await tool(page, "listen").click();
      await expect(resultItems(page).first()).toHaveClass(/speaking/);
      await expect.poll(async () => (await speech.spoken()).length).toBeGreaterThan(0);
      await expect(toast(page)).toBeEmpty();
    });
  });

  test.describe("without speech synthesis", () => {
    test.use({ speechSetup: { synthesis: false, recognition: true, voices: [] } });

    test("shows the noVoice message", async ({ page }) => {
      await openHome(page);
      await runExample(page, "es", 0);
      await tool(page, "listen").click();
      await expect(toast(page)).toHaveText(msg("es", "noVoice"));
    });
  });
});

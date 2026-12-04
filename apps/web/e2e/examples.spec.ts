import { expect, test } from "./fixtures";
import {
  expectResultLines,
  openHome,
  resultItems,
  runExample,
  waitForPictograms,
} from "./support/app";
import { EXAMPLES, LANGS, msg } from "./support/i18n";

const LOCAL_ICON = "svg:";

for (const lang of LANGS) {
  test.describe(`E3 examples in ${lang}`, () => {
    test.use({ prefs: { lang } });

    for (const [index, chosen] of EXAMPLES[lang].entries()) {
      test(`"${chosen.label}" shows its manual lines without calling the API @smoke`, async ({
        page,
        simplify,
        arasaac,
      }) => {
        await openHome(page);
        await runExample(page, lang, index);
        await waitForPictograms(page, page.locator("main ol.easy"));

        const keywords = chosen.easy.flatMap((line) => line.keywords);
        const searchable = keywords.filter((keyword) => !keyword.startsWith(LOCAL_ICON));
        expect(simplify.calls).toHaveLength(0);
        expect(arasaac.searches.filter((keyword) => keyword.startsWith(LOCAL_ICON))).toEqual([]);
        await expect(page.locator("main ol.easy .picto img")).toHaveCount(searchable.length);
        for (const image of await page.locator("main ol.easy .picto img").all()) {
          await expect(image).toHaveAttribute(
            "src",
            /^https:\/\/static\.arasaac\.org\/pictograms\//,
          );
        }
        if (keywords.includes(`${LOCAL_ICON}calendar`)) {
          await expect(page.locator("main ol.easy .picto svg text")).toHaveText(
            msg(lang, "calendarDay"),
          );
        }

        const original = page.locator("details.orig");
        await original.locator("summary").click();
        await expect(original.locator("p")).toHaveText(chosen.text);
        await expect(page.locator("p.note")).toHaveText(msg(lang, "demoNote"));
      });
    }
  });
}

test.describe("E4 level", () => {
  test("switches between simple and very simple without calling the API", async ({
    page,
    simplify,
  }) => {
    const chosen = EXAMPLES.es[1];
    if (chosen === undefined) throw new Error("Missing example.");
    await openHome(page);
    await runExample(page, "es", 1);
    const simple = page.getByRole("button", { name: msg("es", "simple"), exact: true });
    const verySimple = page.getByRole("button", { name: msg("es", "verySimple"), exact: true });
    await expect(simple).toHaveAttribute("aria-pressed", "true");

    await verySimple.click();
    await expectResultLines(page, "es", chosen.very);
    await expect(verySimple).toHaveAttribute("aria-pressed", "true");
    await expect(simple).toHaveAttribute("aria-pressed", "false");

    await simple.click();
    await expectResultLines(page, "es", chosen.easy);
    await expect(simple).toHaveAttribute("aria-pressed", "true");
    await expect(resultItems(page)).toHaveCount(chosen.easy.length);
    expect(simplify.calls).toHaveLength(0);
  });
});

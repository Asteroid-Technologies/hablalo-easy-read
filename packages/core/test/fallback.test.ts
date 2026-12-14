import { describe, expect, it } from "vitest";
import { basicSimplify, sentenceKeywords, STOP } from "../src/index.js";
import type { Lang } from "../src/index.js";
import { EXAMPLE_TEXTS, LANG_CODES, LEVEL_CODES } from "./fixtures/examples.js";
import type { ExampleName } from "./fixtures/examples.js";
import { ORIGINAL_BASIC_SIMPLIFY } from "./fixtures/original-outputs.js";

const EXAMPLE_NAMES = Object.keys(EXAMPLE_TEXTS) as ExampleName[];

function allLines() {
  return EXAMPLE_NAMES.flatMap((name) =>
    LANG_CODES.flatMap((lang) =>
      LEVEL_CODES.map((level) => ({
        lang,
        level,
        lines: basicSimplify(EXAMPLE_TEXTS[name][lang], lang, level),
      })),
    ),
  );
}

describe("basicSimplify parity with the prototype", () => {
  for (const name of EXAMPLE_NAMES) {
    for (const lang of LANG_CODES) {
      for (const level of LEVEL_CODES) {
        it(`matches the original output for ${name}/${lang}/${level}`, () => {
          const expected = ORIGINAL_BASIC_SIMPLIFY[`${name}_${lang}_${level}`];
          expect(basicSimplify(EXAMPLE_TEXTS[name][lang], lang, level)).toEqual(expected);
        });
      }
    }
  }
});

describe("basicSimplify rules", () => {
  it("starts every sentence with an uppercase letter and ends it with punctuation", () => {
    for (const { lines } of allLines()) {
      for (const { text } of lines) {
        expect(text.charAt(0)).toBe(text.charAt(0).toUpperCase());
        expect(text).toMatch(/[.!?]$/);
      }
    }
  });

  it("keeps very simple sentences at 8 words or less", () => {
    for (const { level, lines } of allLines()) {
      if (level !== "very") continue;
      for (const { text } of lines) expect(text.split(" ").length).toBeLessThanOrEqual(8);
    }
  });

  it("picks one keyword that is not a stop word and has more than 3 letters", () => {
    for (const { lang, lines } of allLines()) {
      const stopWords: readonly string[] = STOP[lang];
      for (const { keywords } of lines) {
        expect(keywords).toHaveLength(1);
        const [keyword = ""] = keywords;
        expect(keyword.length).toBeGreaterThan(3);
        expect(stopWords).not.toContain(keyword);
      }
    }
  });

  it("does not limit the number of lines", () => {
    const sentence = "Los chicos juegan en el patio grande.";
    const text = Array.from({ length: 20 }, () => sentence).join(" ");
    expect(basicSimplify(text, "es", "easy")).toHaveLength(20);
    expect(basicSimplify(text, "es", "very")).toHaveLength(20);
  });

  it("returns an empty keyword when no word qualifies", () => {
    expect(basicSimplify("Es la mía.", "es" satisfies Lang, "easy")).toEqual([
      { text: "Es la mía.", keywords: [""] },
    ]);
  });

  it("returns [] for empty text", () => {
    expect(basicSimplify("", "es", "easy")).toEqual([]);
    expect(basicSimplify("   ", "en", "very")).toEqual([]);
  });
});

describe("sentenceKeywords", () => {
  it("lists the content words of a sentence, longest first, without stop words or repeats", () => {
    expect(sentenceKeywords("A aula da manhã é das 7h45 na aula.", "pt")).toEqual([
      "manhã",
      "aula",
    ]);
    expect(sentenceKeywords("Call the office at 555-0123.", "en")).toEqual(["office", "call"]);
  });

  it("returns an empty list when there is no content word", () => {
    expect(sentenceKeywords("Sí, es así.", "es")).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { buildPrompt, LANGS, LEVELS } from "../src/index.js";
import { LANG_CODES, LEVEL_CODES } from "./fixtures/examples.js";
import { ORIGINAL_PROMPTS } from "./fixtures/original-outputs.js";

describe("buildPrompt", () => {
  for (const lang of LANG_CODES) {
    for (const level of LEVEL_CODES) {
      it(`matches the prototype prompt exactly for ${lang}/${level}`, () => {
        expect(buildPrompt(lang, level)).toBe(ORIGINAL_PROMPTS[`${lang}_${level}`]);
      });

      it(`states the ${lang}/${level} word and sentence limits`, () => {
        const prompt = buildPrompt(lang, level);
        expect(prompt).toContain(`at most ${String(LEVELS[level].words)} words`);
        expect(prompt).toContain(`Use at most ${String(LEVELS[level].lines)} sentences.`);
        expect(prompt).toContain(`Write the result in ${LANGS[lang]},`);
      });
    }
  }

  it("adds the very simple rule only for the very level", () => {
    for (const lang of LANG_CODES) {
      expect(buildPrompt(lang, "very")).toContain("- Very simple:");
      expect(buildPrompt(lang, "easy")).not.toContain("Very simple:");
    }
  });

  it("uses 12/14 for easy and 7/9 for very", () => {
    expect(LEVELS.easy).toMatchObject({ words: 12, lines: 14 });
    expect(LEVELS.very).toMatchObject({ words: 7, lines: 9 });
  });
});

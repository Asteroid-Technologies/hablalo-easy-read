import { describe, expect, it } from "vitest";
import { buildPrompt, LANGS, LEVELS } from "../src/index.js";
import { LANG_CODES, LEVEL_CODES } from "./fixtures/examples.js";

describe("buildPrompt", () => {
  for (const lang of LANG_CODES) {
    for (const level of LEVEL_CODES) {
      it(`asks to keep the key facts and never drop them for ${lang}/${level}`, () => {
        const prompt = buildPrompt(lang, level);
        expect(prompt).toContain("Key facts:");
        expect(prompt).toContain("never leave them out");
        expect(prompt).toContain("medicine doses");
        expect(prompt).toContain("Do not add information that is not in the text.");
      });

      it(`asks for backup keywords for ${lang}/${level}`, () => {
        const prompt = buildPrompt(lang, level);
        expect(prompt).toContain("also give 1 or 2 backups");
        expect(prompt).toContain('"backups":["word"]');
      });

      it(`keeps the point of view of the text for ${lang}/${level}`, () => {
        const prompt = buildPrompt(lang, level);
        expect(prompt).toContain("Keep the point of view of the text.");
        expect(prompt).toContain("keep the first person");
        expect(prompt).toContain("When the text speaks to the reader, address the reader as");
      });

      it(`asks for common keywords taken from the sentence for ${lang}/${level}`, () => {
        const prompt = buildPrompt(lang, level);
        expect(prompt).toContain("picture dictionary for children");
        expect(prompt).toContain("Never a keyword for something that is not in the text.");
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
      expect(buildPrompt(lang, "very")).toContain("never the key facts");
      expect(buildPrompt(lang, "easy")).not.toContain("Very simple:");
    }
  });

  it("uses 12/14 for easy and 7/12 for very", () => {
    expect(LEVELS.easy).toMatchObject({ words: 12, lines: 14 });
    expect(LEVELS.very).toMatchObject({ words: 7, lines: 12 });
  });
});

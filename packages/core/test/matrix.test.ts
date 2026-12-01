import { describe, expect, it } from "vitest";
import {
  escapeHtml,
  LEVELS,
  parseLines,
  readAiText,
  renderHtml,
  renderJson,
  SimplifyResponseSchema,
} from "../src/index.js";
import type { Lang, Level, Line } from "../src/index.js";
import {
  dirtyKeywords,
  emptyResponse,
  linesNotArray,
  manualLines,
  overflowLines,
  plainText,
  REAL_FORMATS,
  truncatedJson,
  whitespaceResponse,
} from "./fixtures/ai-responses.js";
import type { ExampleLine, RealFormat } from "./fixtures/ai-responses.js";
import { EXAMPLE_INDEX, LANG_CODES, LEVEL_CODES } from "./fixtures/examples.js";
import type { ManualExampleName } from "./fixtures/examples.js";

const EXAMPLE_NAMES = Object.keys(EXAMPLE_INDEX) as ManualExampleName[];
const FORMAT_NAMES = Object.keys(REAL_FORMATS) as RealFormat[];

const COMBOS = EXAMPLE_NAMES.flatMap((name) =>
  LANG_CODES.flatMap((lang) => LEVEL_CODES.map((level) => ({ name, lang, level }))),
);

function simplifyFromAi(out: unknown, level: Level): Line[] {
  return parseLines(readAiText(out), LEVELS[level].lines);
}

function expectedKeyword(keyword: string): string {
  return keyword.toLowerCase().replace(":", "");
}

function expectedLines(lines: readonly ExampleLine[]): Line[] {
  return lines.map((line) => ({ text: line.text, keywords: line.keywords.map(expectedKeyword) }));
}

function expectRenderable(lines: Line[], lang: Lang): void {
  expect(SimplifyResponseSchema.parse({ lines })).toEqual({ lines });
  expect(JSON.parse(renderJson(lines))).toEqual({ lines });
  const html = renderHtml(lines, { lang });
  expect(html.match(/<li>/g)).toHaveLength(lines.length);
  expect(html).toContain(`<ol class="easy-read" lang="${lang}">`);
  for (const line of lines) expect(html).toContain(`<span>${escapeHtml(line.text)}</span>`);
}

describe.each(COMBOS)("AI response matrix: $name/$lang/$level", ({ name, lang, level }) => {
  const source = manualLines(name, lang, level);
  const payload = { lines: source };

  it.each(FORMAT_NAMES)("reads the %s format", (format) => {
    const lines = simplifyFromAi(REAL_FORMATS[format](payload), level);
    expect(lines).toEqual(expectedLines(source));
    expectRenderable(lines, lang);
  });

  it("returns [] for an empty response", () => {
    expect(simplifyFromAi(emptyResponse(), level)).toEqual([]);
  });

  it("returns [] for a whitespace-only response", () => {
    expect(simplifyFromAi(whitespaceResponse(), level)).toEqual([]);
  });

  it("returns [] for truncated JSON", () => {
    expect(simplifyFromAi(truncatedJson(payload), level)).toEqual([]);
  });

  it("returns [] when lines is not an array", () => {
    expect(simplifyFromAi(linesNotArray(payload), level)).toEqual([]);
  });

  it("cleans dirty keywords and keeps at most 2", () => {
    const lines = simplifyFromAi(dirtyKeywords(payload), level);
    expect(lines).toEqual(
      source.map((line) => ({
        text: line.text,
        keywords: [...line.keywords.map(expectedKeyword), "extra", "otra"].slice(0, 2),
      })),
    );
    expectRenderable(lines, lang);
  });

  it("splits plain text without JSON into the same sentences without keywords", () => {
    const lines = simplifyFromAi(plainText(payload), level);
    expect(lines).toEqual(source.map((line) => ({ text: line.text, keywords: [] })));
    expectRenderable(lines, lang);
  });

  it(`cuts overflowing responses at ${String(LEVELS[level].lines)} lines`, () => {
    const max = LEVELS[level].lines;
    const expected = expectedLines(source);
    const lines = simplifyFromAi(overflowLines(payload), level);
    expect(lines).toHaveLength(max);
    expect(lines).toEqual(
      Array.from({ length: max }, (_, index) => expected[index % expected.length]),
    );
    expectRenderable(lines, lang);
  });
});

describe("AI response matrix: literal anchors", () => {
  it("cleans the pt school keywords from a dirty response", () => {
    const lines = simplifyFromAi(
      dirtyKeywords({ lines: manualLines("school", "pt", "easy") }),
      "easy",
    );
    expect(lines).toEqual([
      { text: "Não tem escola na segunda.", keywords: ["svgcalendar", "svgnoschool"] },
      { text: "Estão consertando o prédio.", keywords: ["svgwrench", "extra"] },
    ]);
  });

  it("lowercases the en Tuesday keyword from a choices response", () => {
    const payload = { lines: manualLines("vaccines", "en", "very") };
    expect(simplifyFromAi(REAL_FORMATS.openAiChoices(payload), "very")).toEqual([
      { text: "Tuesday: vaccines.", keywords: ["tuesday", "vaccine"] },
      { text: "Bring your booklet.", keywords: ["notebook"] },
      { text: "An adult signs it.", keywords: ["sign"] },
    ]);
  });

  it("keeps es accents when splitting a plain-text response", () => {
    const lines = simplifyFromAi(plainText({ lines: manualLines("rights", "es", "easy") }), "easy");
    expect(lines.map((line) => line.text)).toEqual([
      "Todos los chicos y chicas tienen derechos.",
      "Tienes derecho a ir a la escuela.",
      "Tienes derecho a que cuiden tu salud.",
      "Tienes derecho a jugar.",
      "Tienes derecho a decir lo que piensas.",
      "Tus derechos son iguales a los de todos.",
    ]);
  });
});

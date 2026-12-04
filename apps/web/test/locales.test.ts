import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { ATTRIBUTION, type Lang } from "@hablalo/easy-read";
import { describe, expect, it } from "vitest";
import { createI18n, resources, SUPPORTED_LANGS } from "../src/i18n";

const PROTOTYPE_HTML = resolve(import.meta.dirname, "../../../prototype/public/index.html");

const UNUSED_PROTOTYPE_KEYS = [
  "howTitle",
  "howSub",
  "soon",
  "f1t",
  "f1d",
  "f2t",
  "f2d",
  "f3t",
  "f3d",
  "f4t",
  "f4d",
];
const PLURAL_PROTOTYPE_KEY = "lines";
const NEW_KEYS = [
  "lines_one",
  "lines_other",
  "lines_zero",
  "calendarDay",
  "home",
  "nav.back",
  "sizeNormal",
  "sizeLarge",
  "sizeXLarge",
  "title",
  "noVoice",
];

type PrototypeTexts = Record<string, string | ((count: number) => string)>;

function readPrototypeI18n(): Record<Lang, PrototypeTexts> {
  const html = readFileSync(PROTOTYPE_HTML, "utf8").replace(/\r\n/g, "\n");
  const start = html.indexOf("const I18N = {");
  const end = html.indexOf("\n};", start);
  const literal = html.slice(html.indexOf("{", start), end + 2);
  return runInNewContext(`(${literal})`) as Record<Lang, PrototypeTexts>;
}

function flatten(messages: object, prefix = ""): Record<string, string> {
  const flat: Record<string, string> = {};
  for (const [key, value] of Object.entries(messages) as [string, unknown][]) {
    const path = `${prefix}${key}`;
    if (typeof value === "string") flat[path] = value;
    else if (typeof value === "object" && value !== null)
      Object.assign(flat, flatten(value, `${path}.`));
  }
  return flat;
}

function localeOf(lang: Lang): Record<string, string> {
  return flatten(resources[lang].translation);
}

describe("locales", () => {
  it("cover es, pt and en", () => {
    expect([...SUPPORTED_LANGS]).toEqual(["es", "pt", "en"]);
  });

  it("share the same set of keys", () => {
    const keys = (lang: Lang) => Object.keys(localeOf(lang)).sort();
    expect(keys("pt")).toEqual(keys("es"));
    expect(keys("en")).toEqual(keys("es"));
  });

  it("have no empty values", () => {
    for (const lang of SUPPORTED_LANGS) {
      for (const value of Object.values(localeOf(lang))) expect(value.trim()).not.toBe("");
    }
  });

  it("use the same attribution text as the core toolkit", () => {
    for (const lang of SUPPORTED_LANGS) expect(localeOf(lang).attribution).toBe(ATTRIBUTION[lang]);
  });

  it("pluralise the sentence counter", () => {
    const i18n = createI18n("es");
    expect(i18n.t("lines", { count: 1 })).toBe("1 frase fácil");
    expect(i18n.t("lines", { count: 4 })).toBe("4 frases fáciles");
    expect(i18n.t("lines", { count: 1, lng: "en" })).toBe("1 easy sentence");
    expect(i18n.t("lines", { count: 3, lng: "pt" })).toBe("3 frases fáceis");
  });

  it("keep the prototype plural for zero sentences in every language", () => {
    const i18n = createI18n("es");
    expect(i18n.t("lines", { count: 0 })).toBe("0 frases fáciles");
    expect(i18n.t("lines", { count: 0, lng: "pt" })).toBe("0 frases fáceis");
    expect(i18n.t("lines", { count: 0, lng: "en" })).toBe("0 easy sentences");
  });

  it("warn in every language when the browser cannot read aloud", () => {
    expect(SUPPORTED_LANGS.map((lang) => localeOf(lang).noVoice)).toEqual([
      "Tu navegador no puede leer en voz alta.",
      "Seu navegador não consegue ler em voz alta.",
      "Your browser can't read aloud.",
    ]);
  });

  it("keep the Volver label under nav.back with no flat back key", () => {
    expect(SUPPORTED_LANGS.map((lang) => localeOf(lang)["nav.back"])).toEqual([
      "Volver",
      "Voltar",
      "Back",
    ]);
    for (const lang of SUPPORTED_LANGS) expect(localeOf(lang)).not.toHaveProperty("back");
  });

  it("translate the calendar day used by the school example icon", () => {
    expect(SUPPORTED_LANGS.map((lang) => localeOf(lang).calendarDay)).toEqual([
      "LUN",
      "SEG",
      "MON",
    ]);
  });

  describe.skipIf(!existsSync(PROTOTYPE_HTML))("match the prototype I18N object", () => {
    const prototype = existsSync(PROTOTYPE_HTML) ? readPrototypeI18n() : undefined;

    it.each(SUPPORTED_LANGS)("%s has every used prototype key with the same value", (lang) => {
      const source = prototype?.[lang] ?? {};
      const expected: Record<string, string> = {};
      for (const [key, value] of Object.entries(source)) {
        if (UNUSED_PROTOTYPE_KEYS.includes(key) || key === PLURAL_PROTOTYPE_KEY) continue;
        if (typeof value === "string") expected[key] = value;
      }
      const locale = localeOf(lang);
      const migrated = Object.fromEntries(
        Object.entries(locale).filter(([key]) => !NEW_KEYS.includes(key)),
      );
      expect(migrated).toEqual(expected);
    });

    it.each(SUPPORTED_LANGS)("%s keeps the prototype sentence counter for many lines", (lang) => {
      const counter = prototype?.[lang][PLURAL_PROTOTYPE_KEY];
      expect(typeof counter).toBe("function");
      if (typeof counter !== "function") return;
      const i18n = createI18n(lang);
      for (const count of [2, 5, 14]) expect(i18n.t("lines", { count })).toBe(counter(count));
    });
  });
});

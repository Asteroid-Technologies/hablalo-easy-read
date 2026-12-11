import { describe, expect, it } from "vitest";
import { createI18n, detectInitialLang, toSupportedLang } from "../src/i18n";

describe("detectInitialLang", () => {
  it("prefers the saved language", () => {
    expect(detectInitialLang("pt", "en-US")).toBe("pt");
  });

  it("falls back to a supported browser language", () => {
    expect(detectInitialLang(undefined, "en-US")).toBe("en");
    expect(detectInitialLang(undefined, "PT-br")).toBe("pt");
  });

  it("falls back to Spanish for unsupported or missing browser languages", () => {
    expect(detectInitialLang(undefined, "fr-FR")).toBe("es");
    expect(detectInitialLang(undefined, undefined)).toBe("es");
    expect(detectInitialLang(undefined, "")).toBe("es");
  });
});

describe("toSupportedLang", () => {
  it("rejects unknown values", () => {
    expect(toSupportedLang("de")).toBeUndefined();
    expect(toSupportedLang(undefined)).toBeUndefined();
  });
});

describe("createI18n", () => {
  it("sets html[lang] and the translated title on start and on change", async () => {
    const i18n = createI18n("pt");
    expect(document.documentElement.lang).toBe("pt");
    expect(document.title).toBe("Háblalo Easy Read · Texto simplificado com pictogramas");

    await i18n.changeLanguage("en");
    expect(document.documentElement.lang).toBe("en");
    expect(document.title).toBe("Háblalo Easy Read · Simplified text with pictograms");
  });
});

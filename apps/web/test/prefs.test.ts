import { describe, expect, it } from "vitest";
import {
  applyPrefs,
  DARK_SCHEME_CLASS,
  DEFAULT_PREFS,
  PREFS_STORAGE_KEY,
  readStoredPrefs,
  savePrefs,
} from "../src/lib/prefs";

describe("readStoredPrefs", () => {
  it("returns defaults when nothing is stored", () => {
    expect(readStoredPrefs()).toEqual({ prefs: DEFAULT_PREFS, lang: undefined });
  });

  it("reads prefs and language saved by the prototype format", () => {
    localStorage.setItem(
      PREFS_STORAGE_KEY,
      JSON.stringify({ fs: 2, hc: true, dark: false, dys: true, rate: 1.1, lang: "en" }),
    );
    expect(readStoredPrefs()).toEqual({
      prefs: { fs: 2, hc: true, dark: false, dys: true, rate: 1.1 },
      lang: "en",
    });
  });

  it("replaces invalid fields with defaults", () => {
    localStorage.setItem(
      PREFS_STORAGE_KEY,
      JSON.stringify({ fs: 7, hc: "yes", dark: true, rate: 9, lang: "fr" }),
    );
    expect(readStoredPrefs()).toEqual({ prefs: { ...DEFAULT_PREFS, dark: true }, lang: undefined });
  });

  it("survives broken JSON and non-object values", () => {
    localStorage.setItem(PREFS_STORAGE_KEY, "{broken");
    expect(readStoredPrefs().prefs).toEqual(DEFAULT_PREFS);
    localStorage.setItem(PREFS_STORAGE_KEY, "42");
    expect(readStoredPrefs().prefs).toEqual(DEFAULT_PREFS);
  });

  it("survives a storage that throws", () => {
    const storage = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
    };
    expect(readStoredPrefs(storage).prefs).toEqual(DEFAULT_PREFS);
    expect(savePrefs(DEFAULT_PREFS, "es", storage)).toBe(false);
  });
});

describe("savePrefs", () => {
  it("stores prefs together with the language", () => {
    expect(savePrefs({ ...DEFAULT_PREFS, dark: true }, "pt")).toBe(true);
    expect(JSON.parse(localStorage.getItem(PREFS_STORAGE_KEY) ?? "null")).toEqual({
      ...DEFAULT_PREFS,
      dark: true,
      lang: "pt",
    });
  });
});

describe("applyPrefs", () => {
  it("puts size classes on html and theme classes on body", () => {
    applyPrefs({ fs: 2, hc: true, dark: true, dys: true, rate: 0.9 });
    expect(document.documentElement).toHaveClass("fs-2");
    expect(document.documentElement).not.toHaveClass("fs-1");
    expect(document.body).toHaveClass("hc", "dark", "dys");

    applyPrefs(DEFAULT_PREFS);
    expect(document.documentElement).not.toHaveClass("fs-1", "fs-2");
    expect(document.body).not.toHaveClass("hc", "dark", "dys");
  });

  it("marks html with a dark color scheme when dark mode or high contrast is on", () => {
    applyPrefs({ ...DEFAULT_PREFS, dark: true });
    expect(document.documentElement).toHaveClass(DARK_SCHEME_CLASS);
    applyPrefs({ ...DEFAULT_PREFS, hc: true });
    expect(document.documentElement).toHaveClass(DARK_SCHEME_CLASS);
    applyPrefs(DEFAULT_PREFS);
    expect(document.documentElement).not.toHaveClass(DARK_SCHEME_CLASS);
  });
});

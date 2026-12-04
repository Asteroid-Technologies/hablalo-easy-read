import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const PROTOTYPE_HTML = resolve(import.meta.dirname, "../../../prototype/public/index.html");
const TOKENS_CSS = resolve(import.meta.dirname, "../src/styles/tokens.css");
const COLOR_TOKENS = [
  "--accent",
  "--accent-ink",
  "--bg",
  "--fg",
  "--muted",
  "--box",
  "--chip",
  "--border",
  "--shadow",
  "--hl",
];
const THEMES = [":root", "body.dark", "body.hc"];

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/(^|[^\d])\.(\d)/g, "$10.$2")
    .replace(/^#ffffff$/, "#fff");
}

function blockOf(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`(?:^|[\\s}])${escaped}\\s*\\{([^}]*)\\}`).exec(css);
  if (!match?.[1]) throw new Error(`Missing ${selector} block.`);
  return match[1];
}

function declarationsOf(block: string): Map<string, string> {
  const result = new Map<string, string>();
  for (const declaration of block.split(";")) {
    const colon = declaration.indexOf(":");
    if (colon === -1) continue;
    const name = declaration.slice(0, colon).trim();
    if (name.startsWith("/*")) continue;
    result.set(name, normalize(declaration.slice(colon + 1).replace(/\/\*.*?\*\//g, "")));
  }
  return result;
}

const tokensCss = readFileSync(TOKENS_CSS, "utf8");

describe.skipIf(!existsSync(PROTOTYPE_HTML))("tokens.css matches the prototype", () => {
  const prototypeCss = existsSync(PROTOTYPE_HTML)
    ? readFileSync(PROTOTYPE_HTML, "utf8").replace(/\/\*[\s\S]*?\*\//g, "")
    : "";

  it.each(THEMES)("%s defines the same color tokens", (selector) => {
    const expected = declarationsOf(blockOf(prototypeCss, selector));
    const actual = declarationsOf(blockOf(tokensCss, selector));
    for (const token of COLOR_TOKENS) {
      expect(expected.get(token), `prototype ${selector} ${token}`).toBeDefined();
      expect(actual.get(token), `${selector} ${token}`).toBe(expected.get(token));
    }
  });

  it("keeps the prototype font stack as the base font", () => {
    const expected = declarationsOf(blockOf(prototypeCss, ":root")).get("--font");
    expect(expected).toContain("atkinsonhyperlegible");
    expect(declarationsOf(blockOf(tokensCss, ":root")).get("--font-base")).toBe(expected);
  });

  it("declares high contrast after dark mode so it wins when both are on", () => {
    expect(tokensCss.indexOf("body.hc {")).toBeGreaterThan(tokensCss.indexOf("body.dark {"));
  });
});

describe("tokens.css user decisions", () => {
  it("D1: scales the whole interface from html with relative sizes", () => {
    expect(declarationsOf(blockOf(tokensCss, ":root")).get("font-size")).toBe("100%");
    expect(declarationsOf(blockOf(tokensCss, "html.fs-1")).get("font-size")).toBe("118.75%");
    expect(declarationsOf(blockOf(tokensCss, "html.fs-2")).get("font-size")).toBe("143.75%");
  });

  it("D2: the legible font uses Lexend without a circular --font reference", () => {
    const dys = declarationsOf(blockOf(tokensCss, "body.dys"));
    expect(dys.get("--font")).toBe(normalize('"Lexend", var(--font-base)'));
    expect(dys.get("letter-spacing")).toBe("0.03em");
    expect(dys.get("word-spacing")).toBe("0.12em");
  });

  it("D9: dark and high contrast use a dark color scheme", () => {
    expect(tokensCss).toMatch(/body\.dark,\s*body\.hc\s*\{\s*color-scheme:\s*dark;?\s*\}/);
  });

  it("3d: html takes the dark color scheme so the page scrollbar is dark", () => {
    expect(declarationsOf(blockOf(tokensCss, "html.scheme-dark")).get("color-scheme")).toBe("dark");
  });

  it("Q1: defines a visible hover token per theme", () => {
    expect(declarationsOf(blockOf(tokensCss, ":root")).get("--hover")).toBe("#f1f3f4");
    expect(declarationsOf(blockOf(tokensCss, "body.dark")).get("--hover")).toBe("#3c4043");
    expect(declarationsOf(blockOf(tokensCss, "body.hc")).get("--hover")).toBe("#000");
  });
});

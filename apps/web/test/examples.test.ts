import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { MANUAL_EXAMPLES } from "../../../packages/core/test/fixtures/examples";
import rawExamples from "../src/examples/examples.json";
import { EXAMPLES, findExample, parseExamples } from "../src/lib/examples";

const PROTOTYPE_HTML = resolve(import.meta.dirname, "../../../prototype/public/index.html");

function readPrototypeExamples(): unknown {
  const html = readFileSync(PROTOTYPE_HTML, "utf8").replace(/\r\n/g, "\n");
  const start = html.indexOf("const EXAMPLES = {");
  const end = html.indexOf("\n};", start);
  const literal = html.slice(html.indexOf("{", start), end + 2);
  const examples: unknown = runInNewContext(`(${literal})`);
  return JSON.parse(JSON.stringify(examples));
}

const SCHOOL_ES = rawExamples.es[0]?.text ?? "";

describe("examples.json", () => {
  it.skipIf(!existsSync(PROTOTYPE_HTML))("matches the prototype EXAMPLES block verbatim", () => {
    expect(rawExamples).toEqual(readPrototypeExamples());
  });

  it("matches the core manual examples", () => {
    expect(rawExamples).toEqual(JSON.parse(JSON.stringify(MANUAL_EXAMPLES)));
  });
});

describe("EXAMPLES loader", () => {
  it("converts manual lines to core Line objects for both levels", () => {
    const school = EXAMPLES.es[0];
    expect(school?.label).toBe("Aviso de la escuela");
    expect(school?.easy).toEqual([
      { text: "No hay escuela el lunes.", keywords: ["svg:calendar", "svg:noschool"] },
      { text: "Están arreglando el edificio.", keywords: ["svg:wrench"] },
    ]);
    expect(school?.very[0]).toEqual({
      text: "Lunes: no hay escuela.",
      keywords: ["svg:calendar", "svg:noschool"],
    });
  });

  it("has three examples per language", () => {
    expect(EXAMPLES.es).toHaveLength(3);
    expect(EXAMPLES.pt).toHaveLength(3);
    expect(EXAMPLES.en).toHaveLength(3);
  });

  it.each([
    ["a missing language", { es: rawExamples.es, pt: rawExamples.pt }],
    [
      "a line that is not a pair",
      { ...rawExamples, en: [{ ...rawExamples.en[0], easy: [["x"]] }] },
    ],
    ["an empty text", { ...rawExamples, es: [{ ...rawExamples.es[0], text: "" }] }],
    ["a non-object", "nope"],
  ])("rejects %s", (_name, raw) => {
    expect(() => parseExamples(raw)).toThrow();
  });
});

describe("findExample", () => {
  it("finds an example ignoring surrounding spaces", () => {
    const match = findExample(`  \n${SCHOOL_ES}  `);
    expect(match).toMatchObject({ lang: "es", index: 0 });
    expect(match?.example.text).toBe(SCHOOL_ES);
  });

  it("finds examples of any language", () => {
    const vaccines = EXAMPLES.pt[2]?.text ?? "";
    expect(findExample(vaccines)).toMatchObject({ lang: "pt", index: 2 });
    const rights = EXAMPLES.en[1]?.text ?? "";
    expect(findExample(rights)).toMatchObject({ lang: "en", index: 1 });
  });

  it("returns null for other texts and for empty text", () => {
    expect(findExample("La escuela abre el martes.")).toBeNull();
    expect(findExample("   ")).toBeNull();
  });
});

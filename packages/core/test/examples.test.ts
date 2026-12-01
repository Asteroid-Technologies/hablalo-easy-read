import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { MANUAL_EXAMPLES } from "./fixtures/examples.js";

const PROTOTYPE_HTML = fileURLToPath(
  new URL("../../../prototype/public/index.html", import.meta.url),
);

function readPrototypeExamples(): unknown {
  const html = readFileSync(PROTOTYPE_HTML, "utf8").replace(/\r\n/g, "\n");
  const start = html.indexOf("const EXAMPLES = {");
  const end = html.indexOf("\n};", start);
  const literal = html.slice(html.indexOf("{", start), end + 2);
  const examples: unknown = runInNewContext(`(${literal})`);
  return JSON.parse(JSON.stringify(examples));
}

describe("manual examples", () => {
  it.skipIf(!existsSync(PROTOTYPE_HTML))("match the prototype EXAMPLES block verbatim", () => {
    expect(MANUAL_EXAMPLES).toEqual(readPrototypeExamples());
  });

  it("cover school, rights and vaccines in es, pt and en", () => {
    for (const examples of Object.values(MANUAL_EXAMPLES)) expect(examples).toHaveLength(3);
  });
});

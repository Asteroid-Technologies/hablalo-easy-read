import { describe, expect, it } from "vitest";
import {
  ERROR_STATUS,
  ErrorCodeSchema,
  ErrorResponseSchema,
  LineSchema,
  MAX_CHARS,
  SimplifyRequestSchema,
  SimplifyResponseSchema,
  truncateText,
} from "../src/index.js";

describe("SimplifyRequestSchema", () => {
  it("defaults lang to es and level to easy", () => {
    expect(SimplifyRequestSchema.parse({ text: "Hola" })).toEqual({
      text: "Hola",
      lang: "es",
      level: "easy",
    });
  });

  it("trims the text", () => {
    expect(SimplifyRequestSchema.parse({ text: "  Hola  ", lang: "pt", level: "very" })).toEqual({
      text: "Hola",
      lang: "pt",
      level: "very",
    });
  });

  it("rejects unsupported languages and levels", () => {
    expect(SimplifyRequestSchema.safeParse({ text: "Hola", lang: "fr" }).success).toBe(false);
    expect(SimplifyRequestSchema.safeParse({ text: "Hola", level: "hard" }).success).toBe(false);
  });

  it.each(["", "   ", "\n\t"])("rejects empty text %j", (text) => {
    expect(SimplifyRequestSchema.safeParse({ text }).success).toBe(false);
  });

  it("rejects a missing or non-string text", () => {
    expect(SimplifyRequestSchema.safeParse({}).success).toBe(false);
    expect(SimplifyRequestSchema.safeParse({ text: 42 }).success).toBe(false);
  });
});

describe("LineSchema and SimplifyResponseSchema", () => {
  it("accepts up to 2 keywords", () => {
    expect(LineSchema.safeParse({ text: "Hola.", keywords: ["a", "b"] }).success).toBe(true);
    expect(LineSchema.safeParse({ text: "Hola.", keywords: ["a", "b", "c"] }).success).toBe(false);
  });

  it("validates a response", () => {
    const response = { lines: [{ text: "Hola.", keywords: ["sol"] }] };
    expect(SimplifyResponseSchema.parse(response)).toEqual(response);
  });
});

describe("contract", () => {
  it.each([
    ["es", "easy"],
    ["es", "very"],
    ["pt", "easy"],
    ["pt", "very"],
    ["en", "easy"],
    ["en", "very"],
  ])("accepts the request { text, lang: %s, level: %s }", (lang, level) => {
    const request = { text: "La escuela cierra el lunes.", lang, level };
    expect(SimplifyRequestSchema.parse(request)).toEqual(request);
  });

  it("accepts the documented response shape", () => {
    const response = { lines: [{ text: "Frase corta.", keywords: ["palabra"] }] };
    expect(SimplifyResponseSchema.parse(response)).toEqual(response);
  });

  it.each([
    { text: "Hola", lang: "fr", level: "easy" },
    { text: "Hola", lang: "ES", level: "easy" },
    { text: "Hola", lang: "es", level: "hard" },
    { text: "Hola", lang: "es", level: "simple" },
  ])("rejects lang/level outside the enums: %j", (request) => {
    expect(SimplifyRequestSchema.safeParse(request).success).toBe(false);
  });
});

describe("errors", () => {
  const expectedStatus = {
    not_found: 404,
    method_not_allowed: 405,
    origin_not_allowed: 403,
    invalid_json: 400,
    empty_text: 400,
    empty_result: 502,
    quota_exceeded: 429,
    ai_error: 502,
    invalid_request: 400,
    payload_too_large: 413,
    rate_limited: 429,
  } as const;

  it.each(ErrorCodeSchema.options)("maps %s to its HTTP status", (code) => {
    expect(ERROR_STATUS[code]).toBe(expectedStatus[code]);
    expect(ErrorResponseSchema.parse({ error: code })).toEqual({ error: code });
  });

  it("has a status for every error code and nothing else", () => {
    expect(Object.keys(ERROR_STATUS).sort()).toEqual([...ErrorCodeSchema.options].sort());
  });

  it("rejects unknown error codes", () => {
    expect(ErrorResponseSchema.safeParse({ error: "boom" }).success).toBe(false);
  });
});

describe("truncateText", () => {
  it("trims and cuts the text at MAX_CHARS like the worker", () => {
    expect(MAX_CHARS).toBe(6000);
    const long = `  ${"a".repeat(MAX_CHARS + 50)}  `;
    expect(truncateText(long)).toBe("a".repeat(MAX_CHARS));
    expect(truncateText("  hola  ")).toBe("hola");
  });

  it("never splits an emoji at the MAX_CHARS border", () => {
    const result = truncateText(`${"a".repeat(MAX_CHARS - 1)}😀`);
    expect(result.length).toBeLessThanOrEqual(MAX_CHARS);
    expect(result).toBe("a".repeat(MAX_CHARS - 1));
    expect(() => encodeURIComponent(result)).not.toThrow();
  });

  it("keeps a whole emoji that fits before MAX_CHARS", () => {
    const text = `${"a".repeat(MAX_CHARS - 2)}😀b`;
    expect(truncateText(text)).toBe(`${"a".repeat(MAX_CHARS - 2)}😀`);
  });

  it("keeps plain text at the border unchanged", () => {
    expect(truncateText("e".repeat(MAX_CHARS))).toBe("e".repeat(MAX_CHARS));
    expect(truncateText("e".repeat(MAX_CHARS + 1))).toBe("e".repeat(MAX_CHARS));
  });
});

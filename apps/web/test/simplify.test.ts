import { basicSimplify, MAX_CHARS, truncateText, type ErrorCode } from "@hablalo/easy-read";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSimplifyApi, type ApiFetch } from "../src/lib/api";
import { EXAMPLES } from "../src/lib/examples";
import { basicOutcome, simplify } from "../src/lib/simplify";
import { abortableNeverEndingFetch, API_URL, brokenJsonResponse, jsonResponse } from "./apiHelpers";

const TEXT =
  "El centro de salud atenderá solamente por la mañana durante el mes de enero. Las personas que necesiten turnos deberán pedirlos por teléfono.";
const AI_LINES = [{ text: "El centro de salud abre a la mañana.", keywords: ["médico"] }];

function apiWith(fetchMock: ApiFetch) {
  return createSimplifyApi({ url: API_URL, fetch: fetchMock });
}

afterEach(() => {
  vi.useRealTimers();
});

describe("simplify", () => {
  it.each(["easy", "very"] as const)(
    "uses manual %s lines for an example, without fetch",
    async (level) => {
      const fetchMock = vi.fn<ApiFetch>();
      const school = EXAMPLES.en[0];
      const outcome = await simplify(` ${school?.text ?? ""} `, "es", level, {
        api: apiWith(fetchMock),
      });
      expect(outcome).toEqual({
        lines: school?.[level],
        lang: "en",
        source: "example",
        aiDown: false,
      });
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("returns the AI lines when the API answers", async () => {
    const fetchMock = vi.fn<ApiFetch>(() => Promise.resolve(jsonResponse({ lines: AI_LINES })));
    const outcome = await simplify(TEXT, "es", "easy", { api: apiWith(fetchMock) });
    expect(outcome).toEqual({ lines: AI_LINES, lang: "es", source: "ai", aiDown: false });
  });

  it.each<[number, ErrorCode]>([
    [400, "invalid_json"],
    [400, "invalid_request"],
    [400, "empty_text"],
    [403, "origin_not_allowed"],
    [413, "payload_too_large"],
    [429, "rate_limited"],
    [429, "quota_exceeded"],
    [502, "ai_error"],
    [502, "empty_result"],
  ])("falls back to the basic version on %i %s", async (status, error) => {
    const fetchMock = vi.fn<ApiFetch>(() => Promise.resolve(jsonResponse({ error }, status)));
    const outcome = await simplify(TEXT, "pt", "very", { api: apiWith(fetchMock) });
    expect(outcome).toEqual({
      lines: basicSimplify(TEXT, "pt", "very"),
      lang: "pt",
      source: "basic",
      aiDown: true,
    });
  });

  it.each<[string, ApiFetch]>([
    ["a network error", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["invalid JSON", () => Promise.resolve(brokenJsonResponse())],
    ["an empty list", () => Promise.resolve(jsonResponse({ lines: [] }))],
    ["a response outside the schema", () => Promise.resolve(jsonResponse({ lines: "nope" }))],
  ])("falls back to the basic version on %s", async (_name, fetchMock) => {
    const outcome = await simplify(TEXT, "es", "easy", { api: apiWith(fetchMock) });
    expect(outcome.aiDown).toBe(true);
    expect(outcome.lines).toEqual(basicSimplify(TEXT, "es", "easy"));
  });

  it("falls back to the basic version after the 25 second timeout", async () => {
    vi.useFakeTimers();
    const pending = simplify(TEXT, "en", "easy", { api: apiWith(abortableNeverEndingFetch()) });
    await vi.advanceTimersByTimeAsync(25000);
    await expect(pending).resolves.toMatchObject({ source: "basic", aiDown: true });
  });

  it("uses the basic version without a warning or fetch when there is no API", async () => {
    const outcome = await simplify(TEXT, "es", "easy", { api: null });
    expect(outcome).toEqual({
      lines: basicSimplify(TEXT, "es", "easy"),
      lang: "es",
      source: "basic",
      aiDown: false,
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("can return no lines for a single word", async () => {
    const outcome = await simplify("Hola", "es", "easy", { api: null });
    expect(outcome.lines).toEqual([]);
  });

  it("asks the API once for a repeated text thanks to the cache", async () => {
    const fetchMock = vi.fn<ApiFetch>(() => Promise.resolve(jsonResponse({ lines: AI_LINES })));
    const api = apiWith(fetchMock);
    await simplify(TEXT, "es", "easy", { api });
    await simplify(TEXT, "es", "easy", { api });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("basic fallback limit", () => {
  const LONG = "Una frase de prueba para el respaldo. ".repeat(2000);

  function charsOf(lines: readonly { readonly text: string }[]): number {
    return lines.reduce((total, line) => total + line.text.length, 0);
  }

  it("simplifies only the first MAX_CHARS characters, like the API", () => {
    const outcome = basicOutcome(LONG, "es", "easy", true);

    expect(outcome.lines).toEqual(basicSimplify(truncateText(LONG), "es", "easy"));
    expect(charsOf(outcome.lines)).toBeLessThanOrEqual(MAX_CHARS);
  });

  it("applies the limit without API and when the API fails", async () => {
    const expected = basicSimplify(truncateText(LONG), "es", "very");
    const failing = apiWith(vi.fn<ApiFetch>(() => Promise.reject(new Error("blocked"))));

    await expect(simplify(LONG, "es", "very", { api: null })).resolves.toMatchObject({
      lines: expected,
    });
    await expect(simplify(LONG, "es", "very", { api: failing })).resolves.toMatchObject({
      lines: expected,
      aiDown: true,
    });
  });
});

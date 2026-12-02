import { MAX_CHARS, truncateText } from "@hablalo/easy-read";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CACHE_LIMIT,
  createSimplifyApi,
  DEFAULT_TIMEOUT_MS,
  SimplifyApiError,
  type ApiFetch,
} from "../src/lib/api";
import {
  abortableNeverEndingFetch,
  abortableSlowBodyFetch,
  API_URL,
  brokenJsonResponse,
  jsonResponse,
  sentBody,
} from "./apiHelpers";

const LINES = [{ text: "No hay escuela el lunes.", keywords: ["lunes", "escuela"] }];

function okFetch() {
  return vi.fn<ApiFetch>(() => Promise.resolve(jsonResponse({ lines: LINES })));
}

function bodyOf(fetchMock: ReturnType<typeof okFetch>, call = 0): unknown {
  return sentBody(fetchMock.mock.calls[call]?.[1]);
}

afterEach(() => {
  vi.useRealTimers();
});

describe("createSimplifyApi", () => {
  it("posts JSON with the text, language and level", async () => {
    const fetchMock = okFetch();
    const api = createSimplifyApi({ url: API_URL, fetch: fetchMock });
    await expect(api.simplify("  Texto de prueba.  ", "pt", "very")).resolves.toEqual(LINES);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(API_URL);
    expect(init?.method).toBe("POST");
    expect(init?.headers).toEqual({ "Content-Type": "application/json" });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(bodyOf(fetchMock)).toEqual({ text: "Texto de prueba.", lang: "pt", level: "very" });
  });

  it("sends truncateText of a long text without splitting a surrogate pair", async () => {
    const fetchMock = okFetch();
    const api = createSimplifyApi({ url: API_URL, fetch: fetchMock });
    const long = `${"a".repeat(MAX_CHARS - 1)}😀${"b".repeat(50)}`;
    await api.simplify(long, "es", "easy");
    const sent = (bodyOf(fetchMock) as { text: string }).text;
    expect(sent).toBe(truncateText(long));
    expect(sent.length).toBeLessThanOrEqual(MAX_CHARS);
    expect(sent.endsWith("a")).toBe(true);
  });

  it("caches correct answers per language, level and text", async () => {
    const fetchMock = okFetch();
    const api = createSimplifyApi({ url: API_URL, fetch: fetchMock });
    await api.simplify("Hola mundo.", "es", "easy");
    await api.simplify("Hola mundo.", "es", "easy");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await api.simplify("Hola mundo.", "en", "easy");
    await api.simplify("Hola mundo.", "es", "very");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("does not cache errors", async () => {
    const fetchMock = vi
      .fn<ApiFetch>()
      .mockResolvedValueOnce(jsonResponse({ error: "ai_error" }, 502))
      .mockResolvedValueOnce(jsonResponse({ lines: LINES }));
    const api = createSimplifyApi({ url: API_URL, fetch: fetchMock });
    await expect(api.simplify("Hola mundo.", "es", "easy")).rejects.toMatchObject({
      failure: "http",
      status: 502,
    });
    await expect(api.simplify("Hola mundo.", "es", "easy")).resolves.toEqual(LINES);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["an invalid schema", { lines: [{ text: "", keywords: [] }] }, "invalid_response"],
    [
      "too many keywords",
      { lines: [{ text: "Hola.", keywords: ["a", "b", "c"] }] },
      "invalid_response",
    ],
    ["a missing lines field", { result: [] }, "invalid_response"],
    ["an empty list", { lines: [] }, "empty_result"],
  ])("rejects %s", async (_name, body, failure) => {
    const api = createSimplifyApi({
      url: API_URL,
      fetch: () => Promise.resolve(jsonResponse(body)),
    });
    const error: unknown = await api.simplify("Hola mundo.", "es", "easy").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(SimplifyApiError);
    expect(error).toMatchObject({ failure });
  });

  it("rejects invalid JSON and network errors", async () => {
    const broken = createSimplifyApi({
      url: API_URL,
      fetch: () => Promise.resolve(brokenJsonResponse()),
    });
    await expect(broken.simplify("Hola.", "es", "easy")).rejects.toMatchObject({
      failure: "invalid_json",
    });
    const offline = createSimplifyApi({
      url: API_URL,
      fetch: () => Promise.reject(new TypeError("Failed to fetch")),
    });
    await expect(offline.simplify("Hola.", "es", "easy")).rejects.toMatchObject({
      failure: "network",
    });
  });

  it("aborts and rejects after 25 seconds", async () => {
    vi.useFakeTimers();
    const fetchMock = abortableNeverEndingFetch();
    const api = createSimplifyApi({ url: API_URL, fetch: fetchMock });
    const pending = api.simplify("Hola mundo.", "es", "easy").catch((e: unknown) => e);

    await vi.advanceTimersByTimeAsync(24999);
    expect(fetchMock.mock.calls[0]?.[1].signal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);

    expect(fetchMock.mock.calls[0]?.[1].signal?.aborted).toBe(true);
    await expect(pending).resolves.toMatchObject({ failure: "timeout" });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("rejects as timeout when the time runs out while reading the body", async () => {
    vi.useFakeTimers();
    const api = createSimplifyApi({ url: API_URL, fetch: abortableSlowBodyFetch() });
    const pending = api.simplify("Hola mundo.", "es", "easy").catch((e: unknown) => e);

    await vi.advanceTimersByTimeAsync(DEFAULT_TIMEOUT_MS);

    await expect(pending).resolves.toMatchObject({ failure: "timeout" });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps at most CACHE_LIMIT answers, dropping the least recently used", async () => {
    const fetchMock = okFetch();
    const api = createSimplifyApi({ url: API_URL, fetch: fetchMock });
    for (let index = 0; index < CACHE_LIMIT; index += 1) {
      await api.simplify(`Texto ${String(index)}.`, "es", "easy");
    }
    await api.simplify("Texto 0.", "es", "easy");
    await api.simplify("Texto nuevo.", "es", "easy");
    expect(fetchMock).toHaveBeenCalledTimes(CACHE_LIMIT + 1);

    await api.simplify("Texto 0.", "es", "easy");
    expect(fetchMock).toHaveBeenCalledTimes(CACHE_LIMIT + 1);
    await api.simplify("Texto 1.", "es", "easy");
    expect(fetchMock).toHaveBeenCalledTimes(CACHE_LIMIT + 2);
  });

  it("clears the timer after a successful answer", async () => {
    vi.useFakeTimers();
    const api = createSimplifyApi({ url: API_URL, fetch: okFetch() });
    await api.simplify("Hola mundo.", "es", "easy");
    expect(vi.getTimerCount()).toBe(0);
  });
});

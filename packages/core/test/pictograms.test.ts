import { describe, expect, it, vi } from "vitest";
import { createPictogramFinder, pictogramImageUrl, pictogramSearchUrl } from "../src/index.js";
import type { FetchLike } from "../src/index.js";
import {
  createFakeFetch,
  FAKE_PICTO_ID,
  foundBody,
  notFoundResponse,
  okResponse,
  OTHER_FAKE_PICTO_ID,
  serverErrorResponse,
} from "./fixtures/arasaac.js";
import { LANG_CODES } from "./fixtures/examples.js";

const BEST = pictogramSearchUrl("es", "bestsearch", "escuela");
const SEARCH = pictogramSearchUrl("es", "search", "escuela");
const FAKE_IMAGE = `https://static.arasaac.org/pictograms/${String(FAKE_PICTO_ID)}/${String(FAKE_PICTO_ID)}_300.png`;

describe("pictogram URLs", () => {
  it("builds the exact ARASAAC search and image URLs", () => {
    expect(BEST).toBe("https://api.arasaac.org/v1/pictograms/es/bestsearch/escuela");
    expect(SEARCH).toBe("https://api.arasaac.org/v1/pictograms/es/search/escuela");
    expect(pictogramImageUrl(FAKE_PICTO_ID)).toBe(FAKE_IMAGE);
  });

  it("encodes spaces and accents in the keyword", () => {
    expect(pictogramSearchUrl("pt", "bestsearch", "terça feira")).toBe(
      "https://api.arasaac.org/v1/pictograms/pt/bestsearch/ter%C3%A7a%20feira",
    );
    expect(pictogramSearchUrl("es", "search", "niño")).toBe(
      "https://api.arasaac.org/v1/pictograms/es/search/ni%C3%B1o",
    );
  });
});

describe("createPictogramFinder", () => {
  it("returns the bestsearch result without calling search", async () => {
    const fetch = createFakeFetch({ [BEST]: () => okResponse(foundBody(FAKE_PICTO_ID)) });
    const finder = createPictogramFinder({ fetch });
    await expect(finder.find("escuela", "es")).resolves.toBe(FAKE_IMAGE);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(BEST);
  });

  it("falls back to search when bestsearch is empty", async () => {
    const fetch = createFakeFetch({
      [BEST]: () => okResponse([]),
      [SEARCH]: () => okResponse(foundBody(FAKE_PICTO_ID)),
    });
    const finder = createPictogramFinder({ fetch });
    await expect(finder.find("escuela", "es")).resolves.toBe(FAKE_IMAGE);
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([BEST, SEARCH]);
  });

  it("falls back to search when bestsearch answers 404", async () => {
    const fetch = createFakeFetch({
      [BEST]: notFoundResponse,
      [SEARCH]: () => okResponse(foundBody(OTHER_FAKE_PICTO_ID)),
    });
    const finder = createPictogramFinder({ fetch });
    await expect(finder.find("escuela", "es")).resolves.toBe(
      pictogramImageUrl(OTHER_FAKE_PICTO_ID),
    );
  });

  it("returns null and caches it when both searches are ok and empty", async () => {
    const fetch = createFakeFetch({ [BEST]: () => okResponse([]), [SEARCH]: () => okResponse([]) });
    const finder = createPictogramFinder({ fetch });
    await expect(finder.find("escuela", "es")).resolves.toBeNull();
    await expect(finder.find("escuela", "es")).resolves.toBeNull();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("ignores results whose _id is not numeric", async () => {
    const fetch = createFakeFetch({
      [BEST]: () => okResponse([{ _id: "abc" }]),
      [SEARCH]: () => okResponse([{ name: "no id" }]),
    });
    const finder = createPictogramFinder({ fetch });
    await expect(finder.find("escuela", "es")).resolves.toBeNull();
  });

  it("caches found pictograms per lang and keyword", async () => {
    const fetch = createFakeFetch({ [BEST]: () => okResponse(foundBody(FAKE_PICTO_ID)) });
    const finder = createPictogramFinder({ fetch });
    await finder.find("escuela", "es");
    await finder.find("escuela", "es");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("deduplicates concurrent lookups of the same keyword", async () => {
    const fetch = createFakeFetch({ [BEST]: () => okResponse(foundBody(FAKE_PICTO_ID)) });
    const finder = createPictogramFinder({ fetch });
    const results = await Promise.all([
      finder.find("escuela", "es"),
      finder.find("escuela", "es"),
      finder.find("escuela", "es"),
    ]);
    expect(results).toEqual([FAKE_IMAGE, FAKE_IMAGE, FAKE_IMAGE]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("does not cache null after a network error", async () => {
    const fetch = vi
      .fn<FetchLike>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(okResponse(foundBody(FAKE_PICTO_ID)));
    const finder = createPictogramFinder({ fetch });
    await expect(finder.find("escuela", "es")).resolves.toBeNull();
    await expect(finder.find("escuela", "es")).resolves.toBe(FAKE_IMAGE);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("caches null when both searches answer 404 like the real ARASAAC API", async () => {
    const fetch = createFakeFetch({ [BEST]: notFoundResponse, [SEARCH]: notFoundResponse });
    const finder = createPictogramFinder({ fetch });
    await expect(finder.find("escuela", "es")).resolves.toBeNull();
    await expect(finder.find("escuela", "es")).resolves.toBeNull();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("does not cache null when a search answers with a server error", async () => {
    const fetch = createFakeFetch({ [BEST]: serverErrorResponse, [SEARCH]: notFoundResponse });
    const finder = createPictogramFinder({ fetch });
    await finder.find("escuela", "es");
    await finder.find("escuela", "es");
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it("caches a pictogram found by search after a bestsearch network error", async () => {
    const fetch = vi
      .fn<FetchLike>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(okResponse(foundBody(FAKE_PICTO_ID)));
    const finder = createPictogramFinder({ fetch });
    await expect(finder.find("escuela", "es")).resolves.toBe(FAKE_IMAGE);
    await expect(finder.find("escuela", "es")).resolves.toBe(FAKE_IMAGE);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("returns null without caching when the body cannot be read", async () => {
    const brokenBody = { ok: true, json: () => Promise.reject(new SyntaxError("bad json")) };
    const fetch = vi.fn<FetchLike>(() => Promise.resolve(brokenBody));
    const finder = createPictogramFinder({ fetch });
    await expect(finder.find("escuela", "es")).resolves.toBeNull();
    await finder.find("escuela", "es");
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it("shares one pending lookup between concurrent callers even when it fails", async () => {
    const fetch = vi.fn<FetchLike>(() => Promise.reject(new Error("offline")));
    const finder = createPictogramFinder({ fetch });
    const results = await Promise.all([finder.find("escuela", "es"), finder.find("escuela", "es")]);
    expect(results).toEqual([null, null]);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it.each(["", "   ", "svg:calendar", "svg:noschool"])(
    "returns null for %j without fetching",
    async (keyword) => {
      const fetch = createFakeFetch({});
      const finder = createPictogramFinder({ fetch });
      await expect(finder.find(keyword, "es")).resolves.toBeNull();
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it("encodes the keyword in the requested URL", async () => {
    const fetch = createFakeFetch({});
    const finder = createPictogramFinder({ fetch });
    await finder.find("libreta de salud", "es");
    expect(fetch).toHaveBeenCalledWith(
      "https://api.arasaac.org/v1/pictograms/es/bestsearch/libreta%20de%20salud",
    );
  });

  it.each(LANG_CODES)("uses the %s language in the request path", async (lang) => {
    const fetch = createFakeFetch({});
    const finder = createPictogramFinder({ fetch });
    await finder.find("vacuna", lang);
    expect(fetch).toHaveBeenCalledWith(
      `https://api.arasaac.org/v1/pictograms/${lang}/bestsearch/vacuna`,
    );
  });

  it("keeps separate cache entries per language", async () => {
    const fetch = createFakeFetch({
      [pictogramSearchUrl("es", "bestsearch", "sol")]: () => okResponse(foundBody(FAKE_PICTO_ID)),
      [pictogramSearchUrl("pt", "bestsearch", "sol")]: () =>
        okResponse(foundBody(OTHER_FAKE_PICTO_ID)),
    });
    const finder = createPictogramFinder({ fetch });
    await expect(finder.find("sol", "es")).resolves.toBe(FAKE_IMAGE);
    await expect(finder.find("sol", "pt")).resolves.toBe(pictogramImageUrl(OTHER_FAKE_PICTO_ID));
  });

  it("uses an injected cache", async () => {
    const cache = new Map<string, Promise<string | null>>();
    const fetch = createFakeFetch({ [BEST]: () => okResponse(foundBody(FAKE_PICTO_ID)) });
    await createPictogramFinder({ fetch, cache }).find("escuela", "es");
    await expect(cache.get("es:escuela")).resolves.toBe(FAKE_IMAGE);
  });

  it("defaults to globalThis.fetch", async () => {
    const globalFetch = vi.fn(() => Promise.resolve(okResponse(foundBody(FAKE_PICTO_ID))));
    vi.stubGlobal("fetch", globalFetch);
    await expect(createPictogramFinder().find("escuela", "es")).resolves.toBe(FAKE_IMAGE);
    expect(globalFetch).toHaveBeenCalledWith(BEST);
  });
});

import type { Lang } from "./schemas.js";

export interface FetchResponseLike {
  readonly ok: boolean;
  readonly status?: number;
  json(): Promise<unknown>;
}

export type FetchLike = (url: string) => Promise<FetchResponseLike>;

export interface PictogramCache {
  get(key: string): Promise<string | null> | undefined;
  set(key: string, value: Promise<string | null>): unknown;
  delete(key: string): unknown;
}

export interface PictogramFinderOptions {
  readonly fetch?: FetchLike;
  readonly cache?: PictogramCache;
}

export interface PictogramFinder {
  find(keyword: string, lang: Lang): Promise<string | null>;
}

interface LookupResult {
  readonly url: string | null;
  readonly cacheable: boolean;
}

type SearchResult = { kind: "found"; id: number } | { kind: "empty" } | { kind: "failed" };

const ARASAAC_API = "https://api.arasaac.org/v1/pictograms";
const ARASAAC_STATIC = "https://static.arasaac.org/pictograms";
const SEARCH_MODES = ["bestsearch", "search"] as const;
const LOCAL_ICON_PREFIX = "svg:";
const NOT_FOUND_STATUS = 404;

type SearchMode = (typeof SEARCH_MODES)[number];

const defaultFetch: FetchLike = (url) => globalThis.fetch(url);

export function pictogramSearchUrl(lang: Lang, mode: SearchMode, keyword: string): string {
  return `${ARASAAC_API}/${lang}/${mode}/${encodeURIComponent(keyword)}`;
}

export function pictogramImageUrl(id: number): string {
  return `${ARASAAC_STATIC}/${String(id)}/${String(id)}_300.png`;
}

function readFirstId(data: unknown): number | null {
  if (!Array.isArray(data)) return null;
  const first: unknown = data[0];
  if (typeof first !== "object" || first === null || !("_id" in first)) return null;
  const id = first._id;
  return typeof id === "number" && Number.isSafeInteger(id) && id >= 0 ? id : null;
}

async function searchOnce(fetchFn: FetchLike, url: string): Promise<SearchResult> {
  try {
    const response = await fetchFn(url);
    if (response.status === NOT_FOUND_STATUS) return { kind: "empty" };
    if (!response.ok) return { kind: "failed" };
    const id = readFirstId(await response.json());
    return id === null ? { kind: "empty" } : { kind: "found", id };
  } catch {
    return { kind: "failed" };
  }
}

async function lookup(fetchFn: FetchLike, keyword: string, lang: Lang): Promise<LookupResult> {
  let cacheable = true;
  for (const mode of SEARCH_MODES) {
    const result = await searchOnce(fetchFn, pictogramSearchUrl(lang, mode, keyword));
    if (result.kind === "found") return { url: pictogramImageUrl(result.id), cacheable: true };
    if (result.kind === "failed") cacheable = false;
  }
  return { url: null, cacheable };
}

function isSearchable(keyword: string): boolean {
  return keyword.trim() !== "" && !keyword.startsWith(LOCAL_ICON_PREFIX);
}

export function createPictogramFinder(options: PictogramFinderOptions = {}): PictogramFinder {
  const fetchFn = options.fetch ?? defaultFetch;
  const cache: PictogramCache = options.cache ?? new Map<string, Promise<string | null>>();

  function forgetIfNotCacheable(key: string, pending: Promise<string | null>, cacheable: boolean) {
    if (!cacheable && cache.get(key) === pending) cache.delete(key);
  }

  return {
    find(keyword, lang) {
      if (!isSearchable(keyword)) return Promise.resolve(null);
      const key = `${lang}:${keyword}`;
      const cached = cache.get(key);
      if (cached) return cached;
      const pending: Promise<string | null> = lookup(fetchFn, keyword, lang).then((result) => {
        forgetIfNotCacheable(key, pending, result.cacheable);
        return result.url;
      });
      cache.set(key, pending);
      return pending;
    },
  };
}

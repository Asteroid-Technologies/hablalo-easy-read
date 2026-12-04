import {
  SimplifyResponseSchema,
  truncateText,
  type Lang,
  type Level,
  type Line,
} from "@hablalo/easy-read";

export const DEFAULT_TIMEOUT_MS = 25000;
export const CACHE_LIMIT = 50;

export type SimplifyFailure =
  "http" | "network" | "timeout" | "invalid_json" | "invalid_response" | "empty_result";

export class SimplifyApiError extends Error {
  readonly failure: SimplifyFailure;
  readonly status: number | undefined;

  constructor(failure: SimplifyFailure, status?: number) {
    super(`Simplify API failed: ${failure}${status === undefined ? "" : ` (${String(status)})`}`);
    this.name = "SimplifyApiError";
    this.failure = failure;
    this.status = status;
  }
}

export interface ApiResponse {
  readonly ok: boolean;
  readonly status: number;
  json(): Promise<unknown>;
}

export type ApiFetch = (url: string, init: RequestInit) => Promise<ApiResponse>;

export interface SimplifyApi {
  simplify(text: string, lang: Lang, level: Level): Promise<readonly Line[]>;
}

export interface SimplifyApiOptions {
  readonly url: string;
  readonly fetch?: ApiFetch;
  readonly timeoutMs?: number;
}

const browserFetch: ApiFetch = (url, init) => globalThis.fetch(url, init);

async function readJson(response: ApiResponse, signal: AbortSignal): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    if (signal.aborted) throw new SimplifyApiError("timeout");
    throw new SimplifyApiError("invalid_json", response.status);
  }
}

function rememberLines(
  cache: Map<string, readonly Line[]>,
  key: string,
  lines: readonly Line[],
): void {
  cache.delete(key);
  cache.set(key, lines);
  if (cache.size <= CACHE_LIMIT) return;
  const oldestKey = cache.keys().next().value;
  if (oldestKey !== undefined) cache.delete(oldestKey);
}

function toLines(data: unknown): readonly Line[] {
  const parsed = SimplifyResponseSchema.safeParse(data);
  if (!parsed.success) throw new SimplifyApiError("invalid_response");
  if (parsed.data.lines.length === 0) throw new SimplifyApiError("empty_result");
  return parsed.data.lines;
}

export function createSimplifyApi({
  url,
  fetch = browserFetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: SimplifyApiOptions): SimplifyApi {
  const cache = new Map<string, readonly Line[]>();

  async function request(text: string, lang: Lang, level: Level): Promise<readonly Line[]> {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
    }, timeoutMs);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, lang, level }),
        signal: controller.signal,
      });
      if (!response.ok) throw new SimplifyApiError("http", response.status);
      return toLines(await readJson(response, controller.signal));
    } catch (error) {
      if (error instanceof SimplifyApiError) throw error;
      throw new SimplifyApiError(controller.signal.aborted ? "timeout" : "network");
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    async simplify(text, lang, level) {
      const truncated = truncateText(text);
      const key = `${lang}|${level}|${truncated}`;
      const cached = cache.get(key);
      if (cached) {
        rememberLines(cache, key, cached);
        return cached;
      }
      const lines = await request(truncated, lang, level);
      rememberLines(cache, key, lines);
      return lines;
    },
  };
}

import type { BrowserContext, Request, Route } from "@playwright/test";
import type { Line } from "./i18n";

export const ARASAAC_API_HOST = "api.arasaac.org";
export const ARASAAC_STATIC_HOST = "static.arasaac.org";
const SIMPLIFY_PATH = "/api/simplify";
const API_PREFIX = "/api";

export interface SimplifyCall {
  readonly url: string;
  readonly method: string;
  readonly body: unknown;
}

type SimplifyHandler = (route: Route) => Promise<void>;

export interface HeldReply {
  readonly release: () => void;
}

export class SimplifyMock {
  readonly calls: SimplifyCall[] = [];
  private handler: SimplifyHandler | null = null;

  get isMocked(): boolean {
    return this.handler !== null;
  }

  respondWith(lines: readonly Line[]): void {
    this.handler = (route) => route.fulfill({ json: { lines } });
  }

  failWith(status: number, error: string): void {
    this.handler = (route) => route.fulfill({ status, json: { error } });
  }

  abortRequests(): void {
    this.handler = (route) => route.abort("failed");
  }

  holdThenRespond(lines: readonly Line[]): HeldReply {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.handler = async (route) => {
      await gate;
      await route.fulfill({ json: { lines } });
    };
    return {
      release: () => {
        release();
      },
    };
  }

  async handle(route: Route): Promise<boolean> {
    if (this.handler === null) return false;
    const request = route.request();
    this.calls.push({ url: request.url(), method: request.method(), body: readJson(request) });
    await this.handler(route);
    return true;
  }
}

function readJson(request: Request): unknown {
  try {
    return request.postDataJSON();
  } catch {
    return request.postData();
  }
}

const PICTOGRAM_SEARCH = /^\/v1\/pictograms\/(\w+)\/(bestsearch|search)\/(.+)$/;
const PICTOGRAM_IMAGE = /^\/pictograms\/(\d+)\/\d+_300\.png$/;
const ID_BASE = 1000;
const ID_RANGE = 90_000;

function stableId(keyword: string): number {
  let hash = 2166136261;
  for (const char of keyword) {
    hash ^= char.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return ID_BASE + (hash % ID_RANGE);
}

function escapeXml(text: string): string {
  return text.replace(/[<>&"']/g, (char) => `&#${String(char.codePointAt(0))};`);
}

export function syntheticPictogram(id: number, keyword: string): string {
  const hue = id % 360;
  const first = new Intl.Segmenter(undefined, { granularity: "grapheme" })
    .segment(keyword)
    [Symbol.iterator]()
    .next();
  const initial = escapeXml(first.done ? "?" : first.value.segment.toUpperCase());
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">',
    `<rect width="300" height="300" fill="hsl(${String(hue)} 60% 80%)"/>`,
    `<text x="150" y="190" font-size="140" text-anchor="middle" font-family="sans-serif">${initial}</text>`,
    "</svg>",
  ].join("");
}

export class ArasaacMock {
  readonly searches: string[] = [];
  readonly images: string[] = [];
  private readonly missing = new Set<string>();
  private readonly keywordsById = new Map<number, string>();

  markMissing(...keywords: string[]): void {
    for (const keyword of keywords) this.missing.add(keyword);
  }

  async handle(route: Route, url: URL): Promise<void> {
    if (url.hostname === ARASAAC_API_HOST) {
      await this.search(route, url);
      return;
    }
    await this.image(route, url);
  }

  private async search(route: Route, url: URL): Promise<void> {
    const match = PICTOGRAM_SEARCH.exec(url.pathname);
    const keyword = decodeURIComponent(match?.[3] ?? "");
    this.searches.push(keyword);
    if (match === null || keyword === "" || this.missing.has(keyword)) {
      await route.fulfill({ status: 404, json: [] });
      return;
    }
    const id = stableId(keyword);
    this.keywordsById.set(id, keyword);
    await route.fulfill({ json: [{ _id: id }] });
  }

  private async image(route: Route, url: URL): Promise<void> {
    const match = PICTOGRAM_IMAGE.exec(url.pathname);
    const id = Number(match?.[1] ?? Number.NaN);
    this.images.push(url.href);
    if (!Number.isSafeInteger(id)) {
      await route.fulfill({ status: 404, body: "" });
      return;
    }
    await route.fulfill({
      contentType: "image/svg+xml",
      body: syntheticPictogram(id, this.keywordsById.get(id) ?? "?"),
    });
  }
}

export interface NetworkGuardOptions {
  readonly baseURL: string;
  readonly simplify: SimplifyMock;
  readonly arasaac: ArasaacMock | null;
}

export class NetworkGuard {
  readonly requests: string[] = [];
  readonly violations: string[] = [];

  async install(context: BrowserContext, options: NetworkGuardOptions): Promise<void> {
    const ownOrigin = new URL(options.baseURL).origin;
    context.on("request", (request) => {
      this.requests.push(request.url());
    });
    await context.routeWebSocket(/.*/, async (socket) => {
      this.violations.push(`WebSocket blocked: ${new URL(socket.url()).origin}`);
      await socket.close();
    });
    await context.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin === ownOrigin) {
        await this.ownOrigin(route, url, options.simplify);
        return;
      }
      if (url.hostname === ARASAAC_API_HOST || url.hostname === ARASAAC_STATIC_HOST) {
        if (options.arasaac === null) await route.continue();
        else await options.arasaac.handle(route, url);
        return;
      }
      this.violations.push(`Request to a forbidden origin: ${url.origin}`);
      await route.abort("blockedbyclient");
    });
  }

  requestsMatching(pattern: RegExp): string[] {
    return this.requests.filter((url) => pattern.test(url));
  }

  private async ownOrigin(route: Route, url: URL, simplify: SimplifyMock): Promise<void> {
    if (!url.pathname.startsWith(API_PREFIX)) {
      await route.continue();
      return;
    }
    if (url.pathname === SIMPLIFY_PATH && (await simplify.handle(route))) return;
    this.violations.push(
      `Unmocked API request: ${route.request().method()} ${url.pathname}${url.search}`,
    );
    await route.abort("blockedbyclient");
  }
}

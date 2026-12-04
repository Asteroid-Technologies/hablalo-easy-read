import { vi } from "vitest";
import type { FetchLike, FetchResponseLike } from "../../src/index.js";

export const FAKE_PICTO_ID = 900001;
export const OTHER_FAKE_PICTO_ID = 900002;

export function okResponse(body: unknown): FetchResponseLike {
  return { ok: true, json: () => Promise.resolve(body) };
}

export function notFoundResponse(): FetchResponseLike {
  return { ok: false, status: 404, json: () => Promise.resolve([]) };
}

export function serverErrorResponse(): FetchResponseLike {
  return { ok: false, status: 500, json: () => Promise.resolve({ error: "server error" }) };
}

export function foundBody(id: number): unknown {
  return [{ _id: id, keywords: [{ keyword: "fake" }] }];
}

export type RouteTable = Record<string, () => FetchResponseLike | Promise<FetchResponseLike>>;

export function createFakeFetch(routes: RouteTable) {
  return vi.fn<FetchLike>((url) => {
    const handler = routes[url];
    if (!handler) return Promise.resolve(notFoundResponse());
    return Promise.resolve(handler());
  });
}

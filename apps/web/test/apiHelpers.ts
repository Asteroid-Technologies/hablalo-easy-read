import { vi } from "vitest";
import type { ApiResponse } from "../src/lib/api";

export const API_URL = "/api/simplify";

export function jsonResponse(body: unknown, status = 200): ApiResponse {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  };
}

export function brokenJsonResponse(): ApiResponse {
  return {
    ok: true,
    status: 200,
    json: () => Promise.reject(new SyntaxError("Unexpected token")),
  };
}

export function abortableNeverEndingFetch() {
  return vi.fn(
    (_url: string, init: RequestInit) =>
      new Promise<ApiResponse>((_resolve, reject) => {
        init.signal?.addEventListener("abort", () => {
          reject(new DOMException("The operation was aborted.", "AbortError"));
        });
      }),
  );
}

export function abortableSlowBodyFetch() {
  return vi.fn((_url: string, init: RequestInit): Promise<ApiResponse> =>
    Promise.resolve({
      ok: true,
      status: 200,
      json: () =>
        new Promise<unknown>((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => {
            reject(new DOMException("The operation was aborted.", "AbortError"));
          });
        }),
    }),
  );
}

export function simplifyCalls() {
  return vi.mocked(fetch).mock.calls.filter(([url]) => url === API_URL);
}

export function mockGlobalFetch(
  handler: (url: string, init?: RequestInit) => Promise<ApiResponse>,
) {
  vi.mocked(fetch).mockImplementation((input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    return handler(url, init) as Promise<Response>;
  });
}

export function sentBody(init: RequestInit | undefined): unknown {
  return typeof init?.body === "string" ? JSON.parse(init.body) : undefined;
}

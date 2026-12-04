import { describe, expect, it } from "vitest";
import { DEFAULT_API_URL, resolveApiUrl } from "../src/lib/config";

const ALT_API = "https://alt.example.workers.dev/api/simplify";

describe("resolveApiUrl", () => {
  it("uses a valid ?api= URL in development", () => {
    expect(resolveApiUrl({ envUrl: undefined, search: `?api=${ALT_API}`, isDev: true })).toBe(
      ALT_API,
    );
    expect(
      resolveApiUrl({ envUrl: "", search: "?api=http://127.0.0.1:8787/api/simplify", isDev: true }),
    ).toBe("http://127.0.0.1:8787/api/simplify");
  });

  it("ignores ?api= in production", () => {
    expect(resolveApiUrl({ envUrl: undefined, search: `?api=${ALT_API}`, isDev: false })).toBe(
      DEFAULT_API_URL,
    );
  });

  it.each(["javascript:alert(1)", "ftp://example.com/api", "not a url", ""])(
    "ignores a ?api= value that is not http(s): %s",
    (value) => {
      const search = `?api=${encodeURIComponent(value)}`;
      expect(resolveApiUrl({ envUrl: undefined, search, isDev: true })).toBe(DEFAULT_API_URL);
    },
  );

  it("uses VITE_API_URL when it is defined", () => {
    expect(resolveApiUrl({ envUrl: ALT_API, search: "", isDev: false })).toBe(ALT_API);
  });

  it("keeps an empty VITE_API_URL to mean no API", () => {
    expect(resolveApiUrl({ envUrl: "", search: "", isDev: false })).toBe("");
  });

  it("defaults to the relative API route", () => {
    expect(resolveApiUrl({ envUrl: undefined, search: "", isDev: false })).toBe("/api/simplify");
  });
});

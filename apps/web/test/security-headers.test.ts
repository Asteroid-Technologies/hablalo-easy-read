import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import "../src/lib/zodJitless";

const HEADERS_FILE = resolve(import.meta.dirname, "../public/_headers");

function readHeaders(): Map<string, string> {
  const lines = readFileSync(HEADERS_FILE, "utf8").split(/\r?\n/);
  expect(lines[0]).toBe("/*");
  const entries = lines
    .slice(1)
    .filter((line) => line.trim() !== "")
    .map((line) => {
      const separator = line.indexOf(":");
      return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()] as const;
    });
  return new Map(entries);
}

function readCsp(): Map<string, string> {
  const csp = readHeaders().get("Content-Security-Policy") ?? "";
  const directives = csp.split(";").map((part) => part.trim().split(/\s+/));
  return new Map(directives.map(([name = "", ...values]) => [name, values.join(" ")]));
}

describe("security headers (public/_headers)", () => {
  it("sends the basic security headers to every page", () => {
    const headers = readHeaders();
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("Permissions-Policy")).toContain("microphone=(self)");
    expect(headers.get("Permissions-Policy")).toContain("camera=()");
  });

  it("restricts the CSP to this site and ARASAAC", () => {
    const csp = readCsp();
    expect(csp.get("default-src")).toBe("'self'");
    expect(csp.get("script-src")).toBe("'self'");
    expect(csp.get("style-src")).toBe("'self'");
    expect(csp.get("worker-src")).toBe("'self'");
    expect(csp.get("img-src")).toBe("'self' data: https://static.arasaac.org");
    expect(csp.get("connect-src")).toBe("'self' https://api.arasaac.org");
    expect(csp.get("object-src")).toBe("'none'");
    expect(csp.get("frame-ancestors")).toBe("'none'");
  });

  it("never allows inline scripts or eval", () => {
    const csp = readHeaders().get("Content-Security-Policy") ?? "";
    expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
  });

  it("runs Zod without JIT so it never needs eval", () => {
    expect(z.config().jitless).toBe(true);
  });
});
